import { test } from "node:test";
import assert from "node:assert/strict";
import V from "./viz.js";

const scene = (...marks) => ({ width: 80, height: 60, summary: "Trial locations", marks });
const a = { kind: "circle", id: "a", x: 10, y: 10, r: 5, group: "sample" };
const b = { kind: "polygon", id: "b", points: [[0,0],[0,20],[20,20]], group: "sample" };
const c = { kind: "rect", id: "c", x: 10, y: 5, width: 12, height: 10 };

test("scene stories bind the original scenes and share worker story steps and timing", t => {
  const calls = [];
  globalThis.window = { CracktroDeck: { stepper(n, options) {
    calls.push({ n, options });
    return { steps: () => [0, n] };
  } } };
  t.after(() => { delete globalThis.window; });
  const host = {}, scenes = [scene(a), scene(b), scene(c)];
  const options = { el: {}, describe: ["second", "third"], onStep() {}, stillClass: "still" };
  const story = V.story({ host, scenes, duration: 680, ...options });
  assert.deepEqual(story.steps(), [0, 2]);
  assert.deepEqual(calls, [{ n: 2, options }]);
  assert.deepEqual(story.graph.viz, { host, scenes });
  assert.equal(story.graph.viz.scenes, scenes);
  assert.equal(story.graph.stepMs, 680);
  assert.equal(story.graph.tracks.tracks.reveal.at(-1).row, 680);
  const states = [1, 2, 3].map(n => ({ values: [[n]] }));
  const worker = V.story("matrix", { host, states, duration: 680 });
  assert.deepEqual(worker.graph, { ...story.graph, viz: { host, engine: "matrix", states } });
  for (const invalid of [[scene(a)], Array(65).fill(scene(a)), { length: 2 }])
    assert.throws(() => V.story({ host, scenes: invalid }), /scenes/);
  assert.throws(() => V.story({ host, scenes, states }), /scenes/);
  assert.throws(() => V.story("matrix", { host, scenes, states }), /scenes/);
  assert.throws(() => V.story({ host, scenes, duration: 0 }), /duration/);
});

test("destination waypoints route moving and entering marks only on the incoming step", () => {
  const end = scene({ ...c, x: 60, via: [[35, 35]] }, { ...a, via: [[50, 30], [30, 30]] });
  const [tile, dot] = V.interpolate(scene(c), V.validate(end), .5).marks;
  assert.deepEqual([tile.x, tile.y, dot.x, dot.y, dot.opacity], [35, 35, 30, 30, .5]);
  assert.equal(V.interpolate(scene(c), end, .25).marks[0].y, 20);
  assert.equal(V.interpolate(end, scene(c), .5).marks[0].y, 5);
  for (const mark of [{ ...a, via: [] }, { ...c, via: [[NaN, 1]] }, { ...b, via: [[1, 2]] },
    { ...a, angles: [0], via: [[1, 2]] }]) assert.throws(() => V.validate(scene(mark)));
});

test("motion follows semantic identities rather than indices and replay has no memory", () => {
  const start = scene(a,b,c);
  const end = scene({ ...b, points: [[10,0],[0,30],[20,20]] }, { ...a, x: 50 }, { ...c, id: "d" });
  const half = V.interpolate(start, end, .5);
  assert.deepEqual(V.select(half, "b")[0].points, [[5,0],[0,25],[20,20]]);
  assert.equal(V.select(half, "a")[0].x, 30);
  assert.equal(V.select(half, "sample").length, 2);
  for (const id of ["c","d"]) assert.equal(V.select(half, id)[0].opacity, .5);
  assert.equal(V.interpolate(start, end, 2), end);
  assert.equal(V.interpolate(start, end, -1), start);
  assert.deepEqual(V.interpolate(start, end, .5), half);
  assert.throws(() => V.interpolate(start, end, NaN));
});

test("hit testing respects paint order, polygon interiors, strokes, empty centers and opacity", () => {
  const layout = scene(a, b, c, { ...a, id: "hidden", opacity: 0 });
  assert.equal(V.hitTest(layout, 5, 15, 0).id, "b");
  assert.equal(V.hitTest(layout, 12, 9, 0).id, "c");
  assert.equal(V.hitTest(layout, 9, 7, 0).id, "a");
  assert.equal(V.hitTest(scene({ ...a, fill: "none" }), 10, 10), undefined);
  assert.equal(V.hitTest(scene({ ...c, fill: "none" }), 16, 10), undefined);
  assert.equal(V.hitTest(scene({ ...b, kind: "polyline" }), 5, 15, 0), undefined);
  const line = { kind: "line", id: "line", x1: 4, y1: 7, x2: 30, y2: 7, strokeWidth: 4 };
  assert.equal(V.hitTest(scene(line), 11, 9, 0), line);
  assert.equal(V.hitTest(scene(line), 41, 7), undefined);
  assert.equal(V.hitTest(scene({ ...line, stroke: "none" }), 8, 7), undefined);
  assert.equal(V.hitTest(scene({ ...a, fill: "none" }), 15, 10, 0), undefined);
  assert.equal(V.hitTest(scene({ ...a, stroke: "red", strokeWidth: 2 }), 16, 10, 0).id, "a");
});

test("malformed scenes fail before SVG creation and unknown engines cannot choose scripts", async () => {
  assert.throws(() => V.svg(scene(a,a)), /duplicate/);
  for (const bad of [{ ...a, kind: "script" }, { ...a, fill: "url(https://example.org)" }, { ...b, points: [[10,Infinity]] },
    { ...a, x: NaN }, { ...a, r: -1 }, { ...a, opacity: 2 }, { ...a, angles: [Infinity] },
    { ...b, angles: [1] }, { ...b, pointIds: ["a", "a", "c"] }]) assert.throws(() => V.validate(scene(bad)));
  for (const engine of ["../field", "constructor", "toString", "viz.js"]) await assert.rejects(V.compute(engine, {}), /Unknown/);
  await assert.rejects(V.compute("plot", {}, { signal: AbortSignal.abort() }), { name: "AbortError" });
});

test("hexadecimal paints accept RGB or RGBA in short or long form only", () => {
  for (const key of ["fill", "stroke"]) {
    for (const value of ["#aBc", "#ABC4", "#1a2b3c", "#1a2b3c80"])
      V.validate(scene({ ...a, [key]: value }));
    for (const value of ["#12345", "#1234567"])
      assert.throws(() => V.validate(scene({ ...a, [key]: value })), /Invalid SVG paint/);
  }
});

test("mark windows, enter and exit poses, counting text and color mixes shape a single step", () => {
  const from = scene({ ...c, fill: "#000000" }, { kind: "text", id: "n", x: 0, y: 0, text: "$1,000" }, { ...a, id: "gone" });
  const to = {
    ...scene({ ...c, x: 30, fill: "#ffffff", window: [0.5, 1] }, { kind: "text", id: "n", x: 0, y: 0, text: "$3,000", count: true },
      { ...a, id: "new", r: 8, enter: { r: 0, opacity: 0 } }),
    exits: [{ ...a, id: "gone", y: 50 }],
  };
  V.validate(to);
  const at = t => Object.fromEntries(V.interpolate(from, to, t).marks.map(m => [m.id, m]));
  assert.equal(at(0.25).c.x, 10, "a windowed mark waits for its slice of the step");
  assert.equal(at(0.75).c.x, 20);
  assert.equal(at(0.75).c.fill, "rgb(128, 128, 128)");
  assert.equal(at(0.5).n.text, "$2,000");
  assert.equal(at(0.5).new.r, 4);
  assert.equal(at(0.5).new.opacity, 0.5);
  assert.equal(at(0.5).gone.y, 30, "an exit moves to its pose instead of fading in place");
  for (const bad of [{ ...c, window: [0.6, 0.4] }, { ...c, enter: { text: "x" } }, { ...c, fillOpacity: 2 }, { ...c, dash: "4 x" },
    { ...c, count: true }, { ...c, rotate: 5 }])
    assert.throws(() => V.validate(scene(bad)), /Invalid|window|Expected/);
  assert.throws(() => V.validate({ ...scene(c), exits: [c] }), /exit/);
});

test("emphasize, stageTransition and milestones support coordinated views and bounded algorithm stories", () => {
  const base = scene(
    { ...a, id: "m1", group: "cohort-a" },
    { ...a, id: "m2", x: 30, group: "cohort-b" },
    { kind: "line", id: "axis:x", group: "axis", x1: 0, y1: 50, x2: 80, y2: 50 },
  );
  const focused = V.emphasize(base, { group: "cohort-a" }, { mutedOpacity: .2, stroke: "#111", strokeWidth: 2, preserve: ["axis"] });
  assert.equal(base.marks[1].opacity, undefined, "emphasize does not mutate the source scene");
  assert.equal(V.select(focused, { id: "m1" })[0].opacity, 1);
  assert.equal(V.select(focused, { id: "m1" })[0].stroke, "#111");
  assert.equal(V.select(focused, { id: "m2" })[0].opacity, .2);
  assert.equal(V.select(focused, { id: "axis:x" })[0].opacity, undefined, "preserved axis stays unmuted");

  const from = scene({ ...a, id: "entity:1", x: 10, y: 12 }, { ...c, id: "matrix:frame" });
  const to = scene({ ...a, id: "entity:1", x: 60, y: 40 }, { kind: "line", id: "dag:edge", x1: 10, y1: 10, x2: 60, y2: 40 });
  const [s0, bridge, s2] = V.stageTransition(from, to, { summary: "Move entity anchors" });
  assert.equal(s0, from);
  assert.equal(bridge.summary, "Move entity anchors");
  assert.deepEqual(bridge.marks.map(m => m.id), ["entity:1"]);
  assert.deepEqual(bridge.exits?.map(m => m.id), ["matrix:frame"]);
  assert.equal(V.interpolate(s0, bridge, .5).marks.find(m => m.id === "entity:1").x, 35);
  assert.equal(V.interpolate(bridge, s2, .1).marks.find(m => m.id === "dag:edge").opacity, 0, "target scaffolding waits for bridge");

  const trace = Array.from({ length: 120 }, (_, step) => ({
    step,
    kind: step === 0 ? "initial" : step === 8 ? "failure" : step === 25 ? "feasible" : step === 48 ? "rewire" : undefined,
    objective: step < 25 ? null : step < 48 ? 100 : step < 75 ? 64 : 60 - (step - 75) * .05,
  }));
  const reduced = V.milestones(trace, { maxStates: 6, goal: "min" });
  assert.equal(reduced.totalSteps, 120);
  assert.equal(reduced.states.length, 6);
  assert.equal(reduced.indices[0], 0);
  assert.equal(reduced.indices.at(-1), 119);
  for (const required of [8, 25, 48]) assert.ok(reduced.indices.includes(required), `retains milestone ${required}`);
  assert.deepEqual([...reduced.indices].sort((x, y) => x - y), reduced.indices, "preserves chronological order");
});
