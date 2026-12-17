import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";
import physics from "./physics2d.js";

const { createWorld, step } = physics;
const worker = nodeWorker(new URL("./physics2d.js", import.meta.url));

test("free motion integrates acceleration in seconds without mutating the scene", () => {
  const config = { gravityY: 10, bodies: [{ x: 1, vx: 2, ax: 6, vy: -1, ay: 2 }] };
  const world = createWorld(config);
  for (let i = 0; i < 60; i++) step(world);
  const [b] = world.bodies;
  assert.ok(Math.abs(b.x - 6) < 1e-10 && Math.abs(b.y - 5) < 1e-10);
  assert.ok(Math.abs(b.vx - 8) < 1e-10 && Math.abs(b.vy - 11) < 1e-10);
  assert.equal(config.bodies[0].x, 1);
});

test("walls account for radius and restitution, reflecting only outward velocity", () => {
  const world = createWorld({ width: 10, height: 12, restitution: 0.5, bodies: [
    { x: 8, y: 2, vx: 90, vy: -60, radius: 1 },
    { x: 0, y: 11, vx: 12, vy: 30, radius: 1 },
  ] });
  step(world);
  const [a, b] = world.bodies;
  assert.deepEqual([a.x, a.y, a.vx, a.vy], [9, 1, -45, 30]);
  assert.deepEqual([b.x, b.y, b.vx, b.vy], [1, 11, 12, -15]);
});

test("equal circles exchange normal velocity, retain tangent velocity and separate without a second bounce", () => {
  const world = createWorld({ bodies: [
    { x: -1, vx: 30, vy: 6, radius: 1 }, { x: 1, vx: -30, vy: 6, radius: 1 },
  ] });
  const [a, b] = world.bodies;
  step(world);
  assert.deepEqual([a.x, b.x, a.vx, b.vx, a.vy, b.vy], [-1, 1, -30, 30, 6, 6]);
  a.x = b.x = 0;
  step(world);
  assert.deepEqual([a.x, b.x, a.vx, b.vx], [-1, 1, -30, 30]);
});

test("a prescribed circle pushes a free one without deflecting, even at coincident centers", () => {
  const world = createWorld({ gravityX: 60, bodies: [
    { vy: 60, radius: 1, kinematic: true }, { y: 1, radius: 1, ax: -60 },
  ] });
  step(world);
  const [a, b] = world.bodies;
  assert.deepEqual([a.x, a.y, a.vx, a.vy], [0, 1, 0, 60]);
  assert.deepEqual([b.x, b.y, b.vx, b.vy], [0, 3, 0, 120]);
});

test("a joint keeps a pendulum on its arc and removes only radial motion", () => {
  const world = createWorld({
    gravityY: 10, bodies: [{ kinematic: true }, { x: 3, y: 4, vx: -4, vy: 3 }], joints: [{ a: 0, b: 1 }],
  });
  const [pivot, bob] = world.bodies;
  for (let tick = 0; tick < 240; tick++) {
    step(world);
    assert.ok(Math.abs(Math.hypot(bob.x, bob.y) - 5) < 1e-10);
    assert.ok(Math.abs(bob.x * bob.vx + bob.y * bob.vy) < 1e-10);
    if (!tick) assert.ok(bob.vx < -3);
  }
  assert.deepEqual([pivot.x, pivot.y, pivot.vx, pivot.vy], [0, 0, 0, 0]);
});

test("free endpoints split a rod correction and preserve total momentum", () => {
  const world = createWorld({ bodies: [{ vx: 60 }, { x: 9 }], joints: [{ a: 0, b: 1, length: 4 }] });
  step(world);
  assert.deepEqual(world.bodies.map(b => [b.x, b.vx]), [[3, 30], [7, 30]]);
});

test("a 2:1 pulley couples perpendicular legs, accounting for the ratio in both impulses", () => {
  const pulley = { a: 0, b: 1, anchorA: { x: 1, y: 2 }, anchorB: { x: 20, y: 5 }, ratio: 2 };
  const world = createWorld({ bodies: [{ x: 11, y: 2, vx: 60 }, { x: 20, y: 15 }], pulleys: [pulley] });
  pulley.anchorA.x = 99;
  step(world);
  const [a, b] = world.bodies;
  assert.deepEqual([a.vx, a.vy, b.vx, b.vy], [48, 0, 0, -24]);
  assert.ok(Math.abs(a.x - 1 + 2 * (b.y - 5) - 30) < 1e-10);
});

test("a prescribed end cannot pull a load through its guide", () => {
  const world = createWorld({
    bodies: [{ y: 5, vy: 60, kinematic: true }, { x: 20, y: 2 }],
    pulleys: [{ a: 0, b: 1, anchorA: { x: 0, y: 0 }, anchorB: { x: 20, y: 0 } }],
  });
  for (let i = 0; i < 3; i++) step(world);
  const [a, b] = world.bodies;
  assert.deepEqual([a.y, a.vy, b.x, b.y, b.vy], [8, 60, 20, 0, 0]);
});

test("invalid joint endpoints, lengths, pulley guides and ratios are rejected", async t => {
  const bodies = [{ y: 10 }, { y: 20 }];
  const pulley = { a: 0, b: 1, anchorA: { x: 0, y: 0 }, anchorB: { x: 10, y: 0 } };
  for (const joint of [{ a: 0, b: 0 }, { a: 0, b: 2 }, { a: 0, b: 1, length: 0 }])
    assert.throws(() => createWorld({ bodies, joints: [joint] }), /joints\[0\]/);
  assert.throws(() => createWorld({ bodies: [{ kinematic: true }, { kinematic: true }], pulleys: [pulley] }), /free/);
  assert.throws(() => createWorld({ bodies, pulleys: [{ ...pulley, anchorA: { x: Infinity, y: 0 } }] }), /anchor/);
  assert.throws(() => createWorld({ bodies, pulleys: [{ ...pulley, ratio: 0 }] }), /ratio/);
  const sim = CracktroSim.create({ worker, config: { bodies, pulleys: [{ ...pulley, anchorB: { y: 0 } }] } });
  t.after(() => sim.close());
  await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT", message: /anchor/ });
});

test("the worker matches direct steps and replays linked motion after a backward seek", { timeout: 5000 }, async t => {
  const config = {
    gravityY: 8, height: 60, restitution: 0.75,
    bodies: [{ y: 2, radius: 1 }, { y: 12 }, { x: 20, y: 30 }],
    joints: [{ a: 0, b: 1 }],
    pulleys: [{ a: 1, b: 2, anchorA: { x: 0, y: 0 }, anchorB: { x: 20, y: 0 }, ratio: 2 }],
  };
  const sim = CracktroSim.create({ worker, config });
  t.after(() => sim.close());
  await sim.ready;
  const atStep = target => new Promise(resolve => {
    const unsubscribe = sim.subscribe(snapshot => {
      if (snapshot.position.step !== target) return;
      unsubscribe();
      resolve(snapshot);
    });
  });
  const world = createWorld(config);
  await sim.step(30);
  for (let i = 0; i < 30; i++) step(world);
  await assert.rejects(sim.commands.SetVelocity({ index: 3, vx: 3 }), { codeName: "INVALID_ARGUMENT" });
  await sim.commands.SetVelocity({ index: 0, vx: 3, vy: 5 });
  Object.assign(world.bodies[0], { vx: 3, vy: 5 });
  for (let i = 0; i < 30; i++) step(world);
  const [first] = await Promise.all([atStep(60), sim.step(30)]);
  assert.ok(Math.abs(first.position.time - 1) < 1e-10);
  assert.deepEqual(first.state.bodies, world.bodies);
  const [a, b, c] = first.state.bodies;
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 10) < 1e-6);
  assert.ok(Math.abs(Math.hypot(b.x, b.y) + 2 * Math.hypot(c.x - 20, c.y) - 72) < 1e-10);
  const [, result] = await Promise.all([atStep(10), sim.seek({ step: 10 })]);
  assert.ok(result.exact && result.reproducible);
  const [replayed] = await Promise.all([atStep(60), sim.step(50)]);
  assert.deepEqual(replayed.state, first.state);
});

test("invalid scene values fail before stepping, including through the worker contract", async t => {
  assert.throws(() => createWorld({ bodies: [{ vx: Infinity }] }), /finite/);
  assert.throws(() => createWorld({ bodies: [{ radius: 3 }], width: 5 }), /radius/);
  const sim = CracktroSim.create({ worker, config: { bodies: [], restitution: 1.2 } });
  t.after(() => sim.close());
  await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT", message: /restitution/ });
});
