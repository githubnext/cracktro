import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

const data = columns => ({ columns: Object.entries(columns).map(([name, values]) => ({ name, values })) });
const simple = data({ x: [1, 2, 3, 4], y: [2, 3, 5, 4] });
const near = (a, b, tolerance = 1e-12) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);

function create(t, config, seed = 42) {
  const spec = CracktroSim.regression({ data: simple, response: "y", predictors: ["x"], ...config });
  const sim = CracktroSim.create({ ...spec, seed, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}

async function fit(t, config) {
  const sim = create(t, config);
  await sim.ready;
  await sim.step();
  return stateAt(sim, 1);
}

test("partitions cover each row once and draw only for holdouts", () => {
  const { partition } = CracktroSim.statistics;
  for (let rows = 1; rows <= 12; rows++) {
    const indices = Array.from({ length: rows }, (_, i) => i);
    for (let validation = 0; validation < rows; validation++) {
      for (let held = 0; held + validation < rows; held++) {
        let draws = 0;
        const groups = partition(rows, validation, held, () => ++draws / rows);
        assert.equal(draws, validation || held ? rows - 1 : 0);
        if (!draws) assert.deepEqual(groups.train, indices);
        assert.equal(groups.validation.length, validation);
        assert.equal(groups.test.length, held);
        assert.deepEqual(Object.values(groups).flat().sort((a, b) => a - b), indices);
      }
    }
  }
  for (const counts of [[3, -1, 0], [3, 0, 0.5], [3, 1, 2], [513, 0, 0]])
    assert.throws(() => partition(...counts, () => 0), { codeName: "INVALID_ARGUMENT" });
});

test("fixed partitions reject leakage, incomplete or out-of-frame splits and ambiguous counts", async t => {
  for (const test of [[2], [], [4]])
    await assert.rejects(fit(t, { partition: { train: [0, 1, 2], test } }), { codeName: "INVALID_ARGUMENT" });
  await assert.rejects(fit(t, { partition: { train: [0, 1, 2], test: [3] }, validation: 1 }), /holdout counts/);
});

test("NIST StRD Norris certified least squares fit", async t => {
  // https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/Norris.dat
  const result = await fit(t, { data: data({
    x: [0.2,337.4,118.2,884.6,10.1,226.5,666.3,996.3,448.6,777,558.2,0.4,0.6,775.5,666.9,338,447.5,11.6,
      556,228.1,995.8,887.6,120.2,0.3,0.3,556.8,339.1,887.2,999,779,11.1,118.3,229.2,669.1,448.9,0.5],
    y: [0.1,338.8,118.1,888,9.2,228.1,668.5,998.5,449.1,778.9,559.2,0.3,0.1,778.1,668.8,339.3,448.9,10.8,
      557.7,228.3,998,888.8,119.6,0.3,0.6,557.6,339.3,888,998.5,778.9,10.2,117.6,228.9,668.4,449.2,0.2],
  }) });
  near(result.coefficients[0].estimate, -0.262323073774029);
  near(result.coefficients[1].estimate, 1.00211681802045);
  near(result.scores[0].r2, 0.999993745883712);
  near(result.scores[0].rmse ** 2 * 36, 26.6173985294224, 1e-9);
});

test("training association, residuals, influence and new-response interval", async t => {
  const { associations: [a], scores: [score], observations, prediction } = await fit(t, { predict: [2.5] });
  near(a.covariance, 4 / 3);
  near(a.correlation, 0.8);
  near(score.r2, a.correlation ** 2);
  near(observations[2].residual, 1.1);
  near(observations[3].leverage, 0.7);
  near(observations[3].cook, 343 / 162);
  near(observations.reduce((sum, row) => sum + row.leverage, 0), 2);
  near(prediction.estimate, 3.5);
  near(prediction.high, 3.5 + 1.959964 * Math.sqrt(0.9 * 1.25), 0.00001);
  near(prediction.low + prediction.high, 7);
});

test("orthogonal predictors: standardized ridge shrinks both slopes but not the mean", async t => {
  const config = { predictors: ["x", "z"], predict: [1, 2],
    data: data({ x: [0, 0, 2, 2], z: [0, 4, 0, 4], y: [1, 13, 5, 17] }) };
  const ols = await fit(t, config);
  [1, 2, 3].forEach((v, j) => near(ols.coefficients[j].estimate, v));
  const ridge = await fit(t, { ...config, ridge: 4 });
  [5, 1, 1.5].forEach((v, j) => near(ridge.coefficients[j].estimate, v));
  near(ridge.prediction.estimate, 9);
  assert.equal(ridge.prediction.low, undefined);
  assert.equal(ridge.observations[0].cook, undefined);
});

test("two-group logistic fit recovers empirical risks and log odds; ridge handles separation", async t => {
  const x = [0, 0, 0, 0, 1, 1, 1, 1];
  const result = await fit(t, { family: "logistic", predict: [1], data: data({ x, y: [0, 1, 0, 0, 1, 1, 0, 1] }) });
  near(result.coefficients[0].estimate, -Math.log(3), 1e-8);
  near(result.coefficients[1].estimate, 2 * Math.log(3), 1e-8);
  near(result.scores[0].logLoss, Math.log(4) - 0.75 * Math.log(3));
  near(result.prediction.estimate, 0.75, 1e-8);
  near(result.prediction.low, 1 / (1 + Math.exp(1.959964 * Math.sqrt(4 / 3) - Math.log(3))), 1e-6);
  const separated = { family: "logistic", data: data({ x, y: x }) };
  await assert.rejects(fit(t, separated), { codeName: "INVALID_ARGUMENT" });
  const penalized = await fit(t, { ...separated, ridge: 1, predict: [1] });
  assert.ok(penalized.prediction.estimate > 0.5 && penalized.prediction.estimate < 1);
});

test("seeded splits index selected rows, not the original population", async t => {
  const x = Array.from({ length: 12 }, (_, i) => i);
  const population = { size: x.length, data: data({ x, y: x.map(i => 3 * i + 1) }) };
  const spec = CracktroSim.population({ population, count: 8, outcome: "x" });
  const survey = CracktroSim.create({ ...spec, seed: 42, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => survey.close());
  await survey.ready;
  await survey.step();
  const { sample } = await stateAt(survey, 1);
  const sim = create(t, { data: sample, validation: 2, test: 2, predict: [5] });
  await sim.ready;
  assert.deepEqual((await stateAt(sim, 0)).report.estimates, []);
  await sim.step();
  const { observations, scores, report } = await stateAt(sim, 1);
  assert.deepEqual(scores.map(s => [s.name, s.count]), [["train", 4], ["validation", 2], ["test", 2]]);
  assert.deepEqual(observations.map(r => r.index), [2, 7, 1, 0, 6, 5, 3, 4]);
  for (const row of observations) near(row.fitted, 3 * sample.indices[row.index] + 1);
  near(report.estimates.find(e => e.name === "response").estimate, 16);
});

test("seeded splits are disjoint, exclude held-out outcomes, and replay beyond checkpoint eviction", async t => {
  const x = Array.from({ length: 20 }, (_, i) => i);
  const config = { data: data({ x, y: x }), validation: 5, test: 3 };
  const sim = create(t, config);
  await sim.ready;
  await sim.step();
  const first = await stateAt(sim, 1);
  assert.deepEqual(first.scores.map(s => s.count), [12, 5, 3]);
  assert.equal(new Set(first.observations.map(r => r.index)).size, 20);
  const train = new Set(first.observations.filter(r => r.split === "train").map(r => r.index));
  const altered = await fit(t, { ...config, data: data({ x, y: x.map(i => train.has(i) ? i : 100) }) });
  assert.deepEqual(altered.coefficients, first.coefficients);
  assert.deepEqual(altered.associations, first.associations);
  assert.ok(altered.scores[1].rmse > 80);
  assert.equal(altered.scores[1].r2, undefined);
  await sim.step(10);
  const step11 = await stateAt(sim, 11);
  await sim.step(40);
  assert.ok((await sim.seek({ step: 11 })).exact);
  assert.deepEqual(await stateAt(sim, 11), step11);
  await sim.reset({ seed: 42 });
  await sim.step();
  assert.deepEqual(await stateAt(sim, 1), first);
  await sim.reset({ seed: 7 });
  await sim.step();
  assert.notDeepEqual((await stateAt(sim, 1)).observations, first.observations);
});

test("reject malformed, oversized, constant and rank-deficient designs", async t => {
  const x = [1, 2, 3, 4];
  for (const config of [
    { family: "logistic" }, { predictors: ["y"] }, { predictors: [] }, { predictors: ["x", "x"] },
    { validation: 2 }, { test: -1 }, { ridge: -1 }, { predict: [1, 2] }, { family: "unknown" },
    { data: data({ x: Array(513).fill(1), y: Array(513).fill(2) }) },
    { data: data({ x, y: [0, 0, 0, 0] }) }, { predictors: ["x", "z"], data: data({ x, y: x, z: x }) },
  ]) await assert.rejects(fit(t, config), { codeName: "INVALID_ARGUMENT" });
});

test("a long sequence yields to cancellation and leaves only whole fits", async t => {
  const x = Array.from({ length: 512 }, (_, i) => i);
  const sim = create(t, { data: data({ x, y: x.map(i => i % 2) }), family: "logistic", validation: 50 });
  await sim.ready;
  const interrupted = assert.rejects(sim.step(1_000_000), { codeName: "CANCELLED" });
  await delay(30);
  assert.equal((await sim.cancel("leave", { timeout: 1500 })).status, "CANCELLED");
  await interrupted;
  const { state, position } = sim.latest();
  assert.equal(state.fits, position.step);
  assert.equal(state.observations.length, state.fits ? 512 : 0);
});
