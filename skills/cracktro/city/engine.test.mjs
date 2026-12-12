import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { build, OUT } from "./build.mjs";

const require = createRequire(import.meta.url);
const C = require("../engine/city.js");
// Engine-internal: compiles a game definition. Script runtime tests use it; the public API takes game ids and game files.
const W = require("../engine/city/world.js");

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
  const game = W.compileGame({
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
  const world = W.createWorld(state({ people: [{ id: "m", avatar: "mona", script: "courier" }, { id: "d", avatar: "ducky", script: "watcher" }] }), game);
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
  const world = W.createWorld(state({ people: [{ id: "m", avatar: "mona", script: "boom" }, { id: "d", avatar: "ducky" }] }), W.compileGame({
    scripts: { *boom(npc, api) { yield api.wait(0.1); throw new Error("kaboom"); } },
  }));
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
  assert.throws(() => W.compileGame({ scripts: { "bad name": function* () {} } }), /must be an identifier/);
  assert.throws(() => C.createWorld(state({ people: [{ id: "m", avatar: "mona", script: "nope" }] })), /person m script "nope" is not defined/);
  const world = C.createWorld(state());
  assert.throws(() => world.update(state({ people: [{ id: "m", avatar: "mona", script: "nope" }] })), /person m script "nope" is not defined/);
  assert.throws(() => C.defineGame({ cast: { m: "nope" } }), /game.cast.m script "nope" is not defined/);
  const cast = C.createWorld(state(), { defaultScript: "idle", cast: { m: "wander" } });
  assert.deepEqual(cast.npcs.map(n => [n.id, n.script]), [["m", "wander"], ["d", "idle"]]);
  assert.deepEqual(C.scripts, ["patrol", "wander", "idle", "reviewer", "greeter"]);
});

test("games are picked by id; game options never carry game code", () => {
  assert.deepEqual(C.games.slice(0, 3), ["town", "stroll", "greet"]);
  assert.equal(C.compileGame, undefined, "the engine-internal compiler is not public");
  const town = C.createWorld(state());
  assert.equal(town.game.id, "town");
  assert.deepEqual(town.npcs.map(n => n.script), ["patrol", "patrol"]);
  const stroll = C.createWorld(state(), "stroll");
  assert.deepEqual(stroll.npcs.map(n => n.script), ["wander", "wander"]);
  assert.equal(C.defineGame({ game: "greet", seed: 2, cast: { m: "idle" } }).defaultScript, "greeter");
  for (const [input, error] of [
    [{ scripts: { *mine() {} } }, /game.scripts is not supported: Cracktro never runs game code/],
    [{ systems: [() => {}] }, /game.systems is not supported/],
    ["https://example.com/game.js", /is not a defined game/],
    [{ game: "nope" }, /"nope" is not a defined game \(town, stroll, greet.*\); load its game file first/],
    [{ cast: { m: () => {} } }, /game.cast.m script/],
    [{ defaultScript: function* () {} }, /game.defaultScript/],
    [{ onTick() {} }, /game.onTick is not a game option/],
    [() => ({}), /must be a game id/],
    [new (class Game {})(), /must be a game id/],
  ]) assert.throws(() => C.defineGame(input), error);
  // A validated game is read-only: there is no way to add a script after defineGame().
  const game = C.defineGame("town");
  assert.throws(() => { game.scripts.set = () => {}; }, TypeError);
  assert.equal(game.scripts.has("toString"), false);
  assert.equal(Object.isFrozen(game.cast), true);
});

test("a game file registers a new game, and only a file can", () => {
  // The example game file, loaded like a deck would: a classic script that calls CracktroCity.registerGame.
  globalThis.CracktroCity = C;
  try { require("./examples/game.js"); } finally { delete globalThis.CracktroCity; }
  assert.ok(C.games.includes("standup"));
  const data = state({ pulls: [{ id: "p1", state: "open" }, { id: "p2", state: "open" }] });
  const world = C.createWorld(data, { game: "standup", cast: { d: "idle" } });
  assert.deepEqual(world.npcs.map(n => n.script), ["attendee", "idle"]);
  let said = null;
  for (let i = 0; i < 2000 && !said; i++) { world.advance(1 / 30); said = world.snapshot().npcs[0].speech; }
  assert.equal(said, "2 open pull requests");
  assert.equal(world.game.id, "standup");
  assert.throws(() => C.registerGame("standup", {}), /game "standup" is already defined/);
  assert.throws(() => C.registerGame("town", {}), /already defined/);
  assert.throws(() => C.registerGame("bad id", {}), /identifier/);
  assert.throws(() => C.registerGame("odd", { onTick() {} }), /onTick is not a game definition field/);
  assert.throws(() => C.registerGame("odd", { scripts: { *x() {} }, defaultScript: "nope" }), /defaultScript "nope"/);
  assert.equal(C.games.includes("odd"), false, "a refused game is not registered");
  // A page registers only from a file loaded with <script src>: not inline scripts, the console, blob: or data:.
  const page = src => { globalThis.document = { currentScript: src == null ? null : { src } }; };
  try {
    for (const src of [null, "", "blob:https://example.com/1", "data:text/javascript,1"]) {
      page(src);
      assert.throws(() => C.registerGame("sneaky", { scripts: { *x() {} } }), /must run at the top level of a game file/, String(src));
    }
    page("https://example.com/deck/games/relay.js");
    C.registerGame("relay", { defaultScript: "idle" });
  } finally { delete globalThis.document; }
  assert.equal(C.defineGame("relay").file, "https://example.com/deck/games/relay.js");
  assert.equal(C.defineGame("town").file, null);
});

const linked = () => ({
  name: "octo-org/engine",
  branch: { name: "release/1.x" },
  issues: [{ id: "i1", number: 12 }, { id: "i2", number: 7, repo: "octo-org/docs" }, { id: "i3" }],
  pulls: [{ id: "p1", number: 13, closes: "#12" }, { id: "p2" }],
  runs: [{ id: "r1", number: 4242, for: "https://github.com/octo-org/engine/pull/13" }],
  people: [{ id: "m", avatar: "mona", visits: ["octo-org/docs#7"] }],
  flows: [{ from: "#12", to: "#13" }],
});

test("GitHub references link entities back to GitHub and resolve to buildings", () => {
  const m = C.normalize(linked());
  const url = id => m.byId.get(id).url;
  assert.equal(m.url, "https://github.com/octo-org/engine");
  assert.equal(url("i1"), "https://github.com/octo-org/engine/issues/12");
  assert.equal(url("i2"), "https://github.com/octo-org/docs/issues/7");
  assert.equal(url("p1"), "https://github.com/octo-org/engine/pull/13");
  assert.equal(url("r1"), "https://github.com/octo-org/engine/actions/runs/4242");
  assert.equal(url("branch"), "https://github.com/octo-org/engine/tree/release/1.x");
  assert.equal(url("i3"), "");
  assert.deepEqual([m.byId.get("i1").ref, m.byId.get("i2").ref], ["#12", "octo-org/docs#7"]);
  // References in closes, for, visits and flows resolve to ids.
  assert.equal(m.byId.get("p1").closes, "i1");
  assert.equal(m.byId.get("r1").for, "p1");
  assert.deepEqual(m.people[0].visits, ["i2"]);
  assert.deepEqual([m.flows[0].from, m.flows[0].to], ["i1", "p1"]);
  for (const [ref, id] of [["#13", "p1"], ["octo-org/engine#12", "i1"], ["https://github.com/octo-org/docs/issues/7", "i2"],
    ["https://github.com/octo-org/engine/actions/runs/4242", "r1"], ["https://github.com/octo-org/engine", "branch"], ["p2", "p2"]]) assert.equal(C.resolveRef(m, ref)?.id, id, ref);
  assert.equal(C.resolveRef(m, "#99"), null);
  assert.equal(C.normalize({ ...linked(), host: "https://ghe.example.com/" }).byId.get("i1").url, "https://ghe.example.com/octo-org/engine/issues/12");
  assert.equal(C.normalize({ ...linked(), issues: [{ id: "i1", number: 12, url: "https://example.com/x" }], pulls: [], runs: [], flows: [], people: [] }).byId.get("i1").url, "https://example.com/x");
  assert.throws(() => C.normalize({ ...linked(), pulls: [{ id: "p1", number: 13, closes: "#99" }] }), /pull p1 closes references unknown issue #99/);
  assert.throws(() => C.normalize({ issues: [{ id: "a", number: 1 }, { id: "b", number: 1 }] }), /issue b and issue a are both #1/);
  assert.throws(() => C.normalize({ issues: [{ id: "a", number: 0 }] }), /number must be a positive integer/);
  assert.throws(() => C.normalize({ issues: [{ id: "a", repo: "nope" }] }), /repo must look like owner\/name/);
});

test("map pins reserve blocks for the GitHub items they name", () => {
  const map = C.defineMap({ grid: "1H2\n.3.", pins: { 1: "#13", 2: ["octo-org/docs#7", "#12", "#13"], 3: "#404" } });
  const plan = C.layout(linked(), null, map);
  const at = id => { const l = plan.lots.get(id); return `${l.bx},${l.bz}`; };
  assert.equal(at("p1"), "-1,0");
  assert.deepEqual([at("i2"), at("i1")], ["1,0", "1,0"]);
  assert.equal(plan.blocks.get("1,0").slots.filter(Boolean).length, 2, "a pin of another kind or an already pinned item is skipped");
  assert.notEqual(at("i3"), "1,0", "unpinned buildings never move into a pinned block");
  assert.notEqual(at("p2"), "-1,0");
  for (const l of plan.lots.values()) assert.notEqual(`${l.bx},${l.bz}`, "0,1", "an unresolved pin keeps its block empty");
  // Pins beat the previous layout.
  const moved = C.layout(linked(), C.layout(linked()), map);
  assert.equal(`${moved.lots.get("p1").bx},${moved.lots.get("p1").bz}`, "-1,0");
  assert.throws(() => C.defineMap({ grid: "H", pins: { i: "#1" } }), /map.pins "i" is already the issue tile/);
  assert.throws(() => C.defineMap({ grid: "H", pins: { 1: ["#1", "#2", "#3", "#4", "#5"] } }), /must name 1 to 4 references/);
});

test("scripts address buildings by GitHub reference", () => {
  const world = W.createWorld(linked(), W.compileGame({ scripts: { *go(npc, api) { api.place("#12"); npc.memory.got = api.get("#13").id; yield api.walkTo("octo-org/docs#7"); api.say("there"); } }, defaultScript: "go" }));
  assert.equal(world.npc("m").memory.got, "p1");
  run(world, 30);
  assert.equal(world.npc("m").lot, "i2");
  assert.equal(world.resolve("#13").id, "p1");
});
