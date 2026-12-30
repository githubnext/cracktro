import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeModel } from "./model.mjs";
import { projectView } from "./projection.mjs";

const api = { id: "api", kind: "container", label: "Search" };
const log = { id: "log", kind: "container", label: "Log" };
const writes = { id: "writes", from: "api", to: "log", label: "Writes", kind: "async", status: "inferred", confidence: .8 };
const a = { file: "a.md", line: 12 };
const b = { file: "b.puml", line: 4 };

test("normalization is canonical, idempotent and never turns scanner observations into interactions", () => {
  const left = { version: 1, entities: [{ ...api, sources: [b] }], evidence: [{ kind: "trace", service: "api" }],
    extension: { custom: "kept" },
    paths: { write: ["api", "log"] }, foreign: [{ format: "other", body: { ordered: [2, 1] } }] };
  const right = { version: 1, entities: [log, { ...api, sources: [a], technology: "Node" }], relationships: [writes],
    losses: [{ reason: "layout" }], ambiguities: [{ reason: "log destination" }] };
  const model = normalizeModel([left, right, left]);
  assert.equal(JSON.stringify(model), JSON.stringify(normalizeModel([right, left])));
  assert.deepEqual(normalizeModel(JSON.parse(JSON.stringify(model))), model);
  assert.deepEqual(model.entities[0], { ...api, sources: [a, b], technology: "Node" });
  assert.deepEqual(model.foreign, left.foreign);
  assert.deepEqual(model.extension, left.extension);
  assert.deepEqual(model.paths, left.paths);
  assert.deepEqual(model.losses, right.losses);
  assert.deepEqual(model.ambiguities, right.ambiguities);
  assert.deepEqual(model.evidence, left.evidence);
  assert.deepEqual(model.views.map(v => v.id), ["container"]);
  assert.deepEqual(normalizeModel({ version: 1, evidence: left.evidence }).views, []);
  assert.deepEqual(left.entities[0].sources, [b]);
});

test("disagreement records both claims and their sources, never the first winner", () => {
  const view = { kind: "container", title: "Search", id: "search", relationships: ["writes"] };
  const left = { version: 1, entities: [api, log], relationships: [{ ...writes, sources: [a] }], views: [view] };
  const right = { version: 1, relationships: [{ ...writes, status: "declared", sources: [b] }] };
  const model = normalizeModel([left, right]);
  assert.deepEqual(model, normalizeModel([right, left]));
  assert.deepEqual(model, normalizeModel(model));
  assert.deepEqual(model.relationships, []);
  assert.deepEqual(model.conflicts[0].alternatives.map(r => r.sources[0]), [a, b]);
  assert.throws(() => projectView(model, "search"), /conflicting relationship writes/);
  assert.deepEqual(normalizeModel([model, right]), model);
});

test("implicit views cannot silently omit conflicts; explicit unaffected subgraphs remain usable", () => {
  const base = { version: 1, entities: [api, log], relationships: [writes] };
  const conflict = { version: 1, relationships: [{ ...writes, label: "Does not write" }] };
  const model = normalizeModel([base, conflict]);
  assert.throws(() => projectView(model, "container"), /conflicting relationship writes/);
  const entityConflict = { version: 1, entities: [{ ...api, kind: "system" }] };
  const merged = normalizeModel([base, entityConflict]);
  assert.throws(() => projectView(merged, "container"), /conflicting entity api/);
  const view = { id: "onlyLog", kind: "container", title: "Log", entities: ["log"] };
  const selected = normalizeModel([base, conflict, entityConflict, { version: 1, views: [view] }]);
  assert.deepEqual(projectView(selected, view.id).nodes.map(n => n.id), ["log"]);
});

test("disputed tour paths and foreign properties are retained as alternatives, not executable selections", () => {
  const left = { version: 1, entities: [api, log], paths: { flow: ["api", "log"] }, vendor: { priority: 1 } };
  const right = { version: 1, paths: { flow: ["log", "api"] }, vendor: { priority: 2 } };
  const model = normalizeModel([left, right]);
  assert.deepEqual(model.paths, {});
  assert.equal(model.vendor, undefined);
  assert.deepEqual(model.conflicts.find(c => c.id === "flow").alternatives, [left.paths.flow, right.paths.flow]);
  assert.deepEqual(model.conflicts.find(c => c.id === "vendor").alternatives, [left.vendor, right.vendor]);
  assert.deepEqual(normalizeModel([model, right]), model);
});

test("invalid references, IDs, provenance and confidence are rejected even without explicit views", () => {
  for (const [patch, error] of [
    [{ version: 2 }, /version/],
    [{ entities: [{ ...api, id: "no space" }] }, /invalid ID/],
    [{ entities: [{ ...api, kind: "custom" }] }, /kind/],
    [{ entities: [{ ...api, parent: "api" }] }, /cycle/],
    [{ entities: [{ ...api, kind: "instance", instanceOf: "other" }] }, /unknown entity/],
    [{ entities: [{ ...api, sources: [{ file: "a", line: 0 }] }] }, /sources/],
    [{ relationships: [{ ...writes, id: "api" }] }, /duplicate/],
    [{ relationships: [{ ...writes, to: "other" }] }, /unknown entity/],
    [{ relationships: [{ ...writes, confidence: 1.01 }] }, /confidence/],
    [{ relationships: [{ ...writes, status: "likely" }] }, /status/],
    [{ paths: { path: ["api", "missing"] } }, /unknown entity/],
    [{ evidence: { key: "invalid" } }, /array/],
  ]) assert.throws(() => normalizeModel({ version: 1, entities: [api, log], ...patch }), error);
});
