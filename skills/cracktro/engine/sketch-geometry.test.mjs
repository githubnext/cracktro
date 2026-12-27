import assert from "node:assert/strict";
import { test } from "node:test";
import { brushes, geometry } from "./sketch-geometry.js";

const line = { id: "wind", seed: 27, kind: "line", points: [[0, 0], [180, 0]] };
const rect = { kind: "rect", x: 10, y: 20, width: 80, height: 40 };

test("zero roughness draws the original path once, even with broken or pressure brushes", () => {
  const d = "m.1 -2e-2h10v2q5 8 10 0t10 0C40 1 50 1 60 0s20 4 30 1a5 5 0 0110 0z";
  for (const spec of [
    line, rect, { kind: "ellipse", cx: 100, cy: 10, rx: 7, ry: 6 },
    { kind: "polyline", points: [[1, 2], [3, 4], [5, 6]], closed: true },
    { kind: "curve", points: [[1, 2], [3, 4], [5, 6]] },
    { kind: "curve", points: [[1, 2], [3, 4], [5, 6], [8, 10]] },
    { ...line, kind: "arrow" }, { kind: "path", d },
  ]) {
    const rough = geometry(spec);
    assert.ok(rough.strokes.length);
    for (const brush of Object.keys(brushes)) {
      const clean = geometry({ ...spec, roughness: 0, brush, seed: "other", weight: 2.3 });
      assert.equal(clean.d, rough.d);
      assert.equal(clean.strokes.length, 1);
      assert.equal(clean.strokes[0].d, clean.d);
      assert.equal(clean.strokes[0].width, 2.3);
    }
  }
  assert.equal(geometry({ kind: "path", d }).d, d);
  assert.match(geometry({ ...line, kind: "arrow" }).d, /^M0 0L180 0M.*L180 0$/);
});

test("mark identity, not call order or shading, determines the bow and repeated passes", () => {
  const { d, strokes } = geometry(line);
  assert.equal(strokes.length, 2);
  assert.notEqual(strokes[0].d, strokes[1].d);
  assert.match(strokes[0].d, /^M-.*Q/);
  for (const change of [{ id: "other" }, { seed: 28 }]) {
    const next = geometry({ ...line, ...change });
    assert.equal(next.d, d);
    assert.notDeepEqual(next.strokes, strokes);
  }
  assert.deepEqual(geometry(structuredClone(line)).strokes, strokes);
  assert.deepEqual(geometry({ ...rect, fill: "stipple" }).strokes.filter(s => s.role === "stroke"), geometry(rect).strokes);
  const chalk = geometry({ ...line, brush: "chalk" });
  assert.ok(chalk.strokes.every(s => s.d.split("M").length > 4));
});

test("pressure bands follow drawing order across pen lifts, taper and stay bounded", () => {
  const { strokes } = geometry({ kind: "path", d: "M0 0L90 0M110 0L200 0", brush: "ink", pressure: 0 });
  const starts = strokes.map(s => parseFloat(s.d.slice(1)));
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  assert.ok(starts.at(-1) > 150);
  assert.ok(strokes.length <= 9);
  assert.ok(strokes[0].width < strokes[4].width && strokes.at(-1).width < strokes[4].width);
  const pressure = geometry({ ...line, brush: "ink", taper: 0 });
  assert.ok(new Set(pressure.strokes.map(s => s.width)).size > 1);
});

test("closed textures precede the outline; hatch scanlines stay out of counter-wound holes", () => {
  const shape = { kind: "path", d: "M0 0H100V100H0Z M30 30V70H70V30Z", spacing: 20, angle: 0, roughness: 0 };
  const hatch = geometry({ ...shape, fill: "hatch" }).strokes[0];
  assert.match(hatch.d, /M0 50L30 50M70 50L100 50/);
  for (const fill of ["hatch", "crosshatch", "stipple", "solid", "scribble", "irregular"]) {
    const spec = { ...shape, fill, fillColor: "var(--accent)", fillOpacity: .6 };
    const { strokes } = geometry(spec);
    assert.deepEqual(strokes, geometry({ ...spec, seed: 77 }).strokes);
    assert.equal(strokes.at(-1).role, "stroke");
    assert.equal(strokes.length, fill === "crosshatch" ? 3 : 2);
    assert.equal(strokes[0].role, "fill");
    assert.equal(strokes[0].color, spec.fillColor);
    assert.equal(strokes[0].opacity, .6);
    if (fill === "solid") assert.equal(strokes[0].d, shape.d);
  }
  const ellipse = geometry({ kind: "ellipse", cx: 12, cy: 8, rx: 8, ry: 4, spacing: 8, angle: 0, fill: "hatch", roughness: 0 });
  assert.equal(ellipse.strokes[0].d, "M4 8L20 8");
});

test("reject bad data and bound dense textures and oversized paths", () => {
  assert.throws(() => geometry({ ...line, fill: "hatch" }), /closed/);
  assert.throws(() => geometry({ ...rect, height: NaN }), /finite/);
  assert.throws(() => geometry({ ...line, brush: "toString" }), /brush/);
  assert.throws(() => geometry({ kind: "path", d: "M0 0Q50" }), /SVG/);
  assert.throws(() => geometry({ kind: "path", d: "M0 0" + "l1 0".repeat(4096) }), /samples/);
  const dense = geometry({ ...rect, width: 100000, height: 100000, fill: "stipple", spacing: .01 });
  assert.ok(dense.strokes[0].d.match(/M/g).length <= 2048);
});
