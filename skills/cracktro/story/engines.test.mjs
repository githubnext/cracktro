import assert from "node:assert/strict";
import { test } from "node:test";
import { engineGate, engineRecordErrors, scanSource } from "./engines.mjs";

const marks = n => Array.from({ length: n }, (_, i) => `s("rect", { x: ${i} })`).join(", ");

test("scan finds engines through the token stream, ignoring comments and strings", () => {
  const source = `// CracktroViz.story is only mentioned here
    const label = "CracktroDiagram.layout";
    window.CracktroDeck.slide({ id: "a", build({ s, h }) {
      const scene = CracktroViz.story({ engine: "plot" });
      return { el: h("div"), graph: { signals: { load: 600 }, shader: { host: el, shader: "flow" } } };
    } });`;
  assert.deepEqual(scanSource(source), { engines: ["animation-graph", "viz", "shaders"], svg: 0 });
  assert.deepEqual(scanSource(`CracktroD3.story({ host, states, draw });`).engines, ["viz"]);
  assert.deepEqual(scanSource(`return { graph: { soundtrack: false } };`).engines, []);
  assert.deepEqual(scanSource(`return { graph: { soundtrack: { press } }, sims: { a: { model } } };`).engines, ["sim"]);
  for (const cad of ["cad: { parts }", "cad", "host, cad"])
    assert.deepEqual(scanSource(`return { graph: { signals: { open: 400 }, scene3D: { ${cad} } } };`).engines, ["animation-graph", "3d", "cad"]);
});

test("scan finds a scene3D cad key in any property order, only at its own depth", () => {
  const engines = scene => scanSource(`return { graph: { signals: { open: 400 }, scene3D: ${scene} } };`).engines;
  for (const scene of [
    "{ options: { maxRenderSize: 1024 }, cad: model }",
    "{ host, options: { passes: [f({ a: 1 }), { b: 2 }] }, cad }",
    '{ options: { a: "}", b: `} ${{ c: "}" }.c}` /* } */ }, "cad": model }',
  ]) assert.deepEqual(engines(scene), ["animation-graph", "3d", "cad"], scene);
  for (const scene of [
    "{ options: { cad: 1 } }",
    "{ objects: [a, cad], options: f(b, cad) }",
    '{ objects, label: "cad", /* cad: model, */ host: cad }',
    "{ objects: [] }, soundtrack: { cad: 1 }, cad: 1",
  ]) assert.deepEqual(engines(scene), ["animation-graph", "3d"], scene);
});

test("scan counts kit SVG, createElementNS and Canvas call sites but not methods named s", () => {
  const source = `${marks(3)}; document.createElementNS(ns, "g"); ctx.moveTo(0, 0); ctx.lineTo(1, 1); ctx.arc(0, 0, 1, 0, 6);
    helper.s("rect"); const s2 = "s(\\"rect\\")";`;
  assert.equal(scanSource(source).svg, 7);
});

test("gate passes engines or icons-plus-small drawings and requires a reasoned decision otherwise", () => {
  assert.equal(engineGate(scanSource(`CracktroDiagram.render(spec); ${marks(30)}`), undefined).ok, true);
  assert.equal(engineGate(scanSource(marks(19)), undefined).ok, true);
  const heavy = scanSource(`icon: "ci.runner", ${marks(20)}`);
  assert.match(engineGate(heavy, undefined).message, /icons; 20 hand-drawn primitives \(budget 20\) and no dossier engines record/);
  assert.match(engineGate(heavy, { considered: ["viz"], reason: "Bespoke." }).message, /fewer than two engines considered/);
  assert.match(engineGate(heavy, { considered: ["viz", "sketch"], reason: "TODO: decide" }).message, /engines\.reason/);
  assert.equal(engineGate(heavy, { considered: ["viz", "sketch"], reason: "Counted glyph grid." }).ok, true);
});

test("dossier engine records use runtime engine IDs and defer TODO placeholders until publication", () => {
  assert.deepEqual(engineRecordErrors(undefined), []);
  assert.deepEqual(engineRecordErrors({ considered: ["viz", "3d"], reason: "TODO: pick" }), []);
  assert.equal(engineRecordErrors({ considered: ["viz"], reason: "TODO: pick" }, { publish: true }).length, 1);
  assert.match(engineRecordErrors({ considered: ["svg"], reason: "x" })[0], /distinct runtime engines/);
  assert.match(engineRecordErrors({ considered: ["viz", "viz"], reason: "x" })[0], /distinct runtime engines/);
});
