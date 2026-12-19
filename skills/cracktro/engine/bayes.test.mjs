import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

function create(t, config, seed = 42) {
  const sim = CracktroSim.create({ config, seed, worker: nodeWorker(new URL("./bayes.js", import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}

const observed = (...values) => ({ column: "x", data: { columns: [{ name: "x", values }] } });
const beta = { family: "beta", alpha: 1, beta: 1 };
const binary = { family: "binary", baseRate: 0.01, sensitivity: 0.9, falsePositive: 0.1 };
const normal = { family: "normal", mean: 0, sd: 2, noise: 1 };
const near = (x, y, tol = 1e-12) => assert.ok(Math.abs(x - y) < tol, `${x} not near ${y}`);

test("population sample order drives sequential updates and predictive probabilities", async t => {
  const values = Array.from({ length: 12 }, (_, i) => Number(i >= 6));
  const spec = CracktroSim.population({ population: { size: 12, data: observed(...values).data },
    outcome: "x", count: 8 });
  const survey = CracktroSim.create({ ...spec, seed: 42, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => survey.close());
  await survey.ready;
  await survey.step();
  const { sample } = await stateAt(survey, 1);
  const sim = create(t, CracktroSim.bayes({ ...binary, column: "x", data: sample }).config);
  await sim.ready;
  let odds = binary.baseRate / (1 - binary.baseRate);
  for (const [i, row] of sample.indices.entries()) {
    await sim.step();
    const state = await stateAt(sim, i + 1);
    assert.equal(state.last, values[row]);
    odds *= values[row] ? 9 : 1 / 9;
    const p = odds / (1 + odds);
    near(state.posterior.estimate, p);
    near(state.predictive.estimate, 0.1 + 0.8 * p);
    near(state.report.estimates.find(e => e.name === "predictive").estimate, state.predictive.estimate);
  }
});

test("uniform prior, analytic Beta(2,1) quantiles and a Beta(3,2) reference interval", async t => {
  const sim = create(t, { ...beta, ...observed(1, 0, 1) });
  await sim.ready;
  const initial = await stateAt(sim, 0);
  assert.deepEqual(initial.prior, initial.posterior);
  near(initial.prior.low, 0.025);
  await sim.step();
  const first = await stateAt(sim, 1);
  near(first.posterior.low, Math.sqrt(0.025));
  near(first.posterior.high, Math.sqrt(0.975));
  await sim.step(2);
  const { posterior, predictive, likelihood } = await stateAt(sim, 3);
  assert.equal(likelihood.successes, 2);
  assert.deepEqual([posterior.alpha, posterior.beta], [3, 2]);
  near(posterior.sd, 0.2);
  near(predictive.estimate, 0.6);
  near(posterior.low, 0.19412044968324335);
  near(posterior.high, 0.932414013511457);
  await sim.step();
  assert.equal(sim.position.step, 3);
});

test("Bayes rule separates a rare cause from a positive test and predicts the next test", async t => {
  const doc = await readFile(new URL("../sim/bayes.md", import.meta.url), "utf8");
  const config = JSON.parse(doc.match(/```json\s+([^`]+)```/)[1]);
  const sim = create(t, config);
  await sim.ready;
  await sim.step();
  const first = await stateAt(sim, 1);
  near(first.posterior.estimate, 1 / 12);
  near(first.likelihood.logTrue, Math.log(0.9));
  near(first.predictive.estimate, 1 / 6);
  await sim.step();
  near((await stateAt(sim, 2)).posterior.estimate, 0.01);
});

test("opposing evidence recovers even after both raw likelihoods underflow", async t => {
  const sim = create(t, { ...binary, ...observed(...Array(1000).fill(1), ...Array(1000).fill(0)) });
  await sim.ready;
  await sim.step(1000);
  assert.equal((await stateAt(sim, 1000)).posterior.estimate, 1);
  await sim.step(1000);
  near((await stateAt(sim, 2000)).posterior.estimate, 0.01);
});

test("normal precision adds; prediction includes irreducible observation noise", async t => {
  const sim = create(t, { ...normal, ...observed(1, 3) });
  await sim.ready;
  await sim.step(2);
  const { posterior, predictive, likelihood } = await stateAt(sim, 2);
  near(likelihood.mean, 2);
  near(likelihood.sd, Math.SQRT1_2);
  near(posterior.estimate, 16 / 9);
  near(posterior.sd, 2 / 3);
  near(posterior.high, 16 / 9 + 1.959964 * 2 / 3, 2e-6);
  near(predictive.sd, Math.sqrt(13) / 3);
});

test("seeded generation survives checkpoint seek, cancellation and reset", async t => {
  const sim = create(t, { ...normal, truth: 5, count: 10000 });
  await sim.ready;
  await sim.step(170);
  const original = await stateAt(sim, 170);
  assert.ok((await sim.seek({ step: 70 })).exact);
  await sim.step(100);
  assert.deepEqual(await stateAt(sim, 170), original);
  assert.equal((await sim.cancel()).status, "CANCELLED");
  await sim.reset({ seed: 42 });
  await sim.step(170);
  assert.deepEqual(await stateAt(sim, 170), original);
  await sim.reset({ seed: 43 });
  await sim.step(170);
  assert.notEqual((await stateAt(sim, 170)).last, original.last);
});

test("maximal skew retains a bounded snapshot and narrow interval", async t => {
  const sim = create(t, { ...beta, truth: 0, count: 10000, level: 0.999 });
  await sim.ready;
  await sim.step(10000);
  const state = await stateAt(sim, 10000);
  near(state.posterior.high, 1 - 0.0005 ** (1 / 10001));
  const { report, ...domain } = state;
  assert.ok(JSON.stringify(domain).length < 1024);
  assert.ok(JSON.stringify(report).length < 2048);
});

test("invalid observations, priors and ambiguous sources are rejected", async t => {
  for (const config of [
    { ...beta, ...observed(0.5) }, { ...beta, ...observed(1), alpha: -1 },
    { ...binary, ...observed(1), sensitivity: 1 }, { ...normal, ...observed(1), noise: 0 },
    { ...normal, ...observed(1), column: "missing" }, { ...beta, count: 10001, truth: 0 },
    { ...beta, ...observed(1), truth: 0 }, { ...beta, ...observed(1), level: 1 },
  ]) await assert.rejects(create(t, config).ready, { codeName: "INVALID_ARGUMENT" });
});
