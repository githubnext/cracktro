import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

function create(t, config, seed = 42) {
  const spec = CracktroSim.monteCarlo(config);
  const sim = CracktroSim.create({ ...spec, seed, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}

const near = (x, y, tolerance = 1e-12) => assert.ok(Math.abs(x - y) < tolerance, `${x} ≉ ${y}`);
const unit = { kind: "uniform", min: 0, max: 1 };
const constant = value => ({ kind: "constant", value });

test("named streams replay independently of draw order and other streams' consumption", () => {
  const { stream } = CracktroSim.statistics;
  const left = stream(42, "left"), right = stream(42, "right");
  const a = [left()], b = [right(), right()];
  a.push(left());
  assert.deepEqual(b, Array.from({ length: 2 }, stream(42, "right")));
  assert.deepEqual(a, Array.from({ length: 2 }, stream(42, "left")));
  assert.notDeepEqual(a, b);
  assert.notDeepEqual(a, Array.from({ length: 2 }, stream(43, "left")));
});

test("Bernoulli and Gaussian family samples have the requested moments", async t => {
  const sim = create(t, { batch: 50000, experiments: [
    { name: "flag", inputs: [{ kind: "bernoulli", p: 0.3 }] },
    { name: "normal", inputs: [{ kind: "normal", mean: 2, sd: 3 }] },
    { name: "lognormal", inputs: [{ kind: "lognormal", mean: 0, sd: 0.5 }] },
  ] });
  await sim.ready;
  await sim.step();
  const { results: [flag, normal, lognormal] } = await stateAt(sim, 1);
  near(flag.mean, 0.3, 0.01);
  near(normal.mean, 2, 0.05);
  near(normal.variance, 9, 0.2);
  near(lognormal.mean, Math.exp(0.125), 0.02);
});

test("one trial: thresholds are inclusive, scaling follows thresholding and histogram edges belong on the right", async t => {
  const inputs = [constant(-2), constant(4)];
  const sim = create(t, {
    batch: 1, histogram: { min: 0, max: 4, bins: 2 },
    experiments: [
      { name: "early", operation: "min", inputs },
      { name: "late", operation: "max", inputs },
      { name: "within budget", inputs, threshold: 2, scale: 3, offset: -1 },
    ],
  });
  await sim.ready;
  await sim.step();
  const { results, report } = await stateAt(sim, 1);
  assert.deepEqual(report.estimates, results.map(({ name, mean }) => ({ name, estimate: mean })));
  assert.deepEqual(results.map(r => r.mean), [-2, 4, 2]);
  assert.deepEqual(results.map(r => r.histogram), [[1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0]]);
  assert.ok(results.every(r => r.variance === 0 && r.ciLow === r.mean && r.ciHigh === r.mean));
});

test("progressive π estimate: all-trial moments, mean interval and exact small-sample quantiles", async t => {
  const sim = create(t, {
    batch: 1024, quantiles: [0, 0.1, 0.5, 1], histogram: { min: 0, max: 4, bins: 2 },
    experiments: [{ name: "π", inputs: [unit, unit], operation: "sumSquares", threshold: 1, scale: 4 }],
  });
  await sim.ready;
  const initial = await stateAt(sim, 0);
  assert.deepEqual(initial.results[0].quantiles, []);
  assert.deepEqual(initial.report.estimates, []);
  for (const step of [1, 2, 100]) {
    await sim.step(step - sim.position.step);
    const { samples, results: [pi], report } = await stateAt(sim, step);
    assert.deepEqual(report.estimates, [
      { name: "π", estimate: pi.mean, stderr: pi.stderr, low: pi.ciLow, high: pi.ciHigh,
        interval: { kind: "normal-mean", level: 0.95, low: pi.ciLow, high: pi.ciHigh } },
    ]);
    assert.equal(samples, 1024 * step);
    const [under, outside, middle, inside] = pi.histogram;
    assert.deepEqual([under, middle, outside + inside], [0, 0, samples]);
    const p = inside / samples;
    near(pi.mean, 4 * p);
    near(pi.mean, Math.PI, 1 / Math.sqrt(step));
    near(pi.variance, 16 * p * (1 - p) * samples / (samples - 1));
    near(pi.stderr, Math.sqrt(pi.variance / samples));
    near(pi.ciLow, pi.mean - 1.96 * pi.stderr);
    near(pi.ciHigh, pi.mean + 1.96 * pi.stderr);
    assert.deepEqual(pi.quantiles, [0, 0, 4, 4]);
  }
});

test("common random numbers stay aligned across different draw counts and paired errors cancel", async t => {
  const time = { kind: "triangular", min: 4, mode: 8, max: 15 };
  const sim = create(t, {
    experiments: [
      { name: "baseline", inputs: [constant(0), time] },
      { name: "shift", inputs: [{ kind: "normal", mean: 2, sd: 0 }, time] },
      { name: "twice", operation: "product", inputs: [constant(2), time] },
    ],
  });
  await sim.ready;
  await sim.step(10);
  const { results: [base, shift, twice] } = await stateAt(sim, 10);
  near(base.mean, 9, 0.1);
  near(shift.deltaMean, 2);
  near(shift.deltaStderr, 0);
  near(twice.deltaMean, base.mean);
  near(twice.deltaStderr, base.stderr);
  assert.deepEqual(twice.quantiles, base.quantiles.map(x => 2 * x));
});

test("seeded summaries including reservoir quantiles replay across checkpoints and batch boundaries", async t => {
  const config = {
    experiments: [{ name: "wait", inputs: [{ kind: "exponential", rate: 1 }] }],
    histogram: { min: 0.5, max: 5, bins: 9 },
  };
  const sim = create(t, { ...config, batch: 100 });
  await sim.ready;
  await sim.step(70);
  const expected = await stateAt(sim, 70);
  const [wait] = expected.results;
  assert.ok(wait.histogram[0] > 0 && wait.histogram.at(-1) > 0);
  near(wait.quantiles[0], Math.log(2), 0.1);
  await sim.step(5);
  const seek = await sim.seek({ step: 70 });
  assert.ok(seek.exact && seek.reproducible);
  assert.deepEqual(await stateAt(sim, 70), expected);
  await sim.seek({ step: 0 });
  await sim.step(70);
  assert.deepEqual(await stateAt(sim, 70), expected);
  const other = create(t, { ...config, batch: 7000 });
  await other.ready;
  await other.step();
  assert.equal(expected.report.step, 70);
  assert.deepEqual(await stateAt(other, 1), { ...expected, report: { ...expected.report, step: 1 } });
  await other.reset({ seed: 43 });
  await other.step();
  assert.notEqual((await stateAt(other, 1)).results[0].mean, wait.mean);
});

test("rejects invalid distributions, experiments and aggregation options with structured errors", async t => {
  const experiment = { name: "x", inputs: [unit] };
  for (const override of [
    { batch: 0 }, { batch: 1_000_000_001 }, { experiments: [] }, { experiments: [experiment, experiment] },
    { batch: 500_000_001, experiments: [experiment, { ...experiment, name: "other" }] },
    { experiments: [{ ...experiment, inputs: [{ kind: "bernoulli", p: 1.1 }] }] },
    { experiments: [{ ...experiment, inputs: [{ ...unit, p: 0.5 }] }] },
    { experiments: [{ ...experiment, inputs: [{ kind: "lognormal", mean: 1 }] }] },
    { experiments: [{ ...experiment, operation: "custom" }] },
    { experiments: [{ ...experiment, scale: Infinity }] },
    { histogram: { min: 1, max: 1, bins: 4 } }, { histogram: { min: 0, max: 1, bins: 129 } },
    { quantiles: [0.5, 1.1] },
  ]) {
    const sim = create(t, { experiments: [experiment], ...override });
    await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT" });
    await sim.close();
  }
});

test("deadline retry publishes only the completed batch in a bounded frame and replays exactly", async t => {
  const batch = 250_000;
  const sim = create(t, { batch, experiments: [{ name: "x", inputs: [unit] }] });
  await sim.ready;
  await stateAt(sim, 0);
  await assert.rejects(sim.step(1, { timeout: 1 }), { codeName: "DEADLINE_EXCEEDED" });
  assert.equal(sim.latest().state.samples, 0);
  await sim.step(1, { timeout: 10000 });
  const state = await stateAt(sim, 1);
  assert.equal(state.samples, batch);
  assert.ok(Buffer.byteLength(JSON.stringify(state)) < 4096);
  await sim.reset();
  await sim.step(1, { timeout: 10000 });
  assert.deepEqual(await stateAt(sim, 1), state);
});

test("a huge batch yields to cancellation without publishing partial trials", async t => {
  const sim = create(t, { batch: 1_000_000_000, experiments: [{ name: "x", inputs: [unit] }] });
  await sim.ready;
  const interrupted = assert.rejects(sim.step(), { codeName: "CANCELLED" });
  await delay(40);
  const result = await sim.cancel("leaving", { timeout: 1500 });
  await interrupted;
  assert.equal(result.status, "CANCELLED");
  assert.equal(sim.latest().state.samples, 0);
  await sim.close();
  assert.equal(sim.stats().terminated, "disposed");
});
