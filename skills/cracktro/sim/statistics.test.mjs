import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import { optionalModules } from "../scaffold.mjs";

const read = url => readFileSync(url, "utf8");
const skill = new URL("../SKILL.md", import.meta.url);
const router = new URL(read(skill).match(/\[simulator\.md\]\(([^)]+)\)/)[1], skill);
const routed = name => new URL(read(router).match(new RegExp(`\\[${name}\\.md\\]\\(([^)]+)\\)`))[1], router);
const guide = routed("simulator-catalog");
const catalog = read(guide).split("## Model catalog")[1].split("\n## ")[0];
const configFrom = text => JSON.parse(text.match(/```json\r?\n([^`]+)```/)[1]);

async function open(t, spec) {
  const worker = nodeWorker(new URL(`../engine/${spec.model}`, import.meta.url));
  const sim = CracktroSim.create({ ...spec, worker, seed: 42 });
  t.after(() => sim.close());
  await sim.ready;
  return sim;
}

for (const name of ["population", "inference", "bayes", "regression", "causal"]) {
  test(`skill → ${name} guide → worker: run, rewind, cancel and reset`, async t => {
    const row = catalog.split("\n").find(line => line.includes(`CracktroSim.${name}(config)`));
    const [, path] = row.match(/\]\((sim\/[^)]+\.md)\)/);
    const [, helper, module] = row.match(/CracktroSim\.(\w+)\(config\).*`--with ([\w-]+)`/);
    assert.deepEqual(optionalModules(`CracktroSim.${helper}(config)`), ["sim", module]);
    const config = configFrom(read(new URL(path, guide)));
    const sim = await open(t, CracktroSim[helper](config));
    await sim.step();
    const first = await stateAt(sim, 1);
    assert.ok(JSON.stringify(first).length < 512 * 1024);
    await sim.seek({ step: 0 });
    await sim.step();
    assert.deepEqual(await stateAt(sim, 1), first);
    await sim.cancel("end experiment");
    await sim.reset({ seed: 42 });
    await sim.step();
    assert.deepEqual(await stateAt(sim, 1), first);
  });
}

test("population sample passes through the wire as an inference dataset", async t => {
  const config = configFrom(read(routed("simulator-statistics")).split("## Statistics lab")[1]);
  const survey = await open(t, CracktroSim.population(config));
  await survey.step();
  const { sample } = await stateAt(survey, 1);
  assert.deepEqual(sample.data.columns[0].values, sample.indices.map(i => config.population.data.columns[0].values[i]));
  const study = await open(t, CracktroSim.inference({
    method: "sampling", data: sample, column: "hours", size: 2, batch: 500,
  }));
  await study.step();
  const { result, samples, theoreticalSE, report } = await stateAt(study, 1);
  assert.deepEqual(report.design, sample.design);
  const mean = sample.data.columns[0].values.reduce((a, b) => a + b) / config.count;
  assert.equal(samples, 500);
  assert.ok(Math.abs(result.estimate - mean) < 4 * theoreticalSE / Math.sqrt(samples));
});

test("a population split is immutable and reusable across regression workers, steps and resets", async t => {
  const { splitFrom, catalog, serialize } = CracktroSim.statistics;
  const survey = await open(t, CracktroSim.population({
    ...catalog.population.example,
    attributes: [...catalog.population.example.attributes,
      { name: "y", expression: { op: "mul", args: [{ value: 3 }, { ref: "x" }] } }],
  }));
  await survey.step();
  const sample = await stateAt(survey, 1);
  const split = splitFrom(sample, 4, 3, 42);
  assert.throws(() => split.partition.train.pop(), TypeError);
  assert.deepEqual(split, splitFrom(sample, 4, 3, 42));
  assert.notDeepEqual(split.partition, splitFrom(sample, 4, 3, 43).partition);
  for (const ridge of [0, 1]) {
    const config = { ...JSON.parse(serialize(split)), predictors: ["x"], response: "y", ridge };
    const sim = await open(t, CracktroSim.regression(config));
    await sim.step(2);
    const state = await stateAt(sim, 2);
    assert.equal(state.report.source.engine, "population");
    assert.deepEqual(state.scores.map(s => s.count), [13, 4, 3]);
    if (!ridge) assert.ok(state.scores[2].rmse < 1e-12);
    for (const [group, rows] of Object.entries(split.partition))
      assert.deepEqual(state.observations.filter(o => o.split === group).map(o => o.index), rows);
    await sim.reset({ seed: 123 });
    await sim.step();
    assert.deepEqual((await stateAt(sim, 1)).observations, state.observations);
  }
});

test("reset validates composition edges even without a factory adapter", async t => {
  const config = CracktroSim.statistics.catalog.inference.example;
  const sim = await open(t, CracktroSim.inference(config));
  const source = { engine: "monteCarlo", seed: 42, step: 1, algorithm: "mulberry32" };
  const bad = { ...config, data: { ...config.data, source } };
  assert.throws(() => CracktroSim.inference(bad), /cannot pass monteCarlo rows/);
  await assert.rejects(sim.reset({ config: bad }), /cannot pass monteCarlo rows/);
});

test("paired Monte Carlo pilot feeds the known-variance power experiment", async t => {
  const { catalog, powerFrom, serialize } = CracktroSim.statistics;
  const pilot = await open(t, CracktroSim.monteCarlo({ ...catalog.monteCarlo.example, batch: 50000 }));
  await pilot.step();
  const state = await stateAt(pilot, 1);
  const config = powerFrom(state, "policy", 25);
  assert.ok(Math.abs(config.effect - 0.5) < 0.015);
  assert.throws(() => powerFrom(state, "baseline", 25), /nonzero paired variance/);
  assert.throws(() => powerFrom({}, "policy", 25), /completed Monte Carlo/);
  const study = await open(t, CracktroSim.inference({ ...config, batch: 50000 }));
  await study.step();
  const { report, power } = await stateAt(study, 1);
  assert.deepEqual(report.source, { engine: "monteCarlo", seed: 42, step: 1, algorithm: "mulberry32" });
  await assert.rejects(study.reset({ config: { ...config, pilot: { ...config.pilot, engine: "population" } } }), /pilot/);
  // P(|Z + 2.5| > 1.96) = 0.7054, allowing for both pilot and test error.
  assert.ok(Math.abs(power - 0.7054) < 0.03);
  assert.deepEqual(JSON.parse(serialize(report)).estimates, [{ name: "Power", estimate: power }]);
});

// First advance of every lesson on fd7b918, before shared registration.
const references = {
  population: [s => s.bias.estimate, [0.06, -3.4, 0]],
  inference: [s => s.result.low, [-3.25, -3.5]],
  bayes: [s => s.posterior.estimate, [1 / 12, 0.9]],
  regression: [s => s.scores[1].rmse, [2.3626466830394377, 1.482607501588144]],
  causal: [s => s.groups[0].effect.estimate, [0.102]],
  experiments: [s => s.results[1].mean, [11.004881800056271]],
};
test("seed 42 preserves the existing statistical and engineering lessons", async t => {
  let lesson;
  globalThis.window = { CracktroDeck: { slide(slide) { lesson = slide.build({ simLab: x => x }); } } };
  t.after(() => { delete globalThis.window; });
  for (const [id, [readout, expected]] of Object.entries(references)) {
    if (id === "experiments") await import("../starter/deck/experiments.js");
    else await import(`./statistics/${id}.js`);
    const scenarios = lesson.scenarios(CracktroSim);
    assert.equal(scenarios.length, expected.length);
    for (const [i, spec] of scenarios.entries()) {
      const sim = await open(t, spec);
      if (id === "experiments") {
        const initial = lesson.metrics(await stateAt(sim, 0));
        assert.deepEqual(initial.slice(1, 3).map(([, value]) => value), ["—", "—"]);
      }
      await sim.step(lesson.steps);
      const state = await stateAt(sim, lesson.steps);
      assert.ok(Math.abs(readout(state) - expected[i]) < 1e-10, `${id}: ${spec.label}`);
      assert.equal(state.report.seed, 42);
      assert.equal(state.report.step, lesson.steps);
      assert.ok(state.report.assumptions.length && state.report.estimates.length);
      if (id === "inference") {
        const { test, interval } = state.report.estimates[0];
        assert.equal(test.pValue, state.pValue);
        assert.equal(test.reject, state.reject);
        assert.equal(interval.level, 1 - state.cutoff);
      }
      if (id === "regression") assert.deepEqual(state.report.model.coefficients, state.coefficients);
      if (id === "experiments") {
        const results = state.results.map(({ mean, ...rest }) => rest);
        const metrics = lesson.metrics({ ...state, results });
        assert.deepEqual(metrics.slice(1, 3).map(([, value]) => value), state.results.map(r => r.mean.toFixed(2)));
      }
      assert.doesNotThrow(() => lesson.metrics(state));
      await sim.close();
    }
  }
});

test("the unadjusted regression on factual reviews reverses the paired causal effect", async t => {
  const config = configFrom(read(new URL("sim/causal.md", guide)));
  const world = await open(t, CracktroSim.causal(config));
  await world.step();
  const state = await stateAt(world, 1);
  const { groups } = state;
  const { dataFrom } = CracktroSim.statistics;
  assert.throws(() => dataFrom(state, "causal"), /cannot pass causal rows/);
  const data = dataFrom(state, "regression");
  assert.ok(Object.isFrozen(data.columns[0].values));
  const fit = await open(t, CracktroSim.regression({
    data, predictors: [config.treatment], response: config.outcome,
  }));
  await fit.step();
  const { coefficients, report } = await stateAt(fit, 1);
  assert.deepEqual(report.source, { engine: "causal", seed: 42, step: 1, algorithm: "mulberry32" });
  assert.ok(coefficients[1].estimate < 0);
  assert.ok(groups[0].effect.estimate > 0);
});
