import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

function create(t, config) {
  const spec = CracktroSim.inference(config);
  const sim = CracktroSim.create({ ...spec, seed: 42, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}
async function run(t, config) {
  const sim = create(t, config);
  await sim.ready;
  await sim.step();
  return stateAt(sim, 1);
}
const near = (x, y, eps = 1e-12) => assert.ok(Math.abs(x - y) < eps, `${x} != ${y}`);
const comparison = (a, b) => ({ method: "independent", a: "a", b: "b",
  data: { columns: [{ name: "a", values: a }, { name: "b", values: b }] } });
const sampling = { method: "sampling", column: "x", size: 25,
  data: { columns: [{ name: "x", values: [0, 1] }] } };

test("lab and guide reproduce the paired example with different family decisions", async t => {
  const guide = readFileSync(new URL("../sim/inference.md", import.meta.url), "utf8");
  const config = JSON.parse(guide.match(/```json\s*([\s\S]*?)```/)[1]);
  let lab;
  globalThis.window = { CracktroDeck: { slide: slide => { lab = slide.build({ simLab: spec => spec }); } } };
  t.after(() => { delete globalThis.window; });
  await import("../sim/statistics/inference.js");
  const [single, family] = lab.scenarios(CracktroSim);
  assert.deepEqual(single.config, { ...config, comparisons: 1 });
  const decisions = [];
  for (const scenario of [single, family]) {
    const sim = create(t, scenario.config);
    await sim.ready;
    lab.metrics(await stateAt(sim, 0));
    await sim.step(lab.steps);
    const state = await stateAt(sim, lab.steps);
    near(state.result.estimate, -2.375);
    near(state.pValue, 4 / 256, 0.005);
    decisions.push(lab.metrics(state).at(-1)[1]);
  }
  assert.deepEqual(decisions, ["Reject", "Do not reject"]);
});

test("sample means follow the scaled Binomial(25, 1/2) distribution", async t => {
  const { result, theoreticalSE } = await run(t, { ...sampling, batch: 30000 });
  near(theoreticalSE, 0.1);
  near(result.estimate, 0.5, 0.003);
  near(result.stderr, 0.1, 0.003);
  near(result.low, 7 / 25, 0.041);
  near(result.high, 18 / 25, 0.041);
});

test("independent permutations count both extreme splits out of six, including ties", async t => {
  const s = await run(t, { ...comparison([0, 0], [1, 1]), batch: 20000, alpha: 0.4, comparisons: 2 });
  near(s.pValue, 2 / 6, 0.015);
  assert.equal(s.pValue, (1 + s.extreme) / (s.samples + 1));
  assert.equal(s.reject, false);
  assert.equal(s.standardizedEffect, undefined);
  assert.deepEqual(s.result, { name: "Mean B - A", estimate: 1, stderr: 0, low: 1, high: 1 });
  const variable = await run(t, { ...comparison([0, 2], [2, 4]), batch: 20000 });
  near(variable.standardizedEffect, Math.SQRT2);
  near(variable.result.stderr, 1, 0.025);
  assert.deepEqual([variable.result.low, variable.result.high], [0, 4]);
});

test("paired bootstrap keeps rows together and sign flips give two extremes out of eight", async t => {
  const s = await run(t, { ...comparison([0, 100, 200], [1, 102, 203]), method: "paired", batch: 20000 });
  near(s.pValue, 2 / 8, 0.015);
  near(s.standardizedEffect, 2);
  near(s.result.stderr, Math.sqrt(2 / 9), 0.015);
  assert.deepEqual([s.result.estimate, s.result.low, s.result.high], [2, 1, 3]);
});

test("paired resampling depends only on within-row differences", async t => {
  for (const size of [2, 9, 31]) {
    const differences = Array.from({ length: size }, (_, i) => i % 5 - 1);
    const paired = offsets => run(t, {
      ...comparison(offsets, offsets.map((x, i) => x + differences[i])), method: "paired", batch: 2500,
    });
    const expected = await paired(differences.map(() => 0));
    const shifted = await paired(differences.map((_, i) => (-1) ** i * (i + 1) * 1e10));
    assert.deepEqual(shifted.result, expected.result);
    assert.equal(shifted.extreme, expected.extreme);
    assert.equal(shifted.standardizedEffect, expected.standardizedEffect);
  }
});

test("known-sigma two-sided z power and independent family errors match normal theory", async t => {
  const s = await run(t, { method: "power", size: 25, effect: -0.5, comparisons: 5, batch: 100000 });
  near(s.falsePositive, 0.01, 0.002);
  near(s.familyError, 1 - 0.95 ** 5, 0.005);
  near(s.adjustedFamilyError, 1 - 0.99 ** 5, 0.004);
  // P(|Z - 2.5| >= 2.575829)
  near(s.power, 0.46978, 0.005);
  assert.equal(s.power, 0.4681); // legacy seed 42
  assert.deepEqual(s.report.estimates, [{ name: "Power", estimate: s.power }]);
  near(s.falseNegative + s.power, 1);
});

test("reservoir, tail counts and decisions replay across batches, seek and reset", async t => {
  const config = comparison([1, 3, 4, 5], [4, 2, 5, 6]);
  const sim = create(t, config);
  await sim.ready;
  assert.equal((await stateAt(sim, 0)).pValue, undefined);
  await sim.step(25);
  const expected = await stateAt(sim, 25);
  assert.equal(expected.extreme, 1328); // legacy seed 42
  assert.equal(expected.report.step, 25);
  await sim.step(3);
  await sim.seek({ step: 25 });
  assert.deepEqual(await stateAt(sim, 25), expected);
  await sim.reset({ seed: 42 });
  await sim.step(25);
  assert.deepEqual(await stateAt(sim, 25), expected);
  assert.deepEqual(await run(t, { ...config, batch: 2500 }),
    { ...expected, report: { ...expected.report, step: 1 } });
});

test("trial partitions preserve sampling, paired and power results", async t => {
  for (const config of [sampling, { ...comparison([1, 2, 3], [3, 2, 7]), method: "paired" },
    { method: "power", size: 64, effect: 0.25, comparisons: 3 }]) {
    const sim = create(t, { ...config, batch: 317 });
    await sim.ready;
    await sim.step(9);
    const expected = await stateAt(sim, 9);
    assert.deepEqual(await run(t, { ...config, batch: 317 * 9 }),
      { ...expected, report: { ...expected.report, step: 1 } });
  }
});

test("invalid methods, designs and work budgets fail at initialization", async t => {
  for (const config of [{ ...sampling, method: "script" }, { ...sampling, size: 0 },
    { ...sampling, batch: 40001 }, { ...sampling, column: "absent" }, { ...sampling, alpha: 0 },
    comparison([0, 1], [2]), { method: "power", effect: 0, size: 5 }]) {
    const sim = create(t, config);
    await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT" });
  }
});

test("cancelling a long run never exposes a partial batch", async t => {
  const sim = create(t, { ...sampling, size: 10000 });
  await sim.ready;
  const interrupted = assert.rejects(sim.step(1000), { codeName: "CANCELLED" });
  await delay(20);
  await sim.cancel("leave", { timeout: 1500 });
  await interrupted;
  const latest = sim.latest();
  assert.equal(latest.state.samples, 100 * latest.position.step);
});
