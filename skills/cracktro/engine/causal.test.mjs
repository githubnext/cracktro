import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

function create(t, config, factory = CracktroSim.causal) {
  const spec = factory(config);
  const sim = CracktroSim.create({ ...spec, seed: 42, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}

const config = {
  batch: 8, treatment: "A", outcome: "Y", assumptions: "Independent randomized assignment; no interference.",
  nodes: [
    { name: "A", draw: { kind: "bernoulli", p: 0.5 } },
    { name: "U", draw: { kind: "normal", mean: 0, sd: 1 } },
    { name: "Y", equation: { op: "add", args: [{ ref: "U" }, { ref: "A" }] } },
  ],
};

test("population sample rows drive assignment and stay paired across interventions", async t => {
  const population = create(t, {
    population: { size: 4, data: { columns: [
      { name: "U", values: [1, 2, 4, 8] }, { name: "p", values: [0, 1, 0, 1] },
    ] } },
    outcome: "U", count: 3,
  }, CracktroSim.population);
  await population.ready;
  await population.step();
  const { sample } = await stateAt(population, 1);
  const sim = create(t, {
    data: sample, treatment: "A", outcome: "Y", stratum: "p",
    assumptions: "Assignment follows p; treatment adds one for every unit.",
    nodes: [{ name: "A", probability: { ref: "p" } }, config.nodes[2]],
  });
  await sim.ready;
  assert.deepEqual((await stateAt(sim, 0)).report.estimates, []);
  await sim.step();
  const first = await stateAt(sim, 1);
  assert.equal(first.samples, 3);
  const [u, p] = sample.data.columns.map(c => c.values);
  const [baseline, propensity, a, y, y0, y1] = first.data.columns.map(c => c.values);
  assert.deepEqual(baseline, u);
  assert.deepEqual(propensity, p);
  assert.deepEqual(a, p);
  assert.deepEqual(y, u.map((x, i) => x + p[i]));
  assert.deepEqual(y0, u);
  assert.deepEqual(y1, u.map(x => x + 1));
  assert.equal(first.report.estimates.find(e => e.name === "paired effect").estimate, 1);
  assert.ok(first.report.warnings.length);
});

test("stratified survey labels follow individuals through intervention and downstream composition", async t => {
  const survey = create(t, {
    population: { size: 4, data: { individual: "id", columns: [
      { name: "id", labels: ["a", "b", "c", "d"] },
      { name: "team", labels: ["red", "blue", "red", "blue"] },
      { name: "U", values: [1, 2, 3, 4] },
    ] } },
    method: "stratified", cohort: "team", outcome: "U", count: 2,
  }, CracktroSim.population);
  await survey.ready;
  await survey.step();
  const { dataFrom } = CracktroSim.statistics;
  const data = dataFrom(await stateAt(survey, 1), "causal");
  const sim = create(t, { ...config, data, batch: 3, nodes: [config.nodes[0], config.nodes[2]] });
  await sim.ready;
  await sim.step();
  const result = dataFrom(await stateAt(sim, 1), "inference");
  assert.equal(result.individual, "id");
  assert.equal(result.design.strata, "team");
  for (const column of data.columns) {
    const key = column.labels ? "labels" : "values";
    assert.deepEqual(result.columns.find(c => c.name === column.name)[key], [...column[key], column[key][0]]);
  }
  const invalid = create(t, { ...config, data, nodes: [config.nodes[0], { name: "Y", equation: { ref: "team" } }] });
  await assert.rejects(invalid.ready, /unknown or forward reference team/);
});

test("short batches continue across rows and wrap without losing position on replay", async t => {
  const sim = create(t, {
    ...config, batch: 2, data: { columns: [{ name: "U", values: [2, 5, 9] }] },
    nodes: [config.nodes[0], config.nodes[2]],
  });
  await sim.ready;
  await sim.step(2);
  const end = await stateAt(sim, 2);
  assert.deepEqual(end.data.columns[0].values, [2, 5, 9, 2]);
  await sim.seek({ step: 1 });
  await sim.step();
  assert.deepEqual(await stateAt(sim, 2), end);
});

test("reject categorical inputs, shadowed nodes, reserved outcomes and missing treatment mechanisms", async t => {
  for (const column of [
    { name: "team", labels: ["red"] }, { name: "U", values: [2] }, { name: "Y(0)", values: [0] },
    { name: "A", values: [1] },
  ]) {
    const nodes = column.name === "A" ? config.nodes.slice(1) : config.nodes;
    const sim = create(t, { ...config, nodes, data: { columns: [column] } });
    await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT" });
  }
});

test("shared noise cancels exactly up to rounding; bounded rows and moments replay", async t => {
  const sim = create(t, config);
  await sim.ready;
  await sim.step(90);
  const end = await stateAt(sim, 90);
  assert.equal(CracktroSim.statistics.validate(end.data), 128);
  const [a, u, y, y0, y1] = end.data.columns.map(c => c.values);
  assert.deepEqual(y0, u);
  assert.deepEqual(y1, u.map(x => x + 1));
  assert.deepEqual(y, a.map((x, i) => x ? y1[i] : y0[i]));
  assert.ok(Math.abs(end.groups[0].effect.estimate - 1) < 1e-14);
  assert.ok(end.groups[0].effect.stderr < 1e-14);
  await sim.seek({ step: 66 });
  assert.equal((await stateAt(sim, 66)).samples, 528);
  await sim.seek({ step: 90 });
  assert.deepEqual(await stateAt(sim, 90), end);
  await sim.reset({ seed: 42 });
  await sim.step(90);
  assert.deepEqual(await stateAt(sim, 90), end);
});

test("PR lab reproduces Simpson reversal, standardization and collider selection", async t => {
  let lab;
  globalThis.window = { CracktroDeck: { slide(mod) { lab = mod.build({ simLab: spec => spec }); } } };
  try { await import("../sim/statistics/causal.js"); }
  finally { delete globalThis.window; }
  const [spec] = lab.scenarios(CracktroSim);
  const guide = await readFile(new URL("../sim/causal.md", import.meta.url), "utf8");
  assert.deepEqual(JSON.parse(guide.match(/```json\s+([\s\S]*?)```/)[1]), spec.config);
  const sim = create(t, spec.config);
  await sim.ready;
  assert.equal(lab.metrics(await stateAt(sim, 0))[1][1], "—");
  await sim.step(lab.steps);
  assert.match(lab.metrics(await stateAt(sim, lab.steps))[5][1], /^\d+\.\d pp$/);
  await sim.step(90);
  const state = await stateAt(sim, 100);
  const [all, easy, hard, selected] = state.groups;
  const near = (x, expected) => assert.ok(Math.abs(x - expected) < 0.025, `${x} vs ${expected}`);
  near(all.observed[0].estimate, 0.74);
  near(all.observed[1].estimate, 0.36);
  near(all.interventions[0].estimate, 0.5);
  near(all.interventions[1].estimate, 0.6);
  near(all.association.estimate, -0.38);
  near(selected.association.estimate, -0.64);
  for (const x of [easy.association, hard.association, state.standardized, all.effect]) near(x.estimate, 0.1);
  const [y0, y1] = state.data.columns.slice(-2);
  assert.ok(y1.values.every((x, i) => x >= y0.values[i]), "shared threshold precludes harm");
});

test("no overlap: omit empirical contrasts, still simulate both interventions", async t => {
  const sim = create(t, { ...config, stratum: "Z", nodes: [
    { name: "Z", draw: { kind: "bernoulli", p: 0.5 } },
    { name: "A", equation: { ref: "Z" } }, ...config.nodes.slice(1),
  ] });
  await sim.ready;
  await sim.step(10);
  const state = await stateAt(sim, 10);
  assert.equal(state.standardized, undefined);
  assert.equal(state.groups[1].association, undefined);
  assert.equal(state.groups[2].interventions.length, 2);
});

test("reject malformed DAGs, post-treatment strata, missing assumptions and excessive work", async t => {
  for (const change of [
    { assumptions: "" }, { batch: 1025 }, { nodes: [...config.nodes].reverse() },
    { nodes: [...config.nodes, config.nodes[0]] },
    { nodes: [...config.nodes, { name: "M", equation: { ref: "A" } }], stratum: "M" },
    { nodes: [...config.nodes, { name: "M", equation: { ref: "A", lag: 1 } }] },
    { nodes: [...config.nodes, { name: "M", draw: { kind: "bernoulli", p: 2 } }] },
  ]) await assert.rejects(create(t, { ...config, ...change }).ready, { codeName: "INVALID_ARGUMENT" });
});

test("reject invalid probabilities even in the unobserved world", async t => {
  const sim = create(t, { ...config, nodes: [
    { name: "A", draw: { kind: "constant", value: 0 } },
    { name: "Y", probability: { op: "mul", args: [{ ref: "A" }, { value: 2 }] } },
  ] });
  await sim.ready;
  await assert.rejects(sim.step(), { codeName: "INVALID_ARGUMENT" });
});

test("cancel long runs at whole batch boundaries", async t => {
  const sim = create(t, { ...config, batch: 1024 });
  await sim.ready;
  const interrupted = assert.rejects(sim.step(100000), { codeName: "CANCELLED" });
  assert.equal((await sim.cancel("stop", { timeout: 1500 })).status, "CANCELLED");
  await interrupted;
  const { state, position } = sim.latest();
  assert.equal(state.samples, position.step * 1024);
});
