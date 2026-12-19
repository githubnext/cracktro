import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

const base = {
  population: { size: 4, data: { columns: [
    { name: "team", labels: ["A", "A", "B", "B"] },
    { name: "hours", values: [2, 2, 10, 10] },
    { name: "response", values: [9, 9, 1, 1] },
  ] } },
  cohort: "team", outcome: "hours", count: 4,
};
function create(t, options) {
  const spec = CracktroSim.population({ ...base, ...options });
  const sim = CracktroSim.create({ ...spec, seed: 42, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}
async function survey(t, options, n = 1) {
  const sim = create(t, options);
  await sim.ready;
  await sim.step(n);
  return stateAt(sim, n);
}

test("census preserves row identity and uses distinct population and sample denominators", async t => {
  const s = await survey(t, {});
  assert.deepEqual(s.sample.indices, [2, 1, 3, 0]); // legacy seed 42
  assert.equal(new Set(s.sample.indices).size, 4);
  assert.equal(CracktroSim.statistics.validate(s.sample.data), 4);
  for (const [i, row] of s.sample.indices.entries()) {
    assert.equal(s.sample.data.columns[0].labels[i], row < 2 ? "A" : "B");
    assert.equal(s.sample.data.columns[1].values[i], row < 2 ? 2 : 10);
  }
  assert.equal(s.populationMean, 6);
  assert.equal(s.populationVariance, 16);
  assert.equal(s.sampleVariance, 64 / 3);
  assert.equal(s.distance, 0);
  assert.equal(s.error, 0);
});

test("sampling with replacement preserves boolean values and remaps repeated missing rows", async t => {
  const flags = [false, true, true, false];
  const population = { size: 4, data: { columns: [
    ...base.population.data.columns, { name: "flag", booleans: flags, missing: [1, 3] },
  ] } };
  const { sample } = await survey(t, { population, count: 32, replacement: true });
  assert.deepEqual(sample.design, { method: "random", count: 32, replacement: true, cohort: "team" });
  const flag = sample.data.columns.at(-1);
  assert.deepEqual(flag.booleans, sample.indices.map(i => flags[i]));
  assert.deepEqual(flag.missing, sample.indices.flatMap((row, i) => row % 2 ? [i] : []));
  await assert.rejects(create(t, { population, outcome: "flag" }).ready, { codeName: "INVALID_ARGUMENT" });
});

test("positive weight scaling preserves draw order and selection partitions eligible rows", async t => {
  for (const replacement of [false, true]) {
    const weights = Array.from({ length: 41 }, (_, i) => i % 7);
    const eligible = weights.flatMap((w, i) => w ? [i] : []);
    const draw = async scale => {
      const { sample } = await survey(t, {
        population: { size: weights.length, data: { columns: [
          { name: "hours", values: weights }, { name: "w", values: weights.map(w => w * scale) },
        ] } },
        cohort: undefined, count: eligible.length, method: "weighted", weight: "w", replacement,
      });
      return sample.indices;
    };
    const indices = await draw(1);
    assert.deepEqual(await draw(256), indices);
    assert.ok(indices.every(i => weights[i] > 0));
    if (!replacement) assert.deepEqual(indices.sort((a, b) => a - b), eligible);
  }
});

test("whole clusters differ from proportional strata; fractional quotas still total count", async t => {
  const cluster = await survey(t, { method: "cluster", count: 1 });
  assert.equal(cluster.distance, 0.5);
  assert.ok([[0, 1], [2, 3]].some(pair => pair.every((i, j) => cluster.sample.indices[j] === i)));
  const strata = await survey(t, { method: "stratified", count: 2 });
  assert.deepEqual(strata.cohorts.map(g => g.sampleCount), [1, 1]);
  assert.equal(strata.sampleMean, 6);
  const odd = await survey(t, { method: "stratified", count: 3 });
  assert.equal(new Set(odd.sample.indices).size, 3);
  assert.deepEqual(odd.cohorts.map(g => g.sampleCount).sort(), [1, 2]);
});

test("unequal response converges to 0.9 × 2 + 0.1 × 10 rather than 6; random draws center on 6", async t => {
  for (const method of ["random", "biased"]) {
    const s = await survey(t, {
      method, weight: method === "biased" ? "response" : undefined, count: 20, replacement: true,
    }, 2000);
    assert.ok(Math.abs(s.bias.estimate - (method === "biased" ? -3.2 : 0)) < 0.08);
    assert.equal(s.sample.indices.length, 20);
  }
});

test("successive weighted draws exclude zero masses and previously selected units", async t => {
  const s = await survey(t, {
    population: { size: 4, data: { columns: [
      ...base.population.data.columns.slice(0, 2), { name: "w", values: [0, 1e30, 0, 1] },
    ] } }, method: "weighted", weight: "w", count: 2,
  });
  assert.deepEqual(s.sample.indices, [1, 3]);
});

test("joint mixture rows and correlated expressions replay across checkpoints, seek and reset", async t => {
  const sim = create(t, {
    population: { size: 500 }, mixture: { weights: [1, 3], data: { columns: [
      { name: "team", labels: ["A", "B"] }, { name: "base", values: [1, 2] },
    ] } },
    attributes: [
      { name: "noise", distribution: { kind: "normal", mean: 0, sd: 1 } },
      { name: "hours", expression: { op: "add", args: [{ ref: "base" }, { ref: "noise" }] } },
    ], count: 500,
  });
  await sim.ready;
  await sim.step(70);
  const expected = await stateAt(sim, 70);
  const [team, level, noise, hours] = expected.sample.data.columns;
  assert.ok(Math.abs(expected.populationMean - 1.75) < 0.15);
  hours.values.forEach((x, i) => {
    assert.equal(level.values[i], team.labels[i] === "A" ? 1 : 2);
    assert.equal(x, level.values[i] + noise.values[i]);
  });
  await sim.step(3);
  assert.ok((await sim.seek({ step: 70 })).exact);
  assert.deepEqual(await stateAt(sim, 70), expected);
  await sim.reset({ seed: 42 });
  await sim.step(70);
  assert.deepEqual(await stateAt(sim, 70), expected);
});

test("invalid frames, designs, scales and excessive work fail before sampling", async t => {
  for (const bad of [
    { count: 5 }, { method: "cluster", count: 3 }, { method: "weighted" }, { cohort: "hours" },
    { method: "unknown" }, { population: { ...base.population, size: 3 } },
    { population: { size: 10 }, attributes: [{ name: "hours", expression: { ref: "missing" } }] },
    { population: { size: 10000 }, cohort: undefined, attributes: [
      { name: "hours", distribution: { kind: "constant", value: 1 } },
    ], method: "weighted", weight: "hours", count: 101 },
  ]) await assert.rejects(create(t, bad).ready, { codeName: "INVALID_ARGUMENT" });
});

test("a long run cancels without partial surveys", async t => {
  const sim = create(t, { count: 100, replacement: true });
  await sim.ready;
  const interrupted = assert.rejects(sim.step(10000000), { codeName: "CANCELLED" });
  await delay(40);
  assert.equal((await sim.cancel("stop", { timeout: 1500 })).status, "CANCELLED");
  await interrupted;
  const { state, position } = sim.latest();
  assert.equal(state.draws, position.step);
  assert.equal(state.sample.indices.length, state.draws ? 100 : 0);
});

test("both documented configs and all three RepoTown readings run on the worker", async t => {
  const doc = await readFile(new URL("../sim/population.md", import.meta.url), "utf8");
  const examples = [...doc.matchAll(/```json\n([^`]+)```/g)];
  assert.equal(examples.length, 2);
  for (const [, text] of examples) {
    const config = JSON.parse(text);
    const state = await survey(t, config);
    assert.equal(CracktroSim.statistics.validate(state.sample.data), config.count);
  }
  let lab;
  globalThis.window = { CracktroDeck: { slide: slide => { lab = slide.build({ simLab: x => x }); } } };
  try { await import("../sim/statistics/population.js"); }
  finally { delete globalThis.window; }
  const results = [];
  for (const { config } of lab.scenarios(CracktroSim)) {
    const sim = create(t, config);
    await sim.ready;
    assert.equal(lab.metrics(await stateAt(sim, 0))[2][1], "—");
    await sim.step(lab.steps);
    results.push(lab.metrics(await stateAt(sim, lab.steps)).at(-1)[1]);
  }
  assert.match(results[1], /^-3\./);
  assert.equal(results[2], "0.00 h");
});
