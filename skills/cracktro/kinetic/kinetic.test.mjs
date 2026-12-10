// Pure parts of engine/kinetic.js: timelines, ranges, line identity, layout, anchors, routing, beat resolution, presets.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const K = createRequire(import.meta.url)("../engine/kinetic.js");

test("timelines compile seq, par and stagger to absolute starts", () => {
  const a = K.wait(100), b = K.wait(200), c = K.wait(50);
  assert.deepEqual(K.compile(K.seq(a, b, c)).leaves.map(l => l.at), [0, 100, 300]);
  assert.equal(K.compile(K.seq(a, b, c)).dur, 350);
  assert.equal(K.compile(K.par(a, b, c)).dur, 200);
  const st = K.compile(K.stagger(40, a, b, c));
  assert.deepEqual(st.leaves.map(l => l.at), [0, 40, 80]);
  assert.equal(st.dur, 240);
  const nested = K.compile(K.seq(K.par(a, b), K.stagger(10, [c, c]), null, false));
  assert.deepEqual(nested.leaves.map(l => l.at), [0, 0, 200, 210]);
  assert.equal(nested.dur, 260);
  assert.equal(K.compile(K.seq()).dur, 0);
});

test("easing names resolve and unknown ones fail with the choices", () => {
  assert.equal(K.ease("enter"), K.EASE.enter);
  assert.equal(K.ease("steps(4, end)"), "steps(4, end)");
  assert.throws(() => K.ease("bouncy"), /unknown easing "bouncy".*standard/);
  assert.equal(K.timing({ move: 1000 }, 0.5).move, 500);
});

test("play() starts each leaf once with its delay and skips everything under reduced motion", () => {
  const calls = [];
  const fake = () => ({ currentTime: 0, playState: "running", finished: Promise.resolve(), effect: null, cancel() { this.playState = "idle"; }, pause() { this.playState = "paused"; }, play() {} });
  const leaf = d => K.tween(t => (calls.push(t), fake()), d, "linear");
  const p = K.play(K.seq(leaf(100), leaf(50)));
  assert.deepEqual(calls.map(c => [c.delay, c.duration, c.easing]), [[0, 100, "linear"], [100, 50, "linear"]]);
  assert.equal(p.dur, 150);
  assert.equal(p.remaining(), 150);
  p.pause();
  assert.equal(p.remaining(), 0);
  p.cancel();
  assert.equal(p.anims.length, 0);
  calls.length = 0;
  assert.equal(K.play(K.seq(leaf(100)), { reduced: true }).dur, 0);
  assert.equal(calls.length, 0);
});

test("parseRange reads lines, ranges and lists", () => {
  assert.equal(K.parseRange("all"), null);
  assert.equal(K.parseRange(undefined), null);
  assert.deepEqual(K.parseRange("none"), []);
  assert.deepEqual(K.parseRange("1-3,7"), [1, 2, 3, 7]);
  assert.deepEqual(K.parseRange(4), [4]);
  assert.deepEqual(K.parseRange([5, "1-2"]), [1, 2, 5]);
  assert.deepEqual(K.parseRange("2-9", 4), [2, 3, 4]);
  assert.throws(() => K.parseRange("a-b"), /use "3", "2-5"/);
  assert.throws(() => K.parseRange("5-2"), /bad line range/);
});

test("diffLines and rekey keep identities across insertions, deletions and edits", () => {
  const a = ["a", "b", "c", "d"], b = ["a", "x", "b", "d", "e"];
  const ops = K.diffLines(a, b);
  assert.deepEqual(ops.filter(o => o.op === "keep").map(o => [o.a, o.b]), [[0, 0], [1, 2], [3, 3]]);
  assert.deepEqual(ops.filter(o => o.op === "add").map(o => o.b), [1, 4]);
  assert.deepEqual(ops.filter(o => o.op === "del").map(o => o.a), [2]);
  let n = 0;
  const keys = K.rekey(["k1", "k2", "k3", "k4"], a, b, () => `n${++n}`);
  assert.deepEqual(keys, ["k1", "n1", "k2", "k4", "n2"]);
  // Identical text keeps every key; ANSI escapes do not change identity.
  assert.deepEqual(K.rekey(["p", "q"], ["x", "y"], ["x", "y"], () => "new"), ["p", "q"]);
  assert.equal(K.strip("\x1b[31mon:\x1b[0m push"), "on: push");
});

test("solveLayout covers single, split, stacked, weighted and portrait layouts", () => {
  assert.deepEqual(K.solveLayout("code", 1000, 500), { code: { x: 0, y: 0, w: 1000, h: 500 } });
  const two = K.solveLayout(["a", "b"], 1028, 500, { gap: 28 });
  assert.deepEqual(two, { a: { x: 0, y: 0, w: 500, h: 500 }, b: { x: 528, y: 0, w: 500, h: 500 } });
  const asym = K.solveLayout({ cols: ["a", ["b", "c"]], sizes: [3, 1] }, 1028, 528, { gap: 28 });
  assert.deepEqual(asym.a, { x: 0, y: 0, w: 750, h: 528 });
  assert.deepEqual(asym.b, { x: 778, y: 0, w: 250, h: 250 });
  assert.deepEqual(asym.c, { x: 778, y: 278, w: 250, h: 250 });
  const weighted = K.solveLayout({ cols: [{ stack: ["a", "b"], sizes: [1, 3] }] }, 800, 428, { gap: 28 });
  assert.equal(weighted.a.h, 100);
  assert.equal(weighted.b.h, 300);
  const tall = K.solveLayout(["a", "b"], 400, 1028);
  assert.equal(tall.a.w, 400);
  assert.equal(tall.b.y, 528);
  assert.throws(() => K.solveLayout({ cols: ["a"], sizes: [1, 2] }, 10, 10), /one positive weight per column/);
  assert.throws(() => K.normLayout([]), /bad layout/);
});

test("anchors, routes and note placement", () => {
  assert.deepEqual(K.parseAnchor("code"), { panel: "code" });
  assert.deepEqual(K.parseAnchor("code:4"), { panel: "code", lines: [4, 4] });
  assert.deepEqual(K.parseAnchor("code:2-5"), { panel: "code", lines: [2, 5] });
  assert.deepEqual(K.parseAnchor("code:/safe-outputs/"), { panel: "code", match: "safe-outputs" });
  assert.deepEqual(K.parseAnchor("flow:agent"), { panel: "flow", node: "agent" });
  assert.throws(() => K.parseAnchor("a b"), /bad anchor/);
  const right = K.route({ x: 0, y: 0, w: 100, h: 40 }, { x: 300, y: 100, w: 100, h: 40 });
  assert.deepEqual([right.start, right.end], [{ x: 100, y: 20 }, { x: 290, y: 120 }]);
  assert.match(right.d, /^M100 20C/);
  const left = K.route({ x: 300, y: 0, w: 100, h: 40 }, { x: 0, y: 0, w: 100, h: 40 });
  assert.equal(left.start.x, 300);
  assert.equal(left.end.x, 110);
  const down = K.route({ x: 0, y: 0, w: 100, h: 40 }, { x: 20, y: 200, w: 100, h: 40 });
  assert.deepEqual(down.start, { x: 50, y: 40 });
  assert.equal(down.end.y, 190);
  assert.deepEqual(K.placeNote({ x: 100, y: 100, w: 100, h: 40 }, { w: 200, h: 60 }, 1000, 600), { side: "right", x: 222, y: 90 });
  assert.equal(K.placeNote({ x: 800, y: 100, w: 180, h: 40 }, { w: 200, h: 60 }, 1000, 600).side, "left");
  const clamped = K.placeNote({ x: 0, y: 0, w: 1000, h: 10 }, { w: 300, h: 60 }, 1000, 600, "above");
  assert.equal(clamped.side, "below");
  assert.ok(clamped.x >= 0 && clamped.x + 300 <= 1000);
});

test("resolve makes sticky states with stable keys and clears transient keys", () => {
  const states = K.resolve({
    panels: { code: K.code({ title: "a.yml", src: "on: push\njobs:" }), log: K.trace([]) },
    beats: [
      { layout: "code", code: { show: "1", type: true }, say: "Trigger." },
      { code: { show: "all", focus: "2" } },
      { layout: ["code", "log"], code: { src: "on: push\npermissions: {}\njobs:" }, log: { items: [{ t: "0s", text: "start", kind: "ok" }] }, note: { at: "code:2", text: "new" } },
      { note: null, transfer: [{ from: "code:1", to: "log:1" }] },
    ],
  });
  assert.equal(states.length, 4);
  assert.equal(states[0].panels.code.type, true);
  assert.equal(states[1].panels.code.type, undefined, "typing applies only to its beat");
  assert.equal(states[1].layout, "code");
  assert.equal(states[2].panels.code.focus, "2", "sticky");
  const [k1, k2] = states[1].panels.code.keys;
  const keys = states[2].panels.code.keys;
  assert.deepEqual([keys[0], keys[2]], [k1, k2]);
  assert.ok(![k1, k2].includes(keys[1]));
  assert.equal(states[2].panels.log.items[0].kind, "ok");
  assert.equal(states[3].note, null);
  assert.equal(states[2].transfer.length, 0);
  assert.equal(states[3].transfer.length, 1);
  assert.deepEqual(states[3].links, []);
  assert.equal(states[0].say, "Trigger.");
  assert.equal(states[1].say, "", "narration is per beat");
  // Same input, same keys: deterministic.
  assert.deepEqual(K.resolve({ panels: { c: K.code("x\ny") }, beats: [{}, { c: { src: "x\nz\ny" } }] })[1].panels.c.keys, ["c-1", "c-3", "c-2"]);
});

test("resolve rejects authoring mistakes with the fix", () => {
  const panels = { code: K.code("x"), flow: K.diagram({ nodes: [{ id: "a" }] }) };
  assert.throws(() => K.resolve({ panels, beats: [{ cod: {} }] }), /beat 1 has unknown key "cod" \(panels: code, flow/);
  assert.throws(() => K.resolve({ panels, beats: [{ code: { lit: ["a"] } }] }), /sets "lit" on code panel "code" \(allowed: src/);
  assert.throws(() => K.resolve({ panels, beats: [{ layout: ["code", "nope"] }] }), /layout names unknown panel "nope"/);
  assert.throws(() => K.resolve({ panels, beats: [{ links: [{ from: "code:1", to: "graph:a" }] }] }), /anchor "graph:a" names no panel/);
  assert.throws(() => K.resolve({ panels: { layout: K.code("x") } }), /reserved/);
  assert.throws(() => K.resolve({ panels: { a: { src: "x" } } }), /needs a kind/);
});

test("every preset resolves to a valid scene with one narrated beat per step", () => {
  const code = { title: "w.md", src: "a\nb\nc\nd" };
  const nodes = [{ id: "x", label: "X" }, { id: "y", label: "Y" }];
  const cases = {
    codeToExecution: K.codeToExecution({ code, stages: nodes, edges: [["x", "y"]], steps: [{ lines: "1", stage: "x", event: "go", say: "one" }, { lines: "2-3", stage: "y", event: { t: "1s", text: "done", kind: "ok" }, say: "two" }] }),
    codeToArchitecture: K.codeToArchitecture({ code, nodes, steps: [{ lines: "1", node: "x", say: "one" }, { lines: "2", node: ["y"], say: "two" }] }),
    inputToOutput: K.inputToOutput({ input: code, output: { title: "o", src: "1\n2" }, via: "compile", steps: [{ from: "1", to: "2", say: "one" }, { from: "2", to: "1", say: "two" }] }),
    beforeToAfter: K.beforeToAfter({ title: "f", before: "a\nb", after: "a\nx\nb", compare: true }),
    codeToExplanation: K.codeToExplanation({ code, points: [{ lines: "1", text: "first", say: "one" }, { lines: "2", text: "second", say: "two" }] }),
    codeToTrace: K.codeToTrace({ code, trace: [{ lines: "1", t: "0s", text: "a", say: "one" }, { lines: "3", t: "1s", text: "b", kind: "err", say: "two" }] }),
  };
  for (const [name, cfg] of Object.entries(cases)) {
    const states = K.resolve(cfg);
    assert.ok(states.length >= 3, name);
    if (name !== "beforeToAfter") assert.equal(states[states.length - 1].say, "two", name);
  }
  const ex = K.resolve(cases.codeToExecution);
  assert.deepEqual(ex[2].panels.run.show, ["x", "y"]);
  assert.equal(ex[2].panels.log.items.length, 2);
  assert.equal(ex[1].transfer[0].to, "run:x");
  const ba = K.resolve(cases.beforeToAfter);
  assert.equal(ba[1].panels.file.mark, "2");
  assert.equal(ba[1].panels.file.keys.filter(k => ba[0].panels.file.keys.includes(k)).length, 2);
  const tr = K.resolve(cases.codeToTrace);
  assert.equal(tr[2].panels.trace.show, "1-2");
  assert.equal(tr[2].links[0].to, "trace:2");
});
