import assert from "node:assert/strict";
import test from "node:test";
import { cueTracks, loopGraph, slideLoopDocuments } from "./loop.js";
import { evaluateAt } from "./worker/runtime.js";

test("a direct slide graph, nested documents and loop bindings share one evaluator", () => {
  const simple = slideLoopDocuments({ bindings: { "--x": "t * 2" } });
  const { graph, tracks } = simple;
  assert.deepEqual(slideLoopDocuments({ operators: graph.operators }), simple);
  assert.deepEqual(slideLoopDocuments({ graph, tracks }), simple);
  assert.deepEqual(slideLoopDocuments({ ...graph, tracks }), simple);
  assert.throws(() => slideLoopDocuments({ ...graph, root: "loop" }), /root or/);
  assert.throws(() => slideLoopDocuments({ operators: { a: {}, b: {} } }), /root/);
  assert.throws(() => slideLoopDocuments({ ...graph, cues: {} }), /cues/);
});

test("a numeric loop exposes linear host progress and holds its final sample", () => {
  const { graph, tracks, stillMs, endMs } = slideLoopDocuments(600);
  assert.equal(stillMs, 600);
  assert.equal(endMs, 600);
  const at = t => evaluateAt(graph, tracks, t);
  assert.deepEqual(at(0).slots, [{ id: 0, prop: "--progress", slot: 0 }]);
  assert.deepEqual([0, .3, .6, 2].map(t => at(t).values[0]), [0, .5, 1, 1]);
  const instant = slideLoopDocuments(0);
  assert.equal(evaluateAt(instant.graph, instant.tracks, 0).values[0], 1);
  for (const duration of [-1, Infinity, NaN]) assert.throws(() => slideLoopDocuments(duration), /duration/);
});

test("starter heading cue follows the original CSS curve including delay and hold", () => {
  const { graph, tracks } = slideLoopDocuments({ cues: { rise: { delay: 100, duration: 900, bezier: [.2, .9, .2, 1] } } });
  const at = ms => evaluateAt(graph, tracks, ms / 1000).values[0];
  assert.equal(at(100), 0);
  // At parameter 0.5 the Bezier point is (0.275, 0.8375).
  assert.equal(at(347.5), Math.fround(.8375));
  assert.equal(at(1001), 1);
  assert.throws(() => cueTracks({ bad: { duration: 10, bezier: [-1, 0, 1, 1] } }), /bezier/);
});

test("scene cues become JSON tracks with overlapping, delayed and instant reveals", () => {
  const { tracks, bindings, endMs } = cueTracks({
    bar: { duration: 100 }, label: { delay: 50, duration: 100 },
    dot: { delay: 75, duration: 0 }, ready: { duration: 0 },
  });
  const graph = JSON.parse(JSON.stringify(loopGraph(bindings)));
  const frame = ms => [...evaluateAt(graph, tracks, ms / 1000).values];
  assert.equal(endMs, 150);
  assert.deepEqual(frame(0), [0, 0, 0, 1]);
  assert.deepEqual(frame(50), [0.5, 0, 0, 1]);
  assert.deepEqual(frame(75), [0.75, 0.25, 1, 1]);
  assert.deepEqual(frame(150), [1, 1, 1, 1]);
  assert.deepEqual(frame(25), [0.25, 0, 0, 1]);
});

test("ambiguous or invalid cue migrations fail before starting a worker", () => {
  assert.throws(() => cueTracks({ bad: { duration: -1 } }), /bad/);
  assert.throws(() => cueTracks({ "bad cue": { duration: 10 } }), /bad cue/);
  assert.throws(() => slideLoopDocuments({ cues: {}, tracks: {} }), /cues or tracks/);
  assert.throws(() => slideLoopDocuments({ bindings: { "--a": "t" }, cues: { a: { duration: 2 } } }), /Duplicate/);
  assert.throws(() => slideLoopDocuments({ bindings: { "--a": () => 1 } }), /Expected expression/);
});

test("exported slide documents sample the same host variables without a browser", () => {
  const spec = { cues: { rise: { delay: 50, duration: 100 } }, bindings: { "--ms": "t * 1000" } };
  const first = slideLoopDocuments(spec, "intro");
  assert.deepEqual(slideLoopDocuments(spec, "intro"), first);
  const { graph, tracks, stillMs } = JSON.parse(JSON.stringify(first));
  const { ops, slots, values } = evaluateAt(graph, tracks, stillMs / 1000);
  assert.deepEqual(ops, []);
  assert.deepEqual(slots.map(({ id, prop }) => [id, prop]), [[0, "--rise"], [0, "--ms"]]);
  assert.deepEqual([...values], [1, 150]);
});
