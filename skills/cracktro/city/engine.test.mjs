import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { build, OUT } from "./build.mjs";

const C = createRequire(import.meta.url)("../engine/city.js");

const state = (extra = {}) => ({
  name: "octo-org/engine",
  issues: [{ id: "i1" }, { id: "i2" }, { id: "i3" }],
  pulls: [{ id: "p1", state: "open", size: 200 }],
  runs: [{ id: "r1", status: "running" }],
  people: [{ id: "m", avatar: "mona", visits: ["p1"] }, { id: "d", avatar: "ducky", visits: ["i1", "r1"] }],
  ...extra,
});
const run = (world, seconds) => { for (let i = 0; i < Math.round(seconds * 30); i++) world.step(); return world; };

test("engine/city.js is the fresh bundle of engine/city/", () => {
  assert.equal(readFileSync(OUT, "utf8"), build(), "run node city/build.mjs");
});

test("map grids zone districts, reserve terrain and report bad tiles", () => {
  const map = C.defineMap({ grid: `
    ~~~~
    *Hii
    ..pp
  `, districts: { issue: "Bugs" } });
  const plan = C.layout(state(), null, map);
  for (const id of ["i1", "i2", "i3"]) assert.equal(plan.blocks.get(`${plan.lots.get(id).bx},${plan.lots.get(id).bz}`).kind, "issue");
  for (const [key] of map.terrain) assert.equal(plan.blocks.has(key), false, `terrain block ${key} stays unbuilt`);
  assert.equal(plan.terrain.get("0,-1"), "water");
  assert.equal(plan.terrain.get("-1,0"), "park");
  assert.ok(plan.bounds.minBz <= -1 && plan.bounds.maxBx >= 2);
  assert.equal(plan.map.districts.issue, "Bugs");
  // A relayout keeps the map and the lots.
  const next = C.layout({ ...state(), issues: [...state().issues, { id: "i4" }] }, plan);
  assert.equal(next.map, plan.map);
  assert.deepEqual(next.lots.get("i1"), plan.lots.get("i1"));
  assert.throws(() => C.defineMap({ grid: "..\n.." }), /exactly one town hall cell \(H\)/);
  assert.throws(() => C.defineMap({ grid: "HH" }), /exactly one town hall cell/);
  assert.throws(() => C.defineMap({ grid: "H?" }), /row 1 column 2 has unknown tile "\?"/);
  assert.throws(() => C.defineMap({ legend: { x: "lava" } }), /map.legend "x" is "lava"/);
});

test("worlds step deterministically from a seed", () => {
  const a = run(C.createWorld(state(), { seed: 7 }), 6), b = run(C.createWorld(state(), { seed: 7 }), 6);
  assert.deepEqual(a.snapshot(), b.snapshot());
  assert.equal(a.frame, 180);
  assert.ok(a.npcs.every(n => Number.isFinite(n.x) && Number.isFinite(n.z)));
  assert.notDeepEqual(run(C.createWorld(state(), { seed: 8 }), 6).snapshot().npcs, a.snapshot().npcs);
  // advance() runs fixed steps, caps a long frame and reports the interpolation alpha.
  const w = C.createWorld(state(), { step: 0.1 });
  assert.ok(Math.abs(w.advance(0.25) - 0.5) < 1e-9);
  assert.equal(w.frame, 2);
  w.advance(60);
  assert.ok(w.frame <= 10, `a slow frame runs at most 8 steps, ran ${w.frame}`);
});

test("generator and hook scripts walk, talk, wait for events and react to data changes", () => {
  const log = [];
  const game = C.defineGame({
    seed: 1,
    scripts: {
      *courier(npc, api) {
        api.place("branch");
        const arrived = yield api.walkTo("p1");
        api.say(`arrived ${arrived}`);
        const event = yield api.waitFor("bell", e => e.loud);
        npc.memory.rang = event.loud;
        api.emit("done", { lot: npc.lot });
      },
      watcher: {
        init(npc, api) { api.place("i1"); },
        on: { "entity:changed": (npc, e) => log.push(`${e.id}:${e.changed.join()}:${e.previous.state}`) },
      },
    },
  });
  const world = C.createWorld(state({ people: [{ id: "m", avatar: "mona", script: "courier" }, { id: "d", avatar: "ducky", script: "watcher" }] }), game);
  const events = [];
  world.on("*", e => events.push(e.type === "npc:said" ? `said ${e.text}` : e.type));
  const m = world.npc("m");
  assert.equal(m.walking, true);
  run(world, 20);
  assert.equal(m.lot, "p1");
  assert.equal(m.walking, false);
  assert.equal(m.speech, null, "speech expires");
  assert.ok(events.indexOf("npc:arrived") < events.indexOf("said arrived true"));
  world.emit("bell", { loud: false });
  run(world, 0.2);
  assert.equal(m.memory.rang, undefined);
  world.emit("bell", { loud: true });
  run(world, 0.2);
  assert.equal(m.memory.rang, true);
  assert.ok(events.includes("done"));
  world.update(state({ pulls: [{ id: "p1", state: "merged", size: 200 }], people: [{ id: "m", avatar: "mona", script: "courier" }, { id: "d", avatar: "ducky", script: "watcher" }] }));
  run(world, 0.1);
  assert.deepEqual(log, ["p1:state:open"]);
  assert.equal(world.npc("d").script, "watcher");
});

test("a failing script stops only its NPC and is reported", () => {
  const world = C.createWorld(state({ people: [{ id: "m", avatar: "mona", script: "boom" }, { id: "d", avatar: "ducky" }] }), {
    scripts: { *boom(npc, api) { yield api.wait(0.1); throw new Error("kaboom"); } },
  });
  const errors = [];
  world.on("npc:error", e => errors.push(e));
  run(world, 3);
  assert.match(world.npc("m").error, /kaboom/);
  assert.deepEqual(errors.map(e => [e.id, e.script]), [["m", "boom"]]);
  assert.equal(world.errors.length, 1);
  assert.equal(world.npc("d").error, null);
  assert.ok(world.npcs.length === 2);
});

test("games and people validate script names", () => {
  assert.throws(() => C.defineGame({ defaultScript: "nope" }), /game.defaultScript "nope" is not defined/);
  assert.throws(() => C.defineGame({ scripts: { "bad name": function* () {} } }), /must be an identifier/);
  assert.throws(() => C.createWorld(state({ people: [{ id: "m", avatar: "mona", script: "nope" }] })), /person m script "nope" is not defined/);
  const world = C.createWorld(state());
  assert.throws(() => world.update(state({ people: [{ id: "m", avatar: "mona", script: "nope" }] })), /person m script "nope" is not defined/);
  assert.throws(() => C.defineGame({ cast: { m: "nope" } }), /game.cast.m script "nope" is not defined/);
  const cast = C.createWorld(state(), { defaultScript: "idle", cast: { m: "wander" } });
  assert.deepEqual(cast.npcs.map(n => [n.id, n.script]), [["m", "wander"], ["d", "idle"]]);
  assert.deepEqual(C.scripts, ["patrol", "wander", "idle"]);
});
