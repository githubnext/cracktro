import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectArchitecture } from "./index.mjs";

const evidence = {
  kind: "code", title: "Read the record", lines: ["return db.get(id);"], first: 9,
  href: `https://github.com/example/orders/blob/${"a".repeat(40)}/api.js?plain=1#L9`,
};
const model = {
  version: 1, id: "orders",
  entities: [
    { id: "shop", kind: "system", label: "Shop" },
    { id: "app", kind: "container", parent: "shop", label: "App" },
    { id: "api", kind: "container", parent: "shop", label: "API" },
    { id: "db", kind: "container", parent: "shop", label: "Orders", role: "database" },
  ],
  relationships: [
    { id: "fetch", from: "app", to: "api", label: "Fetch", kind: "request", status: "declared", confidence: 1 },
    { id: "read", from: "api", to: "db", label: "Read", kind: "request", status: "declared", confidence: 1,
      sources: [{ file: "api.js", line: 9 }], evidence },
  ],
  views: [
    { id: "containers", kind: "container", title: "Only the API reads orders", scope: "shop" },
    { id: "lookup", kind: "dynamic", title: "Fetch one order", relationships: ["fetch", "read"] },
  ],
  paths: { lookup: ["app", "api", "db"] },
};
const tour = (...views) => ({ version: 1, model: model.id, views });
const visit = { view: "containers" };

test("a C4 view compiles to the native MSAGL scene with provenance and evidence", () => {
  const { scene, diagnostics } = inspectArchitecture(model, visit);
  assert.deepEqual(diagnostics, []);
  const { format, version, family, title, pages: [page] } = JSON.parse(JSON.stringify(scene));
  const marks = page.marks.map(({ kind, id, box }) => [kind, id,
    box ? [box.x, box.y, box.w, box.h].map(Math.round) : null]);
  assert.deepEqual({ format, version, family, title, engine: page.engine.name, marks }, {
    format: "cracktro-technical", version: 1, family: "architecture", title: "Only the API reads orders",
    engine: "msagl", marks: [
      ["boundary", "shop", [30, 219, 1620, 281]],
      ["edge", "fetch", null],
      ["edge", "read", null],
      ["card", "api", [703, 315, 275, 130]],
      ["card", "app", [85, 315, 275, 130]],
      ["card", "db", [1321, 315, 275, 130]],
    ],
  });
  const read = page.marks.find(m => m.id === "read");
  assert.deepEqual(read.evidence, evidence);
  assert.deepEqual(read.source.sources, [{ file: "api.js", line: 9 }]);
});

test("a tour reuses layout but not story state across guided, sequence and reveal visits", () => {
  const route = tour(
    { ...visit, stops: [{ node: "app" }, { path: "lookup", beam: true }] },
    { view: "lookup", stops: [{ target: "read", beam: true }] },
    { ...visit, steps: [{ reveal: "db", highlight: "read" }] },
    { ...visit, stops: [{ path: ["app", "db"] }] },
  );
  const { scene, diagnostics } = inspectArchitecture(model, { tour: route });
  assert.deepEqual(diagnostics, []);
  const [guided, sequence, reveal, trace] = scene;
  assert.ok(guided.poses[1].camera[2] < guided.pages[0].frame.w);
  assert.deepEqual(guided.poses[2].beam, ["fetch", "read"]);
  assert.ok(guided.poses[2].fractions[1] > 0 && guided.poses[2].fractions[1] < 1);
  assert.equal(sequence.family, "sequence");
  assert.deepEqual(sequence.poses[1].beam, ["read"]);
  const card = s => s.pages[0].marks.find(m => m.kind === "card" && m.id === "api");
  assert.notDeepEqual(card(sequence).box, card(guided).box);
  assert.equal(reveal.pages, guided.pages);
  assert.deepEqual(reveal.poses[0].hidden, ["db"]);
  assert.deepEqual(reveal.poses[1].hidden, []);
  assert.deepEqual(reveal.poses[1].hot, ["read"]);
  assert.deepEqual(trace.poses[1].trace, ["fetch", "read"]);
  assert.equal(route.views[0].stops[1].path, "lookup");
});

test("bad selections and visits return located repairs, never partial scenes", () => {
  for (const selection of [
    null, {}, { view: "missing" }, { ...visit, extra: true }, { ...visit, tour: tour(visit) },
    { tour: { ...tour(visit), version: 2 } }, { tour: { ...tour(visit), model: "another" } },
    { tour: { ...tour(visit), extra: true } }, { tour: tour() },
    ...[
      { extra: true }, { stops: [] }, { steps: [] }, { steps: [{ reveal: "db" }], stops: [{ node: "app" }] },
      { stops: [{ path: "constructor" }] }, { stops: [{ path: ["db", "app"] }] },
      { stops: [{ node: "api", beam: true }] }, { stops: [{ node: "api", extra: 1 }] },
      { steps: [{ reveal: "missing" }] }, { steps: [{ reveal: "db", hide: null }] },
      { stops: Array(4096).fill({ overview: true }) },
    ].map(story => ({ tour: tour(visit, { ...visit, ...story }) })),
  ]) {
    const { scene, diagnostics } = inspectArchitecture(model, selection);
    assert.equal(scene, undefined);
    assert.ok(diagnostics.some(d => d.severity === "error" && d.path && d.repair));
  }
  const { diagnostics } = inspectArchitecture(model, { tour: tour(visit, { ...visit, stops: [{ node: "missing" }] }) });
  assert.equal(diagnostics[0].path, "tour.views[1].stops[0]");
});
