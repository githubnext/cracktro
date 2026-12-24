import assert from "node:assert/strict";
import test from "node:test";
import { graphDocuments } from "../animation.js";
import { createRuntime, evaluateAt } from "./runtime.js";

const { graph } = graphDocuments({ signals: { value: "track:x", beat: "beat", bar: "bar" } });
const score = keys => ({ version: 1, bpm: 120, rowsPerBeat: 4, tracks: { x: keys } });

for (const [interp, expected] of Object.entries({ step: 2, linear: 4, smooth: 3.25, ramp: 3.3223694 })) {
  test(`${interp} uses the left key after sorting and clamps outside the track`, () => {
    const keys = [{ row: 16, value: 10 }, { row: 8, value: 2, interp }];
    const runtime = createRuntime();
    assert.equal(runtime.load(graph, score(keys)), null);
    assert.equal(keys[0].row, 16);
    const [value, beat, bar] = runtime.evaluate(1.25).values;
    assert.ok(Math.abs(value - expected) < 1e-5, String(value));
    assert.deepEqual([beat, bar], [2.5, 0.625]);
    assert.equal(runtime.evaluate(3).values[0], 10);
    assert.equal(runtime.evaluate(0).values[0], 2);
    assert.equal(runtime.evaluate(2).values[0], 10);
  });
}

test("empty tracks sample zero and malformed keys leave the previous score active", () => {
  assert.equal(evaluateAt(graph, score([]), 3).values[0], 0);
  const runtime = createRuntime();
  const key = { row: 4, value: 7 };
  runtime.load(graph, score([key]));
  const error = runtime.load(graph, score([key, key, null, { ...key, interp: "invalid" }]));
  assert.equal(error.detail.length, 3);
  assert.equal(runtime.evaluate(0).values[0], 7);
});

test("the loaded tempo and row grid do not follow edits to the source document", () => {
  const runtime = createRuntime();
  const doc = score([{ row: 0, value: 1 }, { row: 8, value: 2 }]);
  assert.equal(runtime.load(graph, doc), null);
  doc.bpm = 60;
  doc.rowsPerBeat = 1;
  assert.deepEqual([...runtime.evaluate(1).values], [2, 2, .5]);
});
