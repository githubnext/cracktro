import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

function create(t, config) {
  const spec = CracktroSim.causal(config);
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
