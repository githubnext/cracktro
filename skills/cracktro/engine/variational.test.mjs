import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

function create(t, config, seed = 7) {
  const spec = CracktroSim.variational(config);
  const sim = CracktroSim.create({ config: spec.config, seed, worker: nodeWorker(new URL("./variational.js", import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}

async function run(sim, steps) {
  await sim.ready;
  for (let i = 0; i < steps; i++) await sim.step();
  return stateAt(sim, steps);
}

const gaussian = { target: "gaussian", mean: [1, -2], cov: [{ values: [1, 0.8] }, { values: [0.8, 1] }] };

test("every estimator approaches the mean-field optimum of a correlated Gaussian", async t => {
  const sim = create(t, { ...gaussian, estimators: ["score", "score-cv", "reparam"], samples: 64, rate: 0.2 });
  const state = await run(sim, 600);
  // Mean-field KL(q || p) underestimates spread: sd = 1 / sqrt(precision diagonal) = sqrt(1 - 0.8^2) = 0.6.
  assert.deepEqual(state.optimum.sd.map(x => +x.toFixed(9)), [0.6, 0.6]);
  for (const r of state.runs) {
    assert.equal(r.diverged, false);
    r.mean.forEach((m, i) => assert.ok(Math.abs(m - gaussian.mean[i]) < 0.15, `${r.estimator} mean ${m}`));
    r.sd.forEach(sd => assert.ok(Math.abs(sd - 0.6) < 0.1, `${r.estimator} sd ${sd}`));
    // Normalized target: ELBO = -KL(q || p). At the optimum KL = (sum log precision_ii + log det cov) / 2 = -log(0.6).
    assert.ok(Math.abs(r.average - Math.log(0.6)) < 0.1, `${r.estimator} average ELBO ${r.average}`);
  }
});

test("control variates and reparameterization cut gradient variance on shared draws", async t => {
  const sim = create(t, { ...gaussian, estimators: ["score", "score-cv", "reparam"], samples: 32, start: { mean: [3, 3], sd: [2, 2] } });
  const { runs: [score, cv, reparam] } = await run(sim, 1);
  assert.ok(cv.variance < score.variance * 0.75, `cv ${cv.variance} vs score ${score.variance}`);
  assert.ok(reparam.variance < cv.variance, `reparam ${reparam.variance} vs cv ${cv.variance}`);
  assert.equal(score.elbo, cv.elbo);
  assert.equal(score.elbo, reparam.elbo);
});

test("seeded runs replay exactly, seek restores state and draws are published per run", async t => {
  const config = { target: "mixture", components: [{ weight: 1, mean: [-2], sd: [0.5] }, { weight: 1, mean: [2], sd: [0.5] }],
    estimators: ["score-cv"], samples: 8, draws: 4, rate: 0.3, start: { mean: [0.5], sd: [3] } };
  const a = create(t, config), b = create(t, config);
  const [sa, sb] = await Promise.all([run(a, 300), run(b, 300)]);
  assert.deepEqual(sa.runs, sb.runs);
  assert.equal(sa.runs[0].draws.length, 4);
  // Reverse KL is mode seeking: one mode wins rather than a wide average.
  assert.ok(Math.abs(Math.abs(sa.runs[0].mean[0]) - 2) < 1, `mean ${sa.runs[0].mean[0]}`);
  await a.seek({ step: 10 });
  const back = await stateAt(a, 10);
  await b.seek({ step: 10 });
  assert.deepEqual(back.runs, (await stateAt(b, 10)).runs);
  await a.seek({ step: 0 });
  const start = await stateAt(a, 0);
  assert.equal(start.runs[0].elbo, undefined);
  assert.ok(Math.abs(start.runs[0].sd[0] - 3) < 1e-12);
});

test("logistic regression fits an unnormalized posterior and the density command reads a grid", async t => {
  const x = [[1, -2], [1, -1], [1, -0.5], [1, 0.5], [1, 1], [1, 2], [1, 0], [1, 1.5]].map(values => ({ values }));
  const y = [0, 0, 1, 0, 1, 1, 0, 1];
  const sim = create(t, { target: "logistic", x, y, priorSd: 2, estimators: ["score-cv"], samples: 32, rate: 0.2 });
  const state = await run(sim, 400);
  assert.equal(state.normalized, false);
  assert.equal(state.optimum, undefined);
  assert.ok(state.runs[0].mean[1] > 0.5, `slope ${state.runs[0].mean[1]}`);
  const grid = await sim.commands.Density({ axes: [0, 1], lower: [-3, -3], upper: [3, 3], size: 5 });
  assert.equal(grid.size, 5);
  assert.equal(grid.values.length, 25);
  assert.ok(grid.values.every(Number.isFinite));
  const line = await sim.commands.Density({ axes: [1], lower: [-3], upper: [3], size: 7, at: [0, 0] });
  assert.equal(line.values.length, 7);
  await assert.rejects(sim.commands.Density({ axes: [2], lower: [0], upper: [1], size: 4 }), /axes/);
});

test("configurations are validated before any draw", async t => {
  for (const [config, pattern] of [
    [{ target: "code", mean: [0] }, /target must be/],
    [{ ...gaussian, cov: [{ values: [1, 2] }, { values: [2, 1] }] }, /positive definite/],
    [{ ...gaussian, estimators: ["score", "score"] }, /distinct/],
    [{ ...gaussian, estimators: ["score-cv"], samples: 1 }, /two samples/],
    [{ target: "logistic", x: [{ values: [1] }], y: [2] }, /0 or 1/],
  ]) {
    const sim = create(t, config);
    await assert.rejects(sim.ready, pattern);
  }
});

test("the guide documents every estimator and the paper's algorithm", async () => {
  const doc = await readFile(new URL("../sim/variational.md", import.meta.url), "utf8");
  for (const term of ["score", "score-cv", "reparam", "Density", "adagrad", "robbins-monro", "Ranganath"]) assert.match(doc, new RegExp(term));
});
