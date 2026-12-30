import assert from "node:assert/strict";
import test from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../../../skills/cracktro/sim.mjs";

const model = new URL("../sim/network.js", import.meta.url);

function create(config = {}, seed = 41) {
  return CracktroSim.create({ name: "port-network", worker: nodeWorker(model), seed, config });
}

async function advance(sim, count) {
  const target = sim.position.step + count;
  const snapshot = stateAt(sim, target);
  await sim.step(count);
  return snapshot;
}

async function seek(sim, step) {
  const snapshot = stateAt(sim, step);
  const result = await sim.seek({ step });
  return { result, state: await snapshot };
}

test("seeded runs reproduce their state after checkpoints and rewind", async () => {
  const sims = [create(), create(), create({}, 42)];
  try {
    await Promise.all(sims.map(sim => sim.ready));
    const [first, same, other] = await Promise.all(sims.map(sim => advance(sim, 35)));
    assert.deepEqual(first, same);
    assert.notDeepEqual(first.demand, other.demand);
    const back = await seek(sims[0], 5);
    assert.equal(back.result.exact, true);
    assert.equal(back.result.reproducible, true);
    const replay = await seek(sims[0], 35);
    assert.deepEqual(replay.state, first);
  } finally {
    await Promise.all(sims.map(sim => sim.close()));
  }
});

test("each tick conserves containers and respects route and port capacities", async () => {
  const sims = [create(), create({ redundancy: true }), create({ noDisruption: true })];
  try {
    await Promise.all(sims.map(sim => sim.ready));
    for (let tick = 1; tick <= 50; tick++) {
      const states = await Promise.all(sims.map(sim => advance(sim, 1)));
      for (const state of states) {
        assert.equal(state.tick, tick);
        assert.equal(state.generated, state.delivered + state.backlog);
        assert.equal(state.backlog, state.ports.reduce((sum, port) => sum + port.backlog, 0));
        assert.equal(state.generated, state.demand.reduce((sum, od) => sum + od.generated, 0));
        for (const port of state.ports) {
          assert.ok(port.handled <= port.capacity, `${port.id} exceeded port capacity`);
          if (port.closed) assert.equal(port.handled, 0);
        }
        for (const route of state.routes) {
          assert.ok(route.moved <= route.capacity, `${route.from}-${route.to} exceeded route capacity`);
          if (state.ports.find(port => port.id === "H").closed &&
              (route.from === "H" || route.to === "H")) assert.equal(route.moved, 0);
        }
      }
      assert.deepEqual(states[0].demand, states[1].demand);
      assert.deepEqual(states[0].demand, states[2].demand);
    }
  } finally {
    await Promise.all(sims.map(sim => sim.close()));
  }
});

test("hub closure propagates upstream and alternate routing reduces disruption", async () => {
  const sims = [create({ noDisruption: true }), create(), create({ redundancy: true })];
  try {
    await Promise.all(sims.map(sim => sim.ready));
    const [normal, disrupted, resilient] = await Promise.all(sims.map(sim => advance(sim, 20)));
    assert.deepEqual(normal.demand, disrupted.demand);
    assert.deepEqual(disrupted.demand, resilient.demand);
    const sourceBacklog = state => state.ports.filter(port => port.id === "A" || port.id === "B")
      .reduce((sum, port) => sum + port.backlog, 0);
    assert.ok(sourceBacklog(disrupted) > sourceBacklog(normal));
    assert.ok(resilient.delivered > disrupted.delivered);
    assert.ok(resilient.backlog < disrupted.backlog);
    assert.ok(resilient.rerouteShare > 0);
    assert.equal(disrupted.rerouteShare, 0);
    const recovered = await advance(sims[1], 30);
    assert.ok(recovered.backlog < disrupted.backlog);
    assert.ok(recovered.delivered > disrupted.delivered);
    assert.ok(recovered.meanDeliveryTime > 3);
  } finally {
    await Promise.all(sims.map(sim => sim.close()));
  }
});
