import assert from "node:assert/strict";
import test from "node:test";
import { upgrade } from "./index.js";
import { loopGraph } from "../loop.js";
import { operators } from "../operators/index.js";
import { compile } from "../worker/validate.js";

test("ordered schema steps are pure and current documents are unchanged", () => {
  const old = { version: 1, title: "opening" }, applied = [];
  const steps = [doc => ({ version: 2, name: doc.title }), doc => ({ version: 3, id: doc.name })];
  const current = upgrade(old, steps, "graph", applied, assert.fail);
  assert.deepEqual(current, { version: 3, id: "opening" });
  assert.deepEqual(old, { version: 1, title: "opening" });
  assert.equal(upgrade(current, steps, "graph", applied, assert.fail), current);
  assert.deepEqual(applied.map(item => item.to), [2, 3]);
});

test("operator parameters migrate before validation, missing and future versions are diagnosed", () => {
  const registry = { Loop: { ...operators.Loop, version: 2, defaults: {}, inputs: { speed: "number" },
    migrations: [({ params }) => ({ version: 2, params: { speed: params.rate } })] } };
  const doc = loopGraph({}), tracks = { version: 1, bpm: 120, rowsPerBeat: 4, tracks: {} };
  doc.operators.loop.params = { rate: 3 };
  const result = compile(doc, tracks, registry);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.nodes.get("loop").params, { speed: 3 });
  assert.deepEqual(result.applied, [{ path: "operators.loop", from: 1, to: 2 }]);
  assert.deepEqual(doc.operators.loop.params, { rate: 3 });
  assert.deepEqual(compile(result.graph, tracks, registry).applied, []);
  doc.operators.loop.version = 3;
  const bad = compile(doc, { ...tracks, version: undefined }, registry);
  assert.ok(bad.errors.some(e => e.path === "operators.loop.version"));
  assert.ok(bad.errors.some(e => e.path === "tracks.version"));
});
