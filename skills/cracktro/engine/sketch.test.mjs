import test from "node:test";
import assert from "node:assert/strict";
import { engineFiles, syncOptionalScripts } from "../scaffold.mjs";
import { CracktroSketch as S } from "./sketch.js";
import { route } from "../diagram/geometry.mjs";

test("only sketch decks receive the module and its dependencies, before the deck scripts", () => {
  const source = `({graph: {sketch: {host, shapes}}})`;
  assert.ok(!engineFiles(`({graph:{signals:{sketch:400}}})`).includes("sketch.js"));
  const files = engineFiles(source);
  assert.ok(files.includes("sketch-geometry.js") && files.includes("sketch-prediction.js"));
  assert.ok(!files.includes("cracktro3d.js") && !files.includes("diagram.js"));
  const html = '<script type="module" src="./runtime.js"></script>\n<script type="module" src="./deck.js"></script>';
  const once = syncOptionalScripts(html, ["sketch"]);
  assert.equal(syncOptionalScripts(once, ["sketch"]), once);
  assert.match(once, /type="module" src="\.\/sketch.js".*?\n.*deck.js/);
});

test("chart samples and diagram routes remain exact regardless of ink", () => {
  const points = Object.freeze([[.1, Math.PI], [12.000000001, 2 / 3]]);
  const mark = S.fromMark({ id: "flow", kind: "polyline", points }, { roughness: 2 });
  assert.equal(mark.points, points);
  const { d } = S.geometry(mark);
  assert.equal(d, `M0.1 ${Math.PI}L12.000000001 ${2 / 3}`);
  const wire = "M1 2C20 5 10 12 18 6";
  const parts = route(wire, [10, 12], [18, 6]);
  assert.equal(S.geometry(S.connector({ id: "route", parts })).d, wire);
  assert.throws(() => S.fromMark({ kind: "text" }), /native/);
});

test("pen lifts hold a finished stroke and distributing/regrouping retains source and keys", () => {
  assert.deepEqual(S.sequence(.25, [1, 2], 1), [1, 0]);
  assert.deepEqual(S.sequence(.45, [1, 2], 1), [1, 0]);
  assert.deepEqual(S.sequence(.75, [1, 2], 1), [1, .5]);
  assert.throws(() => S.sequence(1, [0]), RangeError);
  const copies = S.distribute({ id: "pin", transform: "scale(2)" }, [[2, 0], [4, 6]], "--spread");
  const at = t => copies.map(c => [c.id, c.transform({ values: { "--spread": t } })]);
  const start = at(0);
  assert.deepEqual(at(.5)[1], ["pin.1", "translate(2 3) scale(2)"]);
  assert.deepEqual(at(0), start);
  assert.throws(() => at(undefined), /spread/);
});
