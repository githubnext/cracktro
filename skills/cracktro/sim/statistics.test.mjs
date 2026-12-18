import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import { optionalModules } from "../scaffold.mjs";

const read = url => readFileSync(url, "utf8");
const skill = new URL("../SKILL.md", import.meta.url);
const guide = new URL(read(skill).match(/\[simulator\.md\]\(([^)]+)\)/)[1], skill);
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
  const config = configFrom(read(guide).split("## Statistics lab")[1]);
  const survey = await open(t, CracktroSim.population(config));
  await survey.step();
  const { sample } = await stateAt(survey, 1);
  assert.deepEqual(sample.data.columns[0].values, sample.indices.map(i => config.population.data.columns[0].values[i]));
  const study = await open(t, CracktroSim.inference({
    method: "sampling", data: sample.data, column: "hours", size: 2, batch: 500,
  }));
  await study.step();
  const { result, samples, theoreticalSE } = await stateAt(study, 1);
  const mean = sample.data.columns[0].values.reduce((a, b) => a + b) / config.count;
  assert.equal(samples, 500);
  assert.ok(Math.abs(result.estimate - mean) < 4 * theoreticalSE / Math.sqrt(samples));
});

test("the unadjusted regression on factual reviews reverses the paired causal effect", async t => {
  const config = configFrom(read(new URL("sim/causal.md", guide)));
  const world = await open(t, CracktroSim.causal(config));
  await world.step();
  const { data, groups } = await stateAt(world, 1);
  const fit = await open(t, CracktroSim.regression({
    data, predictors: [config.treatment], response: config.outcome,
  }));
  await fit.step();
  const { coefficients } = await stateAt(fit, 1);
  assert.ok(coefficients[1].estimate < 0);
  assert.ok(groups[0].effect.estimate > 0);
});
