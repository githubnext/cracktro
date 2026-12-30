import assert from "node:assert/strict";
import { test } from "node:test";
import { inspect } from "../diagram/index.mjs";
import { normalizeModel } from "./model.mjs";
import { projectView } from "./projection.mjs";

const sources = [{ file: "catalog.dsl", line: 5 }];
const evidence = { kind: "issue", title: "Search request", first: 1, lines: ["Find a book"], href: "https://github.com/a/b/issues/1" };
const raw = {
  version: 1,
  entities: [
    { id: "reader", kind: "person", label: "Reader" },
    { id: "catalog", kind: "system", label: "Catalog", evidence, sources },
    { id: "library", kind: "system", label: "Library" },
    { id: "api", kind: "container", parent: "catalog", label: "API", technology: "Node", icon: "infra.server" },
    { id: "search", kind: "component", parent: "api", label: "Search" },
    { id: "match", kind: "code", parent: "search", label: "match()" },
    { id: "host", kind: "deploymentNode", label: "Host" },
    { id: "server", kind: "instance", label: "Server", parent: "host", instanceOf: "api" },
    { id: "other", kind: "instance", label: "Other", parent: "host", instanceOf: "library" },
  ],
  relationships: [
    { id: "find", from: "reader", to: "catalog", label: "Find", kind: "request", status: "observed", confidence: 1, sources },
    { id: "answer", from: "catalog", to: "reader", label: "Result", kind: "response", status: "inferred", confidence: .6 },
  ],
};

// Expected v1 data, independent of the layout engine's floating-point output.
const reader = { id: "reader", label: "Reader", role: "actor", icon: "person", sublabel: "person", source: { kind: "person", sources: [] } };
const catalog = { id: "catalog", label: "Catalog", role: "service", icon: "infra.service", sublabel: "system", source: { kind: "system", sources }, evidence };
const library = { id: "library", label: "Library", role: "service", icon: "infra.service", sublabel: "system", source: { kind: "system", sources: [] } };
const find = { id: "find", label: "Find", type: "request", from: "reader", to: "catalog",
  source: { kind: "request", sources, status: "observed", confidence: 1 } };
const answer = { id: "answer", label: "Result (inferred)", type: "response", from: "catalog", to: "reader",
  source: { kind: "response", sources: [], status: "inferred", confidence: .6 } };
const system = { id: "catalog", label: "Catalog", role: "boundary", source: { kind: "system", sources }, evidence };
const api = { id: "api", label: "API", parent: "catalog", role: "boundary", source: { kind: "container", sources: [], parent: "catalog" } };
const search = { id: "search", label: "Search", parent: "api", role: "boundary", source: { kind: "component", sources: [], parent: "api" } };
const goldens = {
  landscape: { nodes: [catalog, library, reader], boundaries: [], edges: [find] },
  context: { nodes: [catalog, reader], boundaries: [], edges: [find] },
  container: { nodes: [{ ...api, role: "service", icon: "infra.server", sublabel: "container · Node" }], boundaries: [system], edges: [] },
  component: { nodes: [{ ...search, role: "module", icon: "package", sublabel: "component" }], boundaries: [api, system], edges: [] },
  code: { nodes: [{ id: "match", label: "match()", parent: "search", role: "module", icon: "dev.code", sublabel: "code",
    source: { kind: "code", sources: [], parent: "search" } }], boundaries: [search, api, system], edges: [] },
  dynamic: { participants: [reader, catalog], messages: [find, answer] },
  deployment: {
    nodes: [{ id: "server", label: "Server", parent: "host", role: "service", icon: "infra.server", sublabel: "instance · API",
      source: { kind: "instance", sources: [], parent: "host", instanceOf: "api" } }],
    boundaries: [{ id: "host", label: "Host", role: "boundary", source: { kind: "deploymentNode", sources: [] } }], edges: [],
  },
};
const model = normalizeModel({ ...raw, views: Object.keys(goldens).map(kind => ({
  id: `v:${kind}`, title: `A ${kind} view`, kind, ...["context", "deployment"].includes(kind) && { scope: "catalog" },
  relationships: kind === "dynamic" ? ["find", "answer"] : ["landscape", "context"].includes(kind) ? ["find"] : [],
})) });

for (const [kind, expected] of Object.entries(goldens)) test(`${kind} projects to native diagram v1`, () => {
  const spec = projectView(model, `v:${kind}`);
  assert.deepEqual(spec, { version: 1, title: `A ${kind} view`, ...kind === "dynamic"
    ? { family: "sequence" } : { family: "architecture", options: {} }, ...expected });
  assert.deepEqual(inspect(spec).diagnostics, []);
});

test("defaults stay static; dependencies never become calls or appear at an unrelated level", () => {
  const relationships = [{ ...raw.relationships[0], kind: "dependency", status: "hypothesized", confidence: 0 }];
  const defaults = normalizeModel({ ...raw, relationships });
  assert.equal(defaults.views.length, 6);
  assert.deepEqual(projectView(defaults, "code").edges, []);
  assert.equal(projectView(defaults, "context").edges[0].label, "Find (hypothesized)");
  const view = { id: "flow", kind: "dynamic", title: "Flow" };
  for (const v of [view, { ...view, relationships: ["find"] }]) {
    const partial = normalizeModel({ ...raw, relationships, views: [v] });
    assert.throws(() => projectView(partial, "flow"), /ordered interactions/);
  }
});

test("ordered dynamic-only steps neither create static edges nor pull in external collaborators", () => {
  const relationships = raw.relationships.map(r => ({ ...r, dynamicOnly: true }));
  const full = normalizeModel({ ...raw, relationships, views: [
    { id: "all", kind: "landscape", title: "Landscape" },
    { id: "one", kind: "context", title: "Context", scope: "catalog" },
    { id: "live", kind: "dynamic", title: "Exchange", relationships: ["find", "answer"] },
  ] });
  assert.deepEqual(projectView(full, "all").edges, []);
  assert.deepEqual(projectView(full, "one").nodes.map(n => n.id), ["catalog"]);
  assert.deepEqual(projectView(full, "live").messages.map(m => m.id), ["find", "answer"]);
  const conflicting = normalizeModel([raw, { version: 1, relationships }]);
  assert.throws(() => projectView(conflicting, "context"), /conflicting relationship/);
});
