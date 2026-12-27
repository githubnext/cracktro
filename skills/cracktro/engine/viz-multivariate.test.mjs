import assert from "node:assert/strict";
import { test } from "node:test";
import viz from "./viz.js";
import multivariate from "./viz-multivariate.js";

const { layout, project, invert } = multivariate;
const data = {
  axes: [{ id: "wait", label: "Wait (s)", domain: [100, 0] }, "change", "load"],
  rows: [
    { id: "A", values: { wait: 100, change: -2, load: 50 } },
    { id: "B", values: { wait: 25, change: 0, load: 0 } },
    { id: "C", values: { wait: 0, change: 6, load: 100 } },
  ],
};
const views = ["parallel", "matrix", "glyphs"];
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test("parallel coordinates brush raw values inclusively, then use the original scales in display order", () => {
  const config = { ...data, order: ["change", "load", "wait"], filters: { change: [-2, 0], wait: [0, 25] } };
  const original = structuredClone(config);
  const scene = layout(config);
  assert.deepEqual(config, original);
  assert.deepEqual(scene.axes.map(a => a.domain), [[-2, 6], [0, 100], [100, 0]]);
  assert.deepEqual(scene.rows.map(row => row.id), ["B"]);
  assert.deepEqual(scene.rows[0].values, [0, 0, 25]);
  assert.deepEqual(scene.rows[0].normalized, [.25, 0, .75]);
  assert.match(scene.summary, /Filters: change -2 to 0, Wait \(s\) 0 to 25/);
  const [bottom, top] = scene.yRange;
  assert.ok(bottom > top);
  const line = scene.marks.find(m => m.kind === "polyline");
  assert.equal(line.group, "B");
  assert.deepEqual(line.points.map(p => p[0]), scene.axes.map(a => a.x));
  assert.ok(line.points[0][0] < line.points[1][0] && line.points[1][0] < line.points[2][0]);
  close(line.points[0][1], bottom * .75 + top * .25);
  close(line.points[1][1], bottom);
  close(line.points[2][1], bottom * .25 + top * .75);
  line.points.forEach(([, y], i) => close(invert(scene.axes[i], y, scene.yRange), scene.rows[0].values[i]));
  const all = layout({ ...data, order: config.order });
  assert.deepEqual(scene.marks, all.marks.filter(m => !m.group || m.group === "B"));
});

test("each off-diagonal matrix panel projects every row with the column X and row Y scales", () => {
  const { marks, axes, rows } = layout({ ...data, view: "matrix", width: 513, height: 277 });
  const dots = marks.filter(m => m.kind === "circle");
  assert.equal(dots.length, 18);
  for (const x of axes) for (const y of axes) {
    const panel = dots.filter(dot => dot.x >= x.xRange[0] && dot.x <= x.xRange[1] &&
      dot.y >= y.yRange[1] && dot.y <= y.yRange[0]);
    assert.deepEqual(panel.map(p => p.group), x === y ? [] : rows.map(row => row.id));
    for (const dot of panel) {
      const { values } = data.rows.find(row => row.id === dot.group);
      close(invert(x, dot.x, x.xRange), values[x.id]);
      close(invert(y, dot.y, y.yRange), values[y.id]);
      close(project(y, values[y.id], y.yRange), dot.y);
    }
  }
});

test("star vertices run clockwise from the top and preserve collapsed profiles", () => {
  const scene = layout({
    view: "glyphs", axes: ["a", "b", "c", "d"].map(id => ({ id, domain: [0, 8] })),
    rows: [
      { id: "cardinal", values: { a: 8, b: 4, c: 2, d: 6 } },
      { id: "zero", values: { a: 0, b: 0, c: 0, d: 0 } },
    ],
  });
  const [shape, zero] = scene.marks.filter(m => m.kind === "polygon");
  const [x, y] = scene.rows[0].center, r = scene.radius;
  const expected = [[x, y - r], [x + r / 2, y], [x, y + r / 4], [x - .75 * r, y]];
  shape.points.forEach(([u, v], i) => {
    close(u, expected[i][0]);
    close(v, expected[i][1]);
    close(invert(scene.axes[i], Math.hypot(u - x, v - y), [0, r]), scene.rows[0].values[i]);
  });
  for (const point of zero.points) assert.deepEqual(point, scene.rows[1].center);
  assert.ok(scene.marks.some(m => m.group === "zero" && m.kind === "circle" && m.r > 0));
});

test("constant columns center; projection and inversion support fractional, reversed and extrapolated ranges", () => {
  const { axes, rows } = layout({ ...data, rows: [data.rows[1]] });
  assert.deepEqual(rows[0].normalized, [.75, .5, .5]);
  close(invert(axes[1], .5), 0);
  close(invert(axes[2], .5), 0);
  const axis = { domain: [3.75, -2.125] };
  for (const v of [3.75, Math.PI, -1.25, -2.125, 4.875]) {
    close(invert(axis, project(axis, v)), v);
    close(invert(axis, project(axis, v, [243.1, -7]), [243.1, -7]), v);
  }
  assert.throws(() => invert(axis, 0, [5, 5]), /range/);
  assert.throws(() => project(axis, NaN), /finite/);
});

test("reordered connector vertices travel with their own axis dots and compound row names are selectable", () => {
  const scene = layout(data), after = layout({ ...data, order: ["wait", "load", "change"] });
  for (const t of [.25, .5, .75]) {
    const frame = viz.interpolate(scene, after, t);
    const [line] = viz.select(frame, { id: viz.id("profile", "C") });
    line.pointIds.forEach((key, i) => {
      const [dot] = viz.select(frame, { id: viz.id("value", "C", key) });
      assert.deepEqual(line.points[i], [dot.x, dot.y]);
    });
  }
  const key = viz.id("profile", "A");
  const input = { axes: ["x", "y"], rows: [{ id: "A", values: { x: 0, y: 1 } }, { id: key, values: { x: 1, y: 0 } }] };
  assert.equal(viz.select(layout(input), { group: key }).length, 3);
  const filtered = layout({ ...input, filters: { x: [0, 0] } });
  assert.deepEqual(viz.select(filtered, { group: key }), []);
  assert.equal(viz.select(filtered, { id: key })[0].group, "A");
});

test("brushing a rendered value includes the dot without widening literal filters", () => {
  const input = { axes: [{ id: "ms", domain: [0, 100] }, { id: "cost", domain: [0, 10] }, "jobs"],
    rows: [{ id: "B", values: { ms: 56, cost: 6, jobs: 40 } }, { id: "C", values: { ms: 70, cost: 3, jobs: 80 } }] };
  const parallel = layout(input), pairs = layout({ ...input, view: "matrix" });
  const lower = invert(parallel.axes[0], viz.select(parallel, viz.id("value", "B", "ms"))[0].y, parallel.yRange);
  const upper = invert(pairs.axes[1], viz.select(pairs, viz.id("pair", "C", "ms", "cost"))[0].y, pairs.axes[1].yRange);
  const ids = filters => layout({ ...input, filters }).rows.map(row => row.id);
  assert.deepEqual(ids({ ms: [lower, 100] }), ["B", "C"]);
  assert.deepEqual(ids({ cost: [0, upper] }), ["C"]);
  assert.deepEqual(ids({ ms: [56.00000000000001, 56.00000000000001] }), []);
});

test("finite JSON marks have bounded geometry, labels and stable identities across reordering and projection", () => {
  for (const view of views) {
    const scene = viz.validate(layout({ ...data, view, width: 1, height: 2 }));
    const next = viz.validate(layout({ ...data, view, rows: [...data.rows].reverse(), order: ["load", "wait", "change"] }));
    assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
    const byId = new Map(next.marks.map(mark => [mark.id, mark]));
    assert.equal(byId.size, scene.marks.length);
    const inside = (x, y) => assert.ok(x >= 0 && x <= scene.width && y >= 0 && y <= scene.height);
    for (const m of scene.marks) {
      assert.ok(m.label && byId.has(m.id));
      if (m.kind === "circle") {
        assert.equal(byId.get(m.id).label, m.label);
        inside(m.x - m.r, m.y - m.r);
        inside(m.x + m.r, m.y + m.r);
      } else if (m.kind === "line") {
        inside(m.x1, m.y1);
        inside(m.x2, m.y2);
      } else if (m.points) {
        for (const p of m.points) inside(...p);
      } else {
        inside(m.x, m.y);
        if (m.kind === "rect") inside(m.x + m.width, m.y + m.height);
      }
    }
    const empty = layout({ ...data, view, filters: { wait: [7, 7] } });
    assert.match(empty.summary, /0 of 3/);
    assert.deepEqual(empty.rows, []);
    assert.ok(!empty.marks.some(m => m.group));
  }
  const anchors = view => viz.select(layout({ ...data, view }), "B").filter(m => m.kind === "circle").map(m => m.id);
  assert.deepEqual(anchors("parallel"), anchors("glyphs"));
});

test("high-dimensional brushing precedes the mark budget and respects unusual field names", () => {
  const axes = [...Array.from({ length: 63 }, (_, i) => `d:${i}`), "__proto__"];
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: `row:${i}`, values: Object.fromEntries(axes.map(id => [id, i])),
  }));
  const input = { axes, rows, view: "matrix" };
  assert.throws(() => layout(input), /mark count/);
  const scene = layout({ ...input, filters: { ["__proto__"]: [6, 6] } });
  assert.deepEqual(scene.rows.map(row => row.id), ["row:6"]);
  assert.equal(scene.marks.filter(m => m.kind === "circle").length, 64 * 63);
  assert.throws(() => layout({ axes: [...axes, "extra"], rows }), /axis count/);
  assert.throws(() => layout({ ...data, rows: Array(10_001) }), /row count/);
});

test("reject invalid fields, filters, domains and values even for rows outside the selection", () => {
  const bad = (patch, expected) => assert.throws(() => layout({ ...data, ...patch }), expected);
  bad({ view: "unknown" }, /view/);
  bad({ view: "glyphs", axes: ["wait", "load"] }, /axis count/);
  bad({ axes: ["wait", "wait"] }, /Duplicate axis/);
  bad({ rows: [] }, /row count/);
  bad({ rows: [data.rows[0], data.rows[0]] }, /Duplicate row/);
  bad({ order: ["wait", "load", "load"] }, /order/);
  bad({ order: ["wait", "load", "other"] }, /order/);
  bad({ filters: { other: [0, 1] } }, /filter axis/);
  for (const wait of [[0], [1, 0], [NaN, 0], [0, Infinity]]) bad({ filters: { wait } }, /bounds/);
  for (const domain of [[0, 0], [0, 99], [-1e308, 1e308]])
    bad({ filters: { wait: [0, 0] }, axes: [{ id: "wait", domain }, "load"] }, /domain/);
  for (const load of [null, "1", NaN, Infinity, undefined])
    bad({ filters: { wait: [0, 0] }, rows: [{ id: "A", values: { wait: 1, change: 2, load } }] }, /finite/);
});
