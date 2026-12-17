import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

const stages = [{ name: "CI", serviceTime: 1 }, { name: "Review", serviceTime: 2 }];

function create(t, config) {
  const spec = CracktroSim.pipeline(config);
  const sim = CracktroSim.create({ ...spec, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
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
  await sim.call("Inject", { count: 2 });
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
});
