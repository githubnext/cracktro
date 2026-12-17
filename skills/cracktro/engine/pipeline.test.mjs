import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

const stages = [{ name: "CI", serviceTime: 1 }, { name: "Review", serviceTime: 2 }];

function create(t, config, seed) {
  const spec = CracktroSim.pipeline(config);
  const sim = CracktroSim.create({ ...spec, seed, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  return sim;
}

async function at(sim, time) {
  await sim.seek({ time });
  const { promise, resolve, reject } = Promise.withResolvers();
  const timer = setTimeout(() => reject(new Error(`missing snapshot at ${time}`)), 3000);
  const off = sim.subscribe(s => {
    if (s.runId === sim.runId && s.position.time === time) resolve(s.state);
  });
  try {
    const state = await promise;
    if (state.rejected !== undefined) return state;
    let incoming = state.arrived;
    for (const stage of state.stages) {
      assert.equal(stage.queued + stage.busy + stage.completed, incoming);
      assert.ok(!stage.queued || stage.busy >= stage.workers);
      incoming = stage.completed;
    }
    assert.equal(state.completed, incoming);
    return state;
  } finally { off(); clearTimeout(timer); }
}

test("Pipeline.cfg scenario: resize, pause, transfer simultaneous completions, and replay", async t => {
  const sim = create(t, { stages, arrivalInterval: 2 });
  await sim.ready;
  const injected = await sim.call("Inject", { count: 2 });
  assert.deepEqual(Object.keys(injected).sort(), ["arrived", "completed", "stages"]);
  await sim.call("SetWorkers", { name: "CI", workers: 2 });
  assert.deepEqual((await at(sim, 1)).stages, [
    { name: "CI", workers: 2, queued: 0, busy: 0, completed: 2 },
    { name: "Review", workers: 1, queued: 1, busy: 1, completed: 0 },
  ]);
  await sim.call("SetWorkers", { name: "Review", workers: 0 });
  assert.equal((await at(sim, 2)).stages[1].busy, 1);
  assert.deepEqual((await at(sim, 3)).stages[1],
    { name: "Review", workers: 0, queued: 2, busy: 0, completed: 1 });
  const resumed = await sim.call("SetWorkers", { name: "Review", workers: 2 });
  assert.equal(resumed.stages[1].busy, 2);
  const end = await at(sim, 6);
  assert.equal(end.arrived, 5);
  assert.equal(end.completed, 3);
  await at(sim, 1);
  assert.deepEqual(await at(sim, 6), end);
});

test("manual bursts drain through three stages without extra arrivals or fractional drift", async t => {
  const sim = create(t, { stages: stages.concat({ name: "Merge", serviceTime: 3 })
    .map(s => ({ ...s, serviceTime: s.serviceTime / 10 })) });
  await sim.ready;
  await sim.call("Inject", { count: 2 });
  assert.equal((await at(sim, 0.6)).completed, 1);
  assert.equal((await at(sim, 0.9)).completed, 2);
  assert.equal((await at(sim, 10)).arrived, 2);
});

test("timing changes reschedule arrivals but preserve active jobs even when overtaken", async t => {
  const sim = create(t, { stages: [{ name: "CI", serviceTime: 5, workers: 2 }], arrivalInterval: 2 });
  await sim.ready;
  await sim.call("Inject", { count: 1 });
  await at(sim, 1);
  await sim.call("SetTiming", { arrivalInterval: 3 });
  await sim.call("SetTiming", { name: "CI", serviceTime: 0.5 });
  assert.equal((await at(sim, 3)).arrived, 1);
  assert.equal((await at(sim, 4.5)).completed, 1);
  assert.equal((await at(sim, 5)).completed, 2);
});

test("bad durations, ambiguous stages and invalid commands are rejected", async t => {
  for (const config of [{ stages: [] }, { stages: [stages[0], stages[0]] },
    { stages, arrivalInterval: 0 }, { stages: [{ name: "CI", serviceTime: -1 }] }]) {
    await assert.rejects(create(t, config).ready, { codeName: "INVALID_ARGUMENT" });
  }
  const sim = create(t, { stages });
  await sim.ready;
  for (const request of [{ name: "CI" }, { name: "CI", workers: 1025 }, { name: "X", workers: 1 }])
    await assert.rejects(sim.call("SetWorkers", request), { codeName: "INVALID_ARGUMENT" });
  await assert.rejects(sim.call("Inject", { count: 0 }), { codeName: "INVALID_ARGUMENT" });
  await assert.rejects(sim.call("SetTiming", { arrivalInterval: 1, name: "CI", serviceTime: 1 }),
    { codeName: "INVALID_ARGUMENT" });
  await assert.rejects(sim.call("Inject", { count: 1, priority: 1 }), { codeName: "INVALID_ARGUMENT" });
});

const fixed = value => ({ kind: "constant", value });
const node = (name, options) => ({ name, service: fixed(1), ...options });
const workflow = (nodes, arrival) => ({ graph: { entry: nodes[0].name, nodes, arrival } });
const fork = node("Build", { workers: 2, capacity: 2, next: ["Tests", "Lint"], routing: "all", join: "Review" });
const checks = [
  node("Tests", { service: fixed(2), capacity: 1, next: ["Review"] }),
  node("Lint", { capacity: 1, next: ["Review"] }),
];

test("graph forks atomically, holds a worker under backpressure, and joins once per job", async t => {
  const sim = create(t, workflow([fork, ...checks, node("Review")]));
  await sim.ready;
  const burst = await sim.call("Inject", { count: 3 });
  assert.equal(burst.rejected, 1);
  const early = await at(sim, 2);
  assert.equal(early.stages[0].blocked, 1);
  assert.deepEqual(early.stages.map(s => s.busy), [1, 1, 0, 0]);
  assert.deepEqual((await at(sim, 3)).stages.map(s => s.busy), [0, 1, 1, 1]);
  assert.equal((await at(sim, 4)).completed, 1);
  const drained = await at(sim, 6);
  assert.deepEqual(drained.stages.map(s => s.completed), [2, 2, 2, 2]);
  assert.equal(drained.meanLatency, 5);
  assert.equal(drained.throughput, 2 / 6);
  assert.equal(drained.stages[0].utilization, 4 / 12);
  assert.equal(drained.arrived, drained.completed + drained.rejected);
});

test("graph routing picks a single branch, merging at the shared exit without a barrier", async t => {
  for (const routing of ["shortest", "roundRobin"]) {
    const sim = create(t, workflow([
      node("Route", { routing, workers: 4, next: ["Tests", "Lint"] }),
      checks[0], { ...checks[1], capacity: 4 }, node("Review"),
    ]));
    await sim.ready;
    await sim.call("Inject", { count: 4 });
    const first = await at(sim, 1);
    assert.equal(first.stages[0].blocked, routing === "shortest" ? 0 : 1);
    assert.equal(first.stages[2].queued, routing === "shortest" ? 2 : 1);
    assert.equal((await at(sim, 10)).completed, 4);
  }
});

test("queue priority is nonpreemptive; metrics include idle time and changes in worker count", async t => {
  const sim = create(t, workflow([node("A", { service: fixed(2) })]));
  await sim.ready;
  await sim.call("Inject", { count: 2 });
  await at(sim, 1);
  await sim.call("Inject", { count: 1, priority: 10 });
  const second = await at(sim, 4);
  assert.equal(second.meanLatency, (2 + 3) / 2);
  assert.equal(second.stages[0].meanWait, 5 / 3);
  await sim.call("SetWorkers", { name: "A", workers: 2 });
  await sim.call("SetTiming", { name: "A", serviceTime: 0.5 });
  assert.equal((await at(sim, 5)).completed, 2);
  assert.equal((await at(sim, 8)).stages[0].utilization, 6 / 12);
});

test("Workflow.cfg: retries wait outside a full fork and fail after two loops per job", async t => {
  const sim = create(t, workflow([
    { ...fork, service: fixed(4), capacity: 1 }, ...checks,
    node("Review", { retry: { to: "Build", p: 1, limit: 2 } }),
  ]));
  await sim.ready;
  await sim.call("Inject", { count: 1 });
  await at(sim, 4);
  await sim.call("Inject", { count: 1 });
  assert.equal((await at(sim, 7)).pendingRetries, 1);
  const final = await at(sim, 27);
  assert.equal(final.retries, 4);
  assert.equal(final.failed, 2);
  assert.equal(final.completed + final.pendingRetries, 0);
  assert.deepEqual(final.stages.map(s => s.completed), [6, 6, 6, 6]);
});

test("seeded graph replay restores active forks, random streams and journaled commands", async t => {
  const config = workflow([
    fork, ...checks, node("Review", { service: { kind: "uniform", min: 0.1, max: 2 },
      retry: { to: "Build", p: 0.4, limit: 2 }, routing: "random", next: ["Ship", "Hold"] }),
    node("Ship"), node("Hold"),
  ], { kind: "exponential", rate: 1 });
  const sim = create(t, config, 42);
  await sim.ready;
  await sim.step(90);
  await sim.call("SetWorkers", { name: "Tests", workers: 2 });
  await sim.call("Inject", { count: 1, priority: 3 });
  const end = await at(sim, 160);
  assert.ok(end.completed && end.retries && end.rejected);
  const back = await sim.seek({ step: 70 });
  assert.match(back.reason, /checkpoint at step 64/);
  assert.deepEqual(await at(sim, 160), end);
  await sim.seek({ step: 0 });
  assert.deepEqual(await at(sim, 160), end);
});

test("malformed graphs and excessive graph bursts are rejected", async t => {
  for (const config of [
    { ...workflow([node("A")]), stages },
    workflow([node("A", { next: ["missing"] })]),
    workflow([node("A", { next: ["A"] })]),
    workflow([node("A", { capacity: 0 })]),
    workflow([node("A", { service: fixed(0) })]),
    workflow([node("A")], { kind: "normal", mean: 1, sd: 1 }),
    workflow([node("A", { retry: { to: "A", p: 1.1, limit: 1 } })]),
    workflow([fork, checks[0], node("Lint"), node("Review")]),
  ]) await assert.rejects(create(t, config).ready, { codeName: "INVALID_ARGUMENT" });
  const sim = create(t, workflow([node("A")]));
  await sim.ready;
  await assert.rejects(sim.call("Inject", { count: 4294967295 }), { codeName: "INVALID_ARGUMENT" });
});
