import assert from "node:assert/strict";
import test from "node:test";
import { graphDocuments } from "../animation.js";
import { operators } from "../operators/index.js";
import { createRuntime, evaluateAt } from "./runtime.js";
import { enginePort } from "./index.js";
import { sharedBytes, sharedViews } from "../protocol.js";

const score = { version: 1, bpm: 120, rowsPerBeat: 4, tracks: {} };
function testGraph(expressions, { duration = Number.MAX_VALUE, context = {} } = {}) {
  const computed = Object.fromEntries(Object.entries(expressions).map(([key, value]) => [key, `expr:${value}`]));
  return { version: 2, operators: { loop: { op: "Host", params: { host: false }, context: { ...context, ...computed } } },
    slides: [{ id: "loop", root: "loop", start: 0, duration }], transitions: [] };
}
const registry = {
  ...operators,
  Group: { ...operators.Host, inputs: { layers: "layer[]" } },
  Value: {
    inputs: { n: "number", label: "string" }, defaults: { n: 0, label: "A" },
    mount(ctx, p) {
      ctx.emit({ op: "text", id: ctx.container, text: p.label });
      return ctx.slot(ctx.container, "--n");
    },
    update(slot, t, p, frame) { frame.values[slot] = p.n + t; },
    remount: (prev, next) => prev.label !== next.label,
  },
};
const graph = {
  version: 2,
  operators: {
    root: { op: "Group", inputs: { layers: ["a", "b"] } },
    a: { op: "Value", bind: { n: "2 * (beat + bar)" } },
    b: { op: "Value", params: { n: 3 } },
  },
  slides: [{ id: "s", root: "root", start: 0, duration: 8 }],
};

test("tooling snapshots and non-monotonic playback agree", () => {
  const runtime = createRuntime({ registry });
  assert.equal(runtime.load(graph, score), null);
  const first = runtime.evaluate(0);
  assert.deepEqual(first.ops.filter(op => op.op === "create").map(op => [op.id, op.parent]), [[1, 0], [2, 1], [3, 1]]);
  assert.deepEqual(first.slots, [{ slot: 0, id: 2, prop: "--n" }, { slot: 1, id: 3, prop: "--n" }]);
  for (const t of [2, 6, 1, 2]) {
    const result = runtime.evaluate(t);
    assert.deepEqual(result.ops, []);
    assert.deepEqual([...result.values], [6 * t, t + 3]);
    assert.deepEqual(result.values, evaluateAt(graph, score, t, { registry }).values);
  }
  assert.equal(runtime.evaluate(8).slots.length, 0);
  assert.ok(runtime.evaluate(0).slots[0].id > 3);
});

test("invalid loads aggregate errors without replacing the running graph", () => {
  const runtime = createRuntime({ registry });
  runtime.load(graph, score);
  const bad = structuredClone(graph);
  Object.assign(bad.operators, {
    wrong: { op: "Unknown" }, missing: { op: "Group" },
    bad: { op: "Value", params: { label: 1, unexpected: true }, bind: { n: "track:missing" } },
    unsafe: { op: "Value", bind: { n: "globalThis.fetch(t)" } },
  });
  bad.operators.root.inputs.layers.push("root");
  const error = runtime.load(bad, score);
  assert.equal(error.type, "error");
  for (const message of ["Unknown operator", "Missing input", "Expected string", "Unknown param", "Unknown track", "Cycle", "Unexpected expression"])
    assert.ok(error.detail.some(e => e.message.includes(message)), message);
  assert.deepEqual([...runtime.evaluate(1).values], [6, 4]);
});

test("only structural changes replace nodes; surviving slots compact", () => {
  const runtime = createRuntime({ registry }), doc = structuredClone(graph);
  runtime.load(doc, score);
  const first = runtime.evaluate(0);
  doc.operators.b.params.n = 12;
  runtime.load(doc, score);
  assert.equal(runtime.evaluate(1).layoutVersion, first.layoutVersion);
  doc.operators.a.params = { label: "B" };
  runtime.load(doc, score);
  const changed = runtime.evaluate(1);
  assert.deepEqual(changed.slots.map(s => s.id), [4, 3]);
  doc.operators.root.inputs.layers.shift();
  runtime.load(doc, score);
  const last = runtime.evaluate(2);
  assert.deepEqual(last.slots, [{ id: 3, prop: "--n", slot: 0 }]);
  assert.deepEqual([...last.values], [14]);
});

test("preroll hides incoming roots and transitions extend outgoing lifetime", () => {
  const doc = testGraph({ "--time": "t" }, { duration: 1 });
  doc.slides.push({ id: "next", root: "loop", start: 2, duration: 2 });
  doc.transitions.push({ from: "loop", to: "next", op: "Crossfade", at: 1, duration: 1 });
  const runtime = createRuntime();
  runtime.load(doc, score);
  assert.equal(runtime.evaluate(0.8).ops.filter(op => op.name === "hidden" && op.value === "").length, 1);
  assert.deepEqual([...runtime.evaluate(1.5).values], [1.5, 1.5]);
  assert.deepEqual([...runtime.evaluate(2).values], [2]);
});

test("a failed first sample does not consume the next frame's mount patch", () => {
  const runtime = createRuntime();
  runtime.load(testGraph({ "--x": "1 / t" }), score);
  assert.throws(() => runtime.evaluate(0), /Non-finite/);
  const frame = runtime.evaluate(1);
  assert.ok(frame.changed);
  assert.ok(frame.ops.some(op => op.op === "create" && op.id === frame.slots[0].id));
  assert.deepEqual([...frame.values], [1]);
});

test("delayed host graphs do not apply styles during preroll or create a wrapper", () => {
  const doc = testGraph({ "--x": "t" }, { context: { "--color": "green" } });
  doc.operators.loop.params.host = true;
  doc.slides[0].start = 1;
  const runtime = createRuntime();
  runtime.load(doc, score);
  assert.deepEqual(runtime.evaluate(.9).ops, []);
  const frame = runtime.evaluate(1);
  assert.deepEqual(frame.slots, [{ slot: 0, id: 0, prop: "--x" }]);
  assert.deepEqual(frame.ops, [{ op: "styleStatic", id: 0, name: "--color", value: "green" }]);
});

test("host layer and projected points seek together without remounting or changing host markup", () => {
  const doc = testGraph({});
  doc.operators = {
    loop: { op: "Layer", params: { host: true }, inputs: { layers: ["field"] }, context: { "--phase": "expr:beat" } },
    field: { op: "Layer", inputs: { layers: ["strand"] } },
    strand: { op: "PointCloud", params: { count: 1 }, bind: { shape: "beat" } },
  };
  const runtime = createRuntime();
  assert.equal(runtime.load(doc, score), null);
  const first = runtime.evaluate(0);
  assert.deepEqual(first.ops.filter(op => op.op === "create").map(op => op.parent), [0, 1, 2]);
  assert.ok(!first.ops.some(op => op.id === 0));
  assert.deepEqual(first.slots.map(s => [s.id, s.prop]), [[0, "--phase"], [3, "--x"], [3, "--y"], [3, "--depth"]]);
  assert.deepEqual([...first.values], [0, 1, 0, .5]);
  const knot = runtime.evaluate(.5);
  assert.deepEqual(knot.ops, []);
  assert.equal(knot.values[0], 1);
  assert.ok(Math.abs(knot.values[1] - .325) < .00001);
  const galaxy = runtime.evaluate(1);
  assert.equal(galaxy.values[0], 2);
  assert.deepEqual(runtime.evaluate(.5).values, knot.values);
  assert.deepEqual(evaluateAt(doc, score, 1).values, galaxy.values);
  doc.operators.strand.bind.count = "beat";
  assert.ok(runtime.load(doc, score).detail.some(e => e.path === "operators.strand.params.count"));
});

test("canvas clouds draw the same projection on seek without per-point DOM slots", () => {
  const doc = testGraph({});
  doc.operators.loop = { op: "PointCloud", params: { count: 1, canvasSize: 896 }, bind: { shape: "beat" } };
  const runtime = createRuntime();
  assert.equal(runtime.load(doc, score), null);
  const first = runtime.evaluate(0);
  assert.deepEqual(first.slots, []);
  const canvas = first.ops.find(op => op.op === "canvas");
  assert.equal(canvas.width, 896);
  const dots = [];
  const ctx = { clearRect() { dots.length = 0; }, beginPath() {}, arc(x, y) { dots.push([x, y]); }, fill() {} };
  runtime.canvasReady(canvas.id, { getContext: () => ctx });
  runtime.evaluate(0);
  assert.equal(dots.length, 1);
  assert.ok(Math.abs(dots[0][0] - (448 + 896 / 3.25)) < 1e-6);
  assert.equal(dots[0][1], 448);
  runtime.evaluate(.5);
  const knot = dots.slice();
  runtime.evaluate(1);
  assert.notDeepEqual(dots, knot);
  runtime.evaluate(.5);
  assert.deepEqual(dots, knot);
  doc.operators.loop.bind.canvasSize = "beat";
  assert.ok(runtime.load(doc, score).detail.some(e => e.path === "operators.loop.params.canvasSize"));
});

test("the worker publishes identical samples over shared and transferable banks", () => {
  for (const transport of ["sab", "transfer"]) {
    const messages = [], sab = new SharedArrayBuffer(sharedBytes(3));
    const port = enginePort(message => messages.push(message));
    port({ type: "init", transport, sab });
    port({ type: "load", graph: testGraph({ "--time": "t", "--pulse": "cos(0) + beat" }), tracks: score });
    port({ type: "seek", t: 3 });
    assert.equal(messages[1].type, "patch");
    const { header, times, banks } = sharedViews(sab);
    if (transport === "sab") {
      assert.equal(times[header[1]], 3);
      assert.equal(header[2], messages[1].layoutVersion);
      assert.deepEqual([...banks[header[1]].slice(0, header[3])], [3, 7]);
    } else assert.deepEqual([...messages.at(-1).values], [3, 7]);
  }
});

test("observation slots and ambient poses change together on a held score in both transports", () => {
  const { graph, tracks } = graphDocuments({ signals: { progress: 200, load: { from: "model.load" } } }, "host", {
    intensity: "normal", targets: { motor: { type: "pulse", bind: { weight: "--load" } } },
  });
  for (const transport of ["sab", "transfer"]) {
    const messages = [], sab = new SharedArrayBuffer(sharedBytes());
    const port = enginePort(message => messages.push(message));
    port({ type: "init", transport, sab });
    port({ type: "load", graph, tracks });
    assert.deepEqual(messages.map(m => m.type), ["compiled"], "no synthetic initial sample");
    for (const [load, time] of [[.25, 1], [.75, 2], [.5, null]]) {
      port({ type: "seek", t: .2, ambientTime: time, signals: { "--load": load } });
      const { slots } = messages[1];
      const { header, banks } = sharedViews(sab);
      const values = transport === "sab" ? banks[header[1]] : messages.at(-1).values;
      const read = prop => values[slots.find(s => s.prop === prop).slot];
      assert.equal(read("--progress"), 1);
      assert.equal(read("--load"), load);
      assert.equal(read("--ambient-strength"), time === null ? 0 : load);
    }
    assert.equal(messages.filter(m => m.type === "patch").length, 1);
  }
  const runtime = createRuntime();
  runtime.load(graph, tracks);
  assert.throws(() => runtime.sampleAt(0, null, { "--load": Infinity }), /signals.load: Non-finite/);
});

test("a host loop sends static and animated context to node zero and releases it at the end", () => {
  const doc = testGraph({ "--x": "2 * t" }, { duration: 2, context: { "--color": "red" } });
  doc.operators.loop.params.host = true;
  const runtime = createRuntime();
  assert.equal(runtime.load(doc, score), null);
  const frame = runtime.evaluate(1);
  assert.deepEqual(frame.slots, [{ slot: 0, id: 0, prop: "--x" }]);
  assert.deepEqual([...frame.values], [2]);
  assert.ok(frame.ops.some(op => op.id === 0 && op.name === "--color" && op.value === "red"));
  const exit = runtime.evaluate(2);
  assert.deepEqual(exit.slots, []);
  assert.ok(exit.ops.some(op => op.id === 0 && op.name === "--color" && op.value === ""));
});
