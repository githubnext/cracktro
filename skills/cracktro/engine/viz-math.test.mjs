import assert from "node:assert/strict";
import { test } from "node:test";
import V from "./viz.js";
import { layout } from "./viz-math.js";

const box = { width: 400, height: 400, xDomain: [-2, 2], yDomain: [-2, 2], axes: false };
const draw = (plot, options) => layout({ ...box, plots: [{ id: "a", ...plot }], ...options });
const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);

function checkScene(scene) {
  V.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  for (const m of scene.marks) {
    assert.ok(m.label);
    const points = m.kind === "line" ? [[m.x1, m.y1], [m.x2, m.y2]] : m.points ?? [[m.x, m.y]];
    for (const [x, y] of points) {
      assert.ok(x >= 0 && x <= scene.width, `x=${x}`);
      assert.ok(y >= 0 && y <= scene.height, `y=${y}`);
    }
  }
}

test("composition evaluates inner first; a tighter chord tolerance refines curved portions", () => {
  const square = draw({ kind: "function", f: ["compose", ["pow", "x", 2], ["+", "x", 1]], domain: [-2, 0] });
  const path = square.marks[0].points;
  assert.deepEqual(path[0], [0, 100]);
  assert.deepEqual(path.at(-1), [200, 100]);
  assert.ok(path.some(([x, y]) => x === 100 && y === 200));
  const circle = { kind: "parametric", domain: [0, 2 * Math.PI], x: ["cos", "t"], y: ["sin", "t"] };
  const loose = draw(circle, { tolerance: 2 }), fine = draw(circle, { tolerance: .1 });
  assert.ok(fine.results[0].samples > loose.results[0].samples);
  const points = fine.marks[0].points;
  for (const [i, [x, y]] of points.entries()) {
    near(Math.hypot(x - 200, y - 200), 100);
    if (i) {
      const [u, v] = points[i - 1];
      near(Math.hypot((x + u) / 2 - 200, (y + v) / 2 - 200), 100, .1);
    }
  }
  const limited = draw(circle, { tolerance: .1, maxDepth: 0 });
  assert.ok(limited.results[0].gaps > 0);
  assert.deepEqual(limited.marks, []);
});

test("periodic functions retain their cycles on both the initial and bisected quarter grids", () => {
  for (const cycles of [32, 64]) {
    const scene = draw({ kind: "function", f: ["sin", ["*", cycles, "x"]] }, { xDomain: [0, 2 * Math.PI] });
    const ys = scene.marks[0].points.map(p => p[1]);
    assert.equal(ys.filter((y, i) => y < ys[i - 1] && y < ys[i + 1]).length, cycles);
    near(Math.min(...ys), 100);
    near(Math.max(...ys), 300);
  }
});

test("undefined samples and unresolved poles between samples never connect opposite branches", () => {
  for (const pole of [0, .13]) {
    const f = ["/", 1, ["-", "x", pole]];
    const scene = draw({ kind: "function", f });
    checkScene(scene);
    assert.equal(scene.marks.length, 2);
    assert.ok(scene.results[0].gaps > 0);
    assert.ok(scene.marks[0].points.every(([x]) => x < 200 + 100 * pole));
    assert.ok(scene.marks[1].points.every(([x]) => x > 200 + 100 * pole));
    assert.throws(() => draw({ kind: "integral", f }), /undefined or unresolved/);
  }
  const hole = draw({ kind: "function", f: ["compose", 1, ["/", 1, "x"]] });
  assert.equal(hole.marks.length, 2);
  assert.throws(() => draw({ kind: "implicit", f: ["/", 1, "y"] }), /finite/);
});

test("implicit contours use the sampled field, then transform the level set with y up", () => {
  const field = { kind: "implicit", f: ["+", ["pow", "x", 2], ["pow", "y", 2]],
    level: 1, translate: [.25, -.125], resolution: 64 };
  const scene = draw(field);
  checkScene(scene);
  assert.ok(scene.marks.length > 0);
  assert.equal(scene.results[0].segments, scene.marks.length);
  for (const { x1, y1, x2, y2 } of scene.marks) {
    for (const [x, y] of [[x1, y1], [x2, y2]]) {
      near(((x - 225) / 100) ** 2 + ((y - 212.5) / 100) ** 2, 1, .001);
    }
  }
  assert.deepEqual(draw({ kind: "implicit", f: 0 }).marks, []);
});

test("a new implicit branch does not move a stationary branch in other cells", () => {
  const plot = { kind: "implicit", resolution: 4, f: ["*", ["-", "x", .5], ["-", ["+", "x", 1.5], "progress"]] };
  const at = progress => draw(plot, { xDomain: [-1, 1], yDomain: [-1, 1], progress });
  const mid = V.interpolate(at(0), at(1), .5);
  assert.equal(mid.marks.filter(m => m.x1 === 300 && m.x2 === 300 && m.opacity === 1).length, 4);
});

test("derivative marker and signed Simpson integral use input coordinates, not screen pixels", () => {
  const cube = ["pow", "x", 3];
  const scene = layout({ ...box, plots: [
    { id: "area", kind: "integral", f: cube, domain: [-1, .5] },
    { id: "rate", kind: "derivative", f: cube, at: -.5 },
  ] });
  checkScene(scene);
  near(scene.results[0].value, -.234375);
  near(scene.results[1].estimate.value, .75);
  const dot = scene.marks.find(m => m.kind === "circle");
  near(dot.x, 150);
  near(dot.y, 125, 1e-6);
  const area = scene.marks.find(m => m.kind === "polygon");
  assert.deepEqual(area.points[0], [100, 200]);
  assert.deepEqual(area.points.at(-1), [250, 200]);
  const sine = draw({ kind: "integral", f: ["sin", "x"], domain: [0, Math.PI], matrix: [[1, 1], [0, 3]] });
  near(sine.results[0].value, 2);
  checkScene(sine);
  const clipped = draw({ kind: "integral", f: 18, domain: [-3, 3] }, { width: 303.3 });
  checkScene(clipped);
  assert.ok(clipped.marks[0].points.some(([x, y]) => x === clipped.width && y === 0));
  assert.throws(() => draw({ kind: "derivative", f: ["/", 1, "x"], at: 0 }), /finite/);
});

test("numerical estimates respect narrow and translated domains and large finite integrands", () => {
  const slope = (f, at, xDomain) => draw({ kind: "derivative", f, at }, { xDomain }).results[0].estimate.value;
  near(slope(["sin", ["-", "x", 1e6]], 1e6, [999999, 1000001]), 1);
  near(slope(["sqrt", "x"], 5e-7, [1e-7, 1e-6]), .5 / Math.sqrt(5e-7), 1e-6);
  const large = draw({ kind: "integral", f: 1e306 }, { xDomain: [0, 1], yDomain: [0, 1e307] });
  near(large.results[0].value / 1e306, 1);
});

test("progress interpolates the linear map and origin separately with stable keys and no state", () => {
  const config = { plots: [
    { id: "v", kind: "vector", from: [1, 0], value: [1, 1], matrix: [[0, -1], [1, 0]], translate: [.5, -.25] },
    { id: "ring", kind: "circle", center: [0, 0], radius: 1, matrix: [[1, 1], [0, 1]] },
    { id: "height", kind: "function", f: "progress" },
  ] };
  const before = structuredClone(config);
  const [start, mid, end] = [0, .5, 1].map(progress => layout({ ...config, progress }));
  for (const scene of [start, mid, end]) {
    checkScene(scene);
    assert.deepEqual(scene.marks.map(m => m.id), end.marks.map(m => m.id));
  }
  assert.deepEqual(start.results[0].to, [2, 1]);
  assert.deepEqual(mid.results[0].from, [.75, .375]);
  assert.deepEqual(mid.results[0].value, [0, 1]);
  assert.deepEqual(end.results[0].to, [-.5, 1.75]);
  assert.deepEqual(end.results[0].value, [-1, 1]);
  assert.deepEqual(mid.marks.find(m => m.group === "height").points[0], [0, 160]);
  const interpolated = V.interpolate(start, end, .5);
  assert.deepEqual(V.select(interpolated, "v")[0].x2, V.select(mid, "v")[0].x2);
  assert.deepEqual(layout(config), end);
  assert.deepEqual(config, before);
  const zero = draw({ kind: "vector", value: [1, 0], matrix: [[0, 1], [0, 1]] });
  assert.equal(zero.marks[0].kind, "circle");
});

test("construction points survive clipping; parallel, zero-length and disjoint intersections fail", () => {
  const scene = layout({ ...box, plots: [
    { id: "diagonals", kind: "intersection", first: [[-3, 3], [3, -3]], second: [[-3, -3], [3, 3]], translate: [1, 0] },
    { id: "middle", kind: "midpoint", a: [-4, 1], b: [2, 1] },
    { id: "outside", kind: "segment", a: [-5, 0], b: [-4, 0] },
  ] });
  checkScene(scene);
  assert.deepEqual(scene.results[0].point, [1, 0]);
  assert.deepEqual(scene.results[1].point, [-1, 1]);
  assert.ok(!scene.marks.some(m => m.group === "outside"));
  const shared = [.3, .1];
  for (const second of [[[.1, 0], shared], [shared, [.1, 0]]])
    assert.deepEqual(draw({ kind: "intersection", first: [[0, 0], shared], second }).results[0].point, shared);
  for (const second of [[[0, 1], [1, 1]], [[0, 0], [0, 0]], [[2, -1], [2, 1]]])
    assert.throws(() => draw({ kind: "intersection", first: [[0, 0], [1, 0]], second }), /segments/i);
  assert.throws(() => draw({ kind: "circle", center: [0, 0], radius: 0 }), /radius/);
});

test("expressions accept only bounded data tuples with scoped variables and exact arities", () => {
  let deep = "x", wide = "x";
  for (let i = 0; i < 16; i++) deep = ["sin", deep];
  for (let i = 0; i < 6; i++) wide = ["+", wide, wide];
  for (const f of [deep, wide, "x*x", "y", Infinity, x => x, ["constructor", "x"], ["__proto__", "x", "x"],
    ["+", "x"], ["sin", "x", 1], ["compose", "x"], ["pow", 2, 3, 4]])
    assert.throws(() => draw({ kind: "function", f }), /expression|variable/i);
  assert.throws(() => draw({ kind: "parametric", domain: [0, 1], x: "x", y: "t" }), /variable/);
});

test("invalid geometry, unsafe sampling budgets and duplicate identities are rejected", () => {
  const plot = { id: "id", kind: "function", f: "x" };
  for (const config of [{ width: Infinity }, { xDomain: [0, 0] }, { yDomain: [1, -1] }, { tolerance: 0 },
    { maxDepth: 9 }, { progress: 1.01 }, { plots: [] }, { plots: Array(17).fill(plot) }, { plots: [plot, plot] }])
    assert.throws(() => draw(plot, config));
  assert.throws(() => draw({ ...plot, matrix: [[1, 2], [1]] }), /matrix/);
  assert.throws(() => draw({ ...plot, translate: [0, NaN] }), /translate/);
  assert.throws(() => draw({ kind: "implicit", f: "y", resolution: 129 }), /resolution/);
  assert.throws(() => draw({ kind: "implicit", f: ["cos", ["*", 32 * Math.PI, "x"]], resolution: 128 }), /marks/);
});
