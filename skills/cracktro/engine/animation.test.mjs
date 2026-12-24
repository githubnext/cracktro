import assert from "node:assert/strict";
import test from "node:test";
import { cueTracks, graphDocuments } from "./animation.js";
import { evaluateAt } from "./worker/runtime.js";

test("named signals feed typed native ports and host outputs in a single sample", () => {
  const { graph, tracks } = graphDocuments({
    signals: { x: "t * 2", mix: { op: "mix", args: [1, 3, "x"] } },
    operators: { native: { op: "Host", context: { "--width": "signal:mix" } } },
  });
  assert.deepEqual([...evaluateAt(graph, tracks, .25).values], [2, .5, 2]);
  assert.throws(() => graphDocuments({ ...graph, root: "host" }), /root or/);
  assert.throws(() => graphDocuments({ operators: { a: {}, b: {} } }), /root/);
  assert.throws(() => graphDocuments({ ...graph, version: 3 }), /version/);
});

test("a numeric graph exposes linear host progress and holds its final sample", () => {
  const { graph, tracks, stillMs, endMs } = graphDocuments(600);
  assert.equal(stillMs, 600);
  assert.equal(endMs, 600);
  const at = t => evaluateAt(graph, tracks, t);
  assert.deepEqual(at(0).slots, [{ id: 0, prop: "--progress", slot: 0 }]);
  assert.deepEqual([0, .3, .6, 2].map(t => at(t).values[0]), [0, .5, 1, 1]);
  const instant = graphDocuments(0);
  assert.equal(evaluateAt(instant.graph, instant.tracks, 0).values[0], 1);
  for (const duration of [-1, Infinity, NaN]) assert.throws(() => graphDocuments(duration), /duration/);
});

test("starter heading cue follows the original CSS curve including delay and hold", () => {
  const { graph, tracks } = graphDocuments({ signals: { rise: { delay: 100, duration: 900, bezier: [.2, .9, .2, 1] } } });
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
  const { graph } = graphDocuments({ context: bindings });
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
  assert.throws(() => graphDocuments({ signals: { x: 10 }, cycleMs: 2000 }), /cycleMs/);
  assert.throws(() => graphDocuments({ context: { "--a": "expr:t" }, signals: { a: 2 } }), /conflicting/);
  assert.throws(() => graphDocuments({ signals: { a: 2 }, tracks: { tracks: { a: [] } } }), /Duplicate/);
});

test("exported slide documents sample the same host variables without a browser", () => {
  const spec = { signals: { rise: { delay: 50, duration: 100 }, ms: "t * 1000" } };
  const first = graphDocuments(spec, "intro");
  assert.deepEqual(graphDocuments(spec, "intro"), first);
  const { graph, tracks, stillMs } = JSON.parse(JSON.stringify(first));
  const { ops, slots, values } = evaluateAt(graph, tracks, stillMs / 1000);
  assert.deepEqual(ops, []);
  assert.deepEqual(slots.map(({ id, prop }) => [id, prop]), [[0, "--rise"], [0, "--ms"]]);
  assert.deepEqual([...values], [1, 150]);
});

test("a subgraph can read narrative and ambient clocks without advancing presenter or audio time", () => {
  const { graph, tracks, endMs } = graphDocuments({
    subgraphs: { motion: { params: [], signals: {
      time: { source: "narrative" }, drift: { source: "ambient" }, x: { op: "add", args: ["time", "drift"] },
    }, output: "x" } },
    signals: { x: { op: "motion", args: [] }, slideStep: { source: "step" }, sound: { source: "audio" } },
  });
  assert.equal(endMs, undefined);
  const domains = { step: 3, audio: 4.5 };
  const at = ambientTime => [...evaluateAt(graph, tracks, 1, { ambientTime, domains }).values];
  assert.deepEqual(at(2), [3, 3, 4.5]);
  assert.deepEqual(at(5), [6, 3, 4.5]);
});

test("recordings reject ambiguous ordering, discarded fields and invalid times", () => {
  const point = { ms: 0, value: 1 };
  for (const recording of [[point, point], [{ ...point, ms: -1 }], [{ ...point, unit: "s" }], [null]]) {
    assert.throws(() => graphDocuments({ signals: { load: { recording } } }), /Invalid recording load/);
  }
});

test("recordings and parameterized subgraphs reproduce after backward seeks", () => {
  const { graph, tracks } = graphDocuments({
    subgraphs: { fade: { params: ["value", "end"], signals: {
      eased: { op: "smooth", args: ["gain"] }, gain: { op: "normalize", args: ["value", 0, "end"] },
    }, output: "eased" } },
    signals: {
      data: { recording: [{ ms: 0, value: 2 }, { ms: 1000, value: 8 }] },
      a: { op: "fade", args: ["data", 4] }, b: { op: "fade", args: ["data", 8] },
      chosen: { op: "select", args: ["switch", "a", "b"] }, switch: { source: "input", key: "--switch" },
      jitter: { op: "noise", args: ["data", 7] },
    },
  });
  const at = (t, value) => [...evaluateAt(graph, tracks, t, { signals: { "--switch": value } }).values];
  const first = at(.2, 1);
  assert.deepEqual(first.slice(0, 4), [2, .5, .15625, .5]);
  assert.equal(at(.2, 0)[3], .15625);
  assert.deepEqual(at(2, 0).slice(0, 4), [8, 1, 1, 1]);
  assert.deepEqual(at(.2, 1), first);
});

test("cycles, bad ports, conflicts and non-finite signals identify the failing binding", () => {
  for (const [bad, message] of [
    [{ op: "add", args: ["bad", 2] }, /cycle/],
    [{ op: "mul", args: ["missing", 2] }, /unknown signal/],
    [{ op: "mul", args: [2] }, /ports/],
    [{ source: "eval" }, /unknown source/],
  ]) {
    const { graph, tracks } = graphDocuments({ signals: { bad } });
    assert.throws(() => evaluateAt(graph, tracks, 0), e => e.detail.some(d => message.test(d.message)));
  }
  const { graph, tracks } = graphDocuments({ signals: { bad: { op: "div", args: [1, 0] } } });
  assert.throws(() => evaluateAt(graph, tracks, 0), /signals.bad/);
  const conflict = graphDocuments({ signals: { x: 100 }, operators: {
    second: { op: "Host", params: { host: true }, context: { "--x": "expr:t" } },
  } });
  assert.throws(() => evaluateAt(conflict.graph, conflict.tracks, 0), /Conflicting.*--x/);
});
