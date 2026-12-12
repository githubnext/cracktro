import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { ENGINE, optionalModules } from "../scaffold.mjs";

const C = createRequire(import.meta.url)("../engine/city.js");

const state = (extra = {}) => ({
  name: "octo-org/hello-city",
  branch: { name: "main", status: "running" },
  issues: [{ id: "i1", title: "Flaky test" }, { id: "i2", state: "closed" }, { id: "i3", assignee: "copilot" }],
  pulls: [{ id: "p1", state: "open", size: 420, checks: "failure", closes: "i1" }, { id: "p2", state: "draft", size: 12 }, { id: "p3", state: "merged", size: 80 }],
  runs: [{ id: "r1", name: "CI", status: "running", for: "p1" }, { id: "r2", status: "failure", for: "branch" }, { id: "r3", status: "queued" }],
  agents: [{ id: "a1", name: "Issue triage", engine: "copilot", status: "running", for: "i3" }, { id: "a2", engine: "claude" }],
  people: [{ id: "m", avatar: "mona", visits: ["p1", "branch"] }, { id: "d", avatar: "ducky", visits: ["i1"] }],
  flows: [{ from: "i3", to: "a1" }, { from: "a1", to: "p1", active: false }],
  events: [{ time: "09:12", text: "CI failed on p1" }],
  ...extra,
});

test("normalize validates the state and keeps the town hall reserved", () => {
  const input = state(), before = JSON.stringify(input), m = C.normalize(input);
  assert.equal(JSON.stringify(input), before);
  assert.equal(m.branch.id, C.HALL);
  assert.equal(m.branch.kind, "hall");
  assert.equal(m.entities.length, 12);
  assert.equal(m.people.length, 2);
  assert.equal(m.people[0].label, "Maintainer");
  assert.equal(m.people[1].label, "Contributor");
  assert.equal(m.byId.get("r1").state, "running");
  assert.equal(m.flows[1].active, false);
  assert.equal(m.byId.get("i1").label, "Flaky test");
  assert.equal(m.byId.get("i2").label, "i2");
  const bad = [
    [{ issues: [{ id: "branch" }] }, /"branch" is reserved/],
    [{ issues: [{ id: "x" }], pulls: [{ id: "x" }] }, /duplicate id x/],
    [{ pulls: [{ id: "p", state: "approved" }] }, /pull p state is "approved"/],
    [{ agents: [{ id: "a", engine: "gpt" }] }, /agent a engine/],
    [{ flows: [{ from: "branch", to: "nope" }] }, /to references unknown id nope/],
    [{ flows: [{ from: "branch", to: "branch" }] }, /loops on branch/],
    [{ runs: [{ id: "r", for: "r" }] }, /run r for references unknown pull or hall r/],
    [{ people: [{ id: "x", avatar: "octocat" }] }, /person x avatar/],
    [{ issues: [{ id: "i", url: "javascript:alert(1)" }] }, /http\(s\) URL/],
    [{ pulls: [{ id: "p", size: -1 }] }, /size must be a non-negative/],
  ];
  for (const [input, error] of bad) assert.throws(() => C.normalize(input), error);
  assert.throws(() => C.normalize([]), /^Error: CracktroCity: state must be an object$/);
});

test("summarize counts what the HUD shows", () => {
  assert.deepEqual(C.summarize(C.normalize(state())), {
    openIssues: 2, closedIssues: 1, openPulls: 1, drafts: 1, merged: 1, running: 1, failing: 1, queued: 1, activeAgents: 1, agents: 2, people: 2,
  });
});

const plan = n => C.layout(C.normalize({
  issues: Array.from({ length: n }, (_, i) => ({ id: `i${i}` })),
  pulls: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, size: i * 10 })),
  runs: Array.from({ length: n }, (_, i) => ({ id: `r${i}` })),
  agents: Array.from({ length: n }, (_, i) => ({ id: `a${i}`, engine: C.engines[i % C.engines.length] })),
}));

test("layout is deterministic, never overlaps and grows each district toward its own quadrant", () => {
  const a = plan(30), b = plan(30);
  assert.deepEqual([...a.lots], [...b.lots]);
  const cells = new Set();
  for (const lot of a.lots.values()) {
    if (lot.kind === "hall") { assert.deepEqual([lot.x, lot.z], [0, 0]); continue; }
    const key = `${lot.x},${lot.z}`;
    assert.ok(!cells.has(key), `overlap at ${key}`);
    cells.add(key);
    assert.ok(!(lot.bx === 0 && lot.bz === 0), `${lot.id} built on the town hall block`);
    assert.equal(a.blocks.get(`${lot.bx},${lot.bz}`).kind, lot.kind);
  }
  const mean = kind => {
    const lots = [...a.lots.values()].filter(lot => lot.kind === kind);
    return [lots.reduce((n, l) => n + l.x, 0) / lots.length, lots.reduce((n, l) => n + l.z, 0) / lots.length];
  };
  const quadrants = { issue: [-1, -1], pull: [1, -1], run: [1, 1], agent: [-1, 1] };
  for (const [kind, [sx, sz]] of Object.entries(quadrants)) {
    const [x, z] = mean(kind);
    assert.ok(Math.sign(x) === sx && Math.sign(z) === sz, `${kind} centroid ${x},${z}`);
  }
  const { minBx, maxBx, minBz, maxBz } = a.bounds;
  for (const block of a.blocks.values()) assert.ok(block.bx > minBx && block.bx < maxBx && block.bz > minBz && block.bz < maxBz);
});

test("layout keeps surviving buildings in place and refills their district first", () => {
  const before = C.layout(C.normalize(state()));
  const next = state();
  next.issues = next.issues.filter(issue => issue.id !== "i2").concat([{ id: "i9" }]);
  const after = C.layout(C.normalize(next), before);
  for (const [id, lot] of before.lots) if (id !== "i2") assert.deepEqual(after.lots.get(id), lot, id);
  assert.equal(after.lots.has("i2"), false);
  const i9 = after.lots.get("i9");
  assert.equal(`${i9.bx},${i9.bz}`, `${before.lots.get("i1").bx},${before.lots.get("i1").bz}`);
});

test("routes run along the roads between lot centres", () => {
  const p = plan(9), onRoad = v => Math.abs((((v + 1.5) % 3) + 3) % 3) < 1e-9;
  const ids = [...p.lots.keys()];
  for (const from of ids.slice(0, 12)) for (const to of ids.slice(-12)) {
    if (from === to) continue;
    const path = C.route(p, from, to), a = p.lots.get(from), b = p.lots.get(to);
    assert.deepEqual(path[0], { x: a.x, z: a.z });
    assert.deepEqual(path[path.length - 1], { x: b.x, z: b.z });
    for (let i = 1; i < path.length; i++) {
      const s = path[i - 1], t = path[i];
      assert.ok(s.x === t.x || s.z === t.z, `diagonal step ${from}→${to}`);
      if (i > 1 && i < path.length - 1) assert.ok(s.x === t.x ? onRoad(s.x) : onRoad(s.z), `off-road segment ${from}→${to} ${JSON.stringify([s, t])}`);
    }
  }
  assert.throws(() => C.route(p, "branch", "nope"), /unknown lot nope/);
});

test("scaffold ships city.js only to decks that use CracktroCity", () => {
  assert.ok(ENGINE.includes("city.js"));
  assert.deepEqual(optionalModules('<script defer src="./city.js"></script>'), ["city"]);
  assert.deepEqual(optionalModules("velocity.js"), []);
});
