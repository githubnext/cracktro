import { test } from "node:test";
import assert from "node:assert/strict";
import V from "./viz.js";

const scene = (...marks) => ({ width: 80, height: 60, summary: "Trial locations", marks });
const a = { kind: "circle", id: "a", x: 10, y: 10, r: 5, group: "sample" };
const b = { kind: "polygon", id: "b", points: [[0,0],[0,20],[20,20]], group: "sample" };
const c = { kind: "rect", id: "c", x: 10, y: 5, width: 12, height: 10 };

test("motion follows semantic identities rather than indices and replay has no memory", () => {
  const start = scene(a,b,c);
  const end = scene({ ...b, points: [[10,0],[0,30],[20,20]] }, { ...a, x: 50 }, { ...c, id: "d" });
  const half = V.interpolate(start, end, .5);
  assert.deepEqual(V.select(half, "b")[0].points, [[5,0],[0,25],[20,20]]);
  assert.equal(V.select(half, "a")[0].x, 30);
  assert.equal(V.select(half, "sample").length, 2);
  for (const id of ["c","d"]) assert.equal(V.select(half, id)[0].opacity, .5);
  assert.equal(V.interpolate(start, end, 2), end);
  assert.equal(V.interpolate(start, end, -1), start);
  assert.deepEqual(V.interpolate(start, end, .5), half);
  assert.throws(() => V.interpolate(start, end, NaN));
});

test("hit testing respects paint order, polygon interiors, strokes, empty centers and opacity", () => {
  const layout = scene(a, b, c, { ...a, id: "hidden", opacity: 0 });
  assert.equal(V.hitTest(layout, 5, 15, 0).id, "b");
  assert.equal(V.hitTest(layout, 12, 9, 0).id, "c");
  assert.equal(V.hitTest(layout, 9, 7, 0).id, "a");
  assert.equal(V.hitTest(scene({ ...a, fill: "none" }), 10, 10), undefined);
  assert.equal(V.hitTest(scene({ ...c, fill: "none" }), 16, 10), undefined);
  assert.equal(V.hitTest(scene({ ...b, kind: "polyline" }), 5, 15, 0), undefined);
  const line = { kind: "line", id: "line", x1: 4, y1: 7, x2: 30, y2: 7, strokeWidth: 4 };
  assert.equal(V.hitTest(scene(line), 11, 9, 0), line);
  assert.equal(V.hitTest(scene(line), 41, 7), undefined);
  assert.equal(V.hitTest(scene({ ...line, stroke: "none" }), 8, 7), undefined);
  assert.equal(V.hitTest(scene({ ...a, fill: "none" }), 15, 10, 0), undefined);
  assert.equal(V.hitTest(scene({ ...a, stroke: "red", strokeWidth: 2 }), 16, 10, 0).id, "a");
});

test("malformed scenes fail before SVG creation and unknown engines cannot choose scripts", async () => {
  assert.throws(() => V.svg(scene(a,a)), /duplicate/);
  for (const bad of [{ ...a, kind: "script" }, { ...a, fill: "url(https://example.org)" }, { ...b, points: [[10,Infinity]] },
    { ...a, x: NaN }, { ...a, r: -1 }, { ...a, opacity: 2 }, { ...a, angles: [Infinity] },
    { ...b, angles: [1] }, { ...b, pointIds: ["a", "a", "c"] }]) assert.throws(() => V.validate(scene(bad)));
  for (const engine of ["../field", "constructor", "toString", "viz.js"]) await assert.rejects(V.compute(engine, {}), /Unknown/);
  await assert.rejects(V.compute("plot", {}, { signal: AbortSignal.abort() }), { name: "AbortError" });
});

test("hexadecimal paints accept RGB or RGBA in short or long form only", () => {
  for (const key of ["fill", "stroke"]) {
    for (const value of ["#aBc", "#ABC4", "#1a2b3c", "#1a2b3c80"])
      V.validate(scene({ ...a, [key]: value }));
    for (const value of ["#12345", "#1234567"])
      assert.throws(() => V.validate(scene({ ...a, [key]: value })), /Invalid SVG paint/);
  }
});
