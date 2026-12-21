import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.window = {};
await import("./deck/trace-model.js");
const { trace } = window.TokengeistTrace;

test("a single attribution pass stops at the nearby restatement", () => {
  const { edges, sources } = trace(1, 85);
  assert.deepEqual(edges.map(({ from, to }) => [from, to]), [[6, 5]]);
  assert.deepEqual(sources, []);
});

test("the cutoff includes equality and prunes the budget immediately above it", () => {
  assert.deepEqual(trace(4, 90).sources, [1, 4]);
  assert.deepEqual(trace(4, 91).sources, [1]);
});

test("the recorded tool link reaches the build ID only with enough depth", () => {
  const partial = trace(3, 85);
  assert.deepEqual(partial.sources, [4]);
  assert.deepEqual(partial.edges.filter(edge => edge.structural), [
    { from: 3, to: 2, score: 100, structural: true },
  ]);
  assert.deepEqual(trace(4, 85).sources, [1, 4]);
});
