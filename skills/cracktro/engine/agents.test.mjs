import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

function options(config, seed = 42) {
  const spec = CracktroSim.agents(config);
  return { ...spec, worker: nodeWorker(new URL(spec.model, import.meta.url)), seed };
}

async function open(t, sims) {
  const { sims: group } = CracktroSim.attach({ id: "agents" }, { sims, sync: true, autostart: false });
  t.after(() => group.close());
  await group.open();
  return group;
}

test("synchronized populations replay stochastic movement, local decisions and resource contention", async t => {
  const config = {
    grid: { width: 4, height: 4 }, sampleSize: 24,
    resources: [{ name: "CI", capacity: 3, refill: 2 }],
    types: [{
      name: "team", count: 24, state: "coding", attributes: [{ name: "checks", value: 0 }],
      rules: [
        { from: "coding", to: "ready", chance: 0.6, move: true },
        { from: "ready", to: "coding", resource: "CI", attribute: "checks", add: 1 },
      ],
    }],
  };
  const { clock, sims: { a, b, c } } = await open(t, { a: options(config), b: options(config), c: options(config, 43) });
  await clock.step(12);
  assert.deepEqual(clock.position, { step: 12, time: 12 });
  const after = a.latest().state;
  assert.deepEqual(after, b.latest().state);
  assert.notDeepEqual(after, c.latest().state);
  assert.ok(after.resources[0].consumed > 0);
  assert.equal(after.resources[0].consumed, after.types[0].attributes[0].total);
  assert.equal(after.resources[0].consumed, after.sample.reduce((n, x) => n + x.attributes[0].value, 0));
  for (const bin of after.types[0].states)
    assert.equal(bin.count, after.sample.filter(x => x.state === bin.name).length);
  await clock.seek(2);
  assert.ok(a.latest().state.resources[0].consumed < after.resources[0].consumed);
  await clock.step(10);
  assert.deepEqual(a.latest().state, after);
});

test("peer rules see old state, exclude self and only contact agents sharing a cell", async t => {
  const listener = { name: "listener", state: "idle", count: 1, rules: [
    { neighborType: "speaker", neighborState: "calling", to: "heard" },
    { neighborType: "listener", to: "self" },
  ] };
  const speaker = { name: "speaker", state: "calling", count: 1, rules: [{ to: "done" }] };
  const { clock, sims } = await open(t, {
    mixed: options({ types: [speaker, listener], sampleSize: 2 }),
    local: options({ grid: { width: 2, height: 2 }, sampleSize: 3, types: [
      { ...speaker, x: 0, y: 0, rules: [{ move: true }] },
      { ...listener, x: 0, y: 0 },
      { ...listener, name: "remote", x: 1, y: 1 },
    ] }),
  });
  await clock.step();
  assert.deepEqual(sims.mixed.latest().state.sample.map(a => a.state), ["done", "heard"]);
  const [mover, near, far] = sims.local.latest().state.sample;
  assert.equal(near.state, "heard");
  assert.equal(far.state, "idle");
  assert.equal(mover.x + mover.y, 1);
});

test("shared stock refills before claims; an unaffordable rule falls through without spending", async t => {
  const { clock, sims: { pool } } = await open(t, { pool: options({
    resources: [{ name: "slots", capacity: 5, initial: 1, refill: 3 }],
    types: [{
      name: "worker", state: "new", count: 100000, attributes: [{ name: "energy", value: 1 }],
      rules: [
        { attribute: "energy", min: 1, add: -1, resource: "slots", cost: 2, to: "done" },
        { from: "new", to: "waiting" },
      ],
    }],
  }) });
  await clock.step(3);
  const { resources, types: [type], sample } = pool.latest().state;
  assert.deepEqual(resources, [{ name: "slots", consumed: 10, available: 0 }]);
  assert.deepEqual(type.states.map(b => b.count), [0, 5, 99995]);
  assert.equal(type.attributes[0].total, 99995);
  assert.deepEqual(sample, []);
});

test("bad limits, references, positions and unsupported rule syntax fail initialization", async () => {
  const agent = { name: "worker", count: 1, state: "ready" };
  for (const config of [
    {}, { types: [agent, agent] }, { types: [{ ...agent, count: 100001 }] },
    { types: [agent], sampleSize: 65 }, { types: [agent], grid: { width: 0, height: 1 } },
    { types: [{ ...agent, x: 0 }], grid: { width: 1, height: 1 } },
    { types: [agent], resources: [{ name: "slots", capacity: 1, initial: 2 }] },
    ...[{ chance: NaN }, { chance: 1.1 }, { from: "typo" }, { resource: "none" }, { cost: 1 },
      { add: 1 }, { neighborState: "unknown" }, { move: true }, { expression: "n + 1" }]
      .map(rule => ({ types: [{ ...agent, rules: [{ to: "done", ...rule }] }] })),
  ]) {
    const sim = CracktroSim.create(options(config));
    try { await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT" }); }
    finally { await sim.close(); }
  }
});
