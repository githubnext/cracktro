import assert from "node:assert/strict";
import { test } from "node:test";
import matrix from "./viz-matrix.js";
import viz from "./viz.js";

const { layout } = matrix;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
const cell = (scene, row, column) => scene.cells.find(c => c.row === row && c.column === column);
const mark = (scene, id) => scene.marks.find(m => m.id === id);
const group = (scene, name) => scene.marks.filter(m => m.group === name);

function check(scene) {
  viz.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  const inside = (x, y) => assert.ok(x >= 0 && x <= scene.width && y >= 0 && y <= scene.height, `${x}, ${y}`);
  for (const m of scene.marks) {
    assert.ok(m.id && m.label);
    if (m.points) for (const p of m.points) inside(...p);
    else {
      inside(m.x, m.y);
      if (m.kind === "rect") inside(m.x + m.width, m.y + m.height);
      if (m.kind === "circle") {
        inside(m.x - m.r, m.y - m.r);
        inside(m.x + m.r, m.y + m.r);
      }
    }
  }
}

test("independent permutations move the same keyed values and labels, including missing and measured zero", () => {
  const config = { rows: ["a,b", "a"], columns: ["c", "b,c", "d"], values: [[2, null, -1], [0, 4, -0]] };
  const before = layout(config);
  const after = layout({ ...config, order: { rows: ["a", "a,b"], columns: ["d", "b,c", "c"] } });
  check(before);
  check(after);
  assert.deepEqual(before, layout(config));
  assert.deepEqual(after.cells, before.cells);
  const id = cell(before, "a,b", "c").id;
  const first = mark(before, id), last = mark(after, id);
  assert.ok(last.x > first.x && last.y > first.y);
  const halfway = mark(viz.interpolate(before, after, .5), id);
  close(halfway.x, (first.x + last.x) / 2);
  close(halfway.y, (first.y + last.y) / 2);
  close(last.y + last.height / 2, group(after, "row").find(m => m.text === "a,b").y);
  close(last.x + last.width / 2, group(after, "column").find(m => m.text === "c").x);
  assert.notEqual(mark(before, cell(before, "a", "c").id).fill, mark(before, cell(before, "a,b", "b,c").id).fill);
  assert.ok(group(before, "value").some(m => m.text === "?"));
});

test("sparse storage scales with supplied entries and axes; omissions are zero in clustering", () => {
  const ids = Array.from({ length: 1024 }, (_, i) => `n${i}`);
  const large = layout({ rows: ids, columns: ids, entries: [["n0", "n1023", -3]] });
  assert.equal(large.cells.length, 1);
  assert.equal(group(large, "cell").length, 1);
  assert.equal(large.maxAbs, 3);
  const input = { rows: ["a", "b", "c"], columns: ["x", "y"], order: "cluster" };
  const sparse = layout({ ...input, entries: [["b", "y", 10], ["c", "x"]] });
  const dense = layout({ ...input, values: [[0, 0], [0, 10], [1, 0]] });
  assert.deepEqual(sparse.rowTree, dense.rowTree);
  assert.deepEqual(sparse.columnTree, dense.columnTree);
  assert.deepEqual(sparse.rowOrder, ["a", "c", "b"]);
  assert.deepEqual(layout({ ...input, entries: [] }).rowOrder, input.rows);
});

test("Pearson uses paired components, leaves constant vectors undefined, and respects signed similarity", () => {
  const config = { kind: "correlation", rows: ["up", "down", "orthogonal", "flat"],
    vectors: [[-1e308, 0, 1e308], [3, 2, 1], [1, 0, 1], [7, 7, 7]] };
  const scene = layout(config);
  check(scene);
  assert.equal(cell(scene, "up", "up").value, 1);
  close(cell(scene, "down", "up").value, -1);
  close(cell(scene, "up", "orthogonal").value, 0);
  for (const row of config.rows) assert.equal(cell(scene, row, "flat").value, null);
  assert.match(scene.summary, /7 undefined cells/);
  assert.throws(() => layout({ ...config, order: "cluster" }), /complete data/);
  const offset = [0, 2, 4, 6, 8].map(x => 1e16 + x);
  const equal = layout({ kind: "correlation", vectors: [offset, [0, 1, 2, 3, 4]], order: "cluster" });
  assert.equal(equal.rowTree[0].distance, 0);
  const clustered = layout({ kind: "correlation", values: [[1, -.4, .8], [-.4, 1, 0], [.8, 0, 1]], order: "cluster" });
  assert.deepEqual(clustered.rowOrder, ["1", "3", "2"]);
  close(clustered.rowTree[0].distance, .2);
});

test("Euclidean distances feed size-weighted average linkage and aligned, height-scaled dendrograms", () => {
  const config = { kind: "distance", rows: ["a", "far", "b", "c"], vectors: [[0], [10], [1], [3]], order: "cluster" };
  const scene = layout(config);
  check(scene);
  assert.deepEqual(scene.rowOrder, ["a", "b", "c", "far"]);
  assert.deepEqual(scene.columnOrder, scene.rowOrder);
  assert.deepEqual(scene.columnTree, scene.rowTree);
  assert.deepEqual(scene.rowTree[0], { left: ["a"], right: ["b"], distance: 1 });
  assert.equal(scene.rowTree[1].distance, 2.5);
  close(scene.rowTree[2].distance, (10 + 9 + 7) / 3);
  const branches = group(scene, "branch"), labels = group(scene, "row");
  assert.equal(branches.length, 6);
  const [a, b, , c] = branches[0].points;
  close(a[1], labels[0].y);
  close(c[1], labels[1].y);
  close((a[0] - b[0]) / (a[0] - branches[2].points[1][0]), 3 / 26);
  assert.equal(cell(layout({ kind: "distance", vectors: [[0, 0], [3, 4]] }), "1", "2").value, 5);
});

test("rectangular axes cluster independently; ties and zero distances have finite deterministic geometry", () => {
  const scene = layout({ values: [[0, 5, 20, 6], [11, 16, 31, 17], [1, 6, 21, 7]], order: "cluster" });
  assert.deepEqual(scene.rowOrder, ["1", "3", "2"]);
  assert.deepEqual(scene.columnOrder, ["1", "2", "4", "3"]);
  const tied = layout({ values: [[0], [0], [0]], order: "cluster", width: 2, height: 1 });
  check(tied);
  assert.deepEqual(tied.rowTree[0], { left: ["1"], right: ["2"], distance: 0 });
  assert.deepEqual(tied.columnTree, []);
  assert.equal(tied.maxAbs, 0);
  const rounded = layout({ kind: "distance", rows: [..."abcdefg"], order: "cluster",
    vectors: [[9], [9], [8], [0], [4], [4], [5]] });
  assert.deepEqual(rounded.rowOrder, [..."abcefgd"]);
});

test("moving links remain above an exiting grid and tiny adjacent cells have no phantom stroke", () => {
  const config = { kind: "dependency", rows: ["A", "B"], entries: [["A", "B"]] };
  const grid = layout(config), network = layout({ ...config, view: "network" });
  for (const s of [viz.interpolate(grid, network, .01), viz.interpolate(network, grid, .99)])
    assert.equal(viz.hitTest(s, 451.8, 131, 0).id, cell(grid, "A", "B").id);
  const dense = layout({ kind: "adjacency", rows: Array.from({ length: 512 }, (_, i) => String(i)),
    entries: [["0", "1"], ["0", "2"]] });
  const first = group(dense, "cell")[0];
  assert.equal(viz.hitTest(dense, first.points[1][0], first.points[3][1], 0), first);
});

test("dependency blocks are sink-first SCCs; directed links, reciprocal arrows and loops map to their cells", () => {
  const input = { kind: "dependency", rows: ["UI", "DB", "API", "Cache"], entries: [
    ["UI", "API"], ["API", "DB"], ["DB", "Cache"], ["Cache", "DB", -1], ["UI", "UI"], ["Cache", "UI", 0],
  ] };
  const graph = layout({ ...input, view: "network" }), grid = layout({ ...input, order: "blocks" });
  check(graph);
  check(grid);
  assert.deepEqual(grid.blocks, [["DB", "Cache"], ["API"], ["UI"]]);
  assert.deepEqual(grid.columnOrder, grid.rowOrder);
  assert.equal(group(grid, "block").length, 1);
  const zero = cell(grid, "Cache", "UI");
  assert.match(mark(grid, zero.id).label, /does not depend on/);
  assert.equal(mark(graph, zero.id), undefined);
  assert.equal(group(graph, "cell").length, 5);
  const halfway = viz.interpolate(graph, grid, .5);
  check(halfway);
  for (const arrow of group(graph, "cell")) {
    const target = mark(grid, arrow.id);
    assert.equal(target.kind, arrow.kind);
    assert.equal(target.label, arrow.label);
    assert.equal(target.points.length, arrow.points.length);
    assert.notDeepEqual(target.points, arrow.points);
    const mid = mark(halfway, arrow.id);
    close(mid.points[3][0], (arrow.points[3][0] + target.points[3][0]) / 2);
    close(mid.points[3][1], (arrow.points[3][1] + target.points[3][1]) / 2);
    assert.equal(viz.hitTest(grid, target.points[1][0], target.points[3][1]).id, arrow.id);
  }
  const forward = mark(graph, cell(graph, "DB", "Cache").id), reverse = mark(graph, cell(graph, "Cache", "DB").id);
  const [x, y] = forward.points[3], cache = group(graph, "node")[3];
  assert.ok(Math.hypot(x - cache.x, y - cache.y) < cache.r * 1.1);
  assert.notDeepEqual(forward.points, reverse.points.toReversed());
  check(layout({ kind: "adjacency", values: [[1]], width: 17, height: 3, view: "network" }));
});

test("invalid shapes, domains, non-finite calculations and unbounded work fail before rendering", () => {
  for (const config of [
    {}, { values: [] }, { values: [[1], [0, 2]] }, { values: [[Infinity]] }, { values: [[1]], entries: [] },
    { values: [[1, 2]], columns: ["x", "x"] }, { values: [[1]], order: { rows: ["missing"] } },
    { values: [[1]], view: "network" }, { values: [[1]], order: "blocks" }, { values: [[1]], width: 0 },
    { kind: "adjacency", values: [[1, 2]] }, { kind: "dependency", rows: ["x"], entries: [["x", "y"]] },
    { kind: "adjacency", rows: ["a"], entries: [["a", "a"], ["a", "a", 2]] },
    { kind: "distance", values: [[0, 1], [2, 0]] }, { kind: "distance", values: [[0, -1], [-1, 0]] },
    { kind: "distance", vectors: [[1e308], [-1e308]] }, { kind: "correlation", values: [[0]] },
    { kind: "correlation", values: [[1, 2], [2, 1]] }, { kind: "correlation", vectors: [[1, NaN]] },
    { values: [Array(1025).fill(0)] }, { values: Array(129).fill(Array(128).fill(0)) },
    { kind: "distance", vectors: Array(129).fill([0]) }, { values: [Array(129).fill(0)], order: "cluster" },
  ]) assert.throws(() => layout(config), { name: /^(Type|Range)Error$/ });
});

const bump = (center, m = 40) => Array.from({ length: m }, (_, t) => Math.exp(-(((t - center) / 2) ** 2)));
const double = center => bump(center).map((v, t) => v + .6 * bump(center + 8)[t]);

test("sbd distance matrices are symmetric, nonnegative, and cluster shifted twins together", () => {
  const vectors = [bump(8), double(6), bump(24), double(18)];
  const rows = ["bumpA", "doubleA", "bumpB", "doubleB"];
  const scene = layout({ kind: "distance", metric: "sbd", rows, vectors, order: "cluster" });
  check(scene);
  assert.equal(scene.metric, "sbd");
  assert.match(scene.summary, /Metric: sbd\./);
  for (const a of rows) {
    close(cell(scene, a, a).value, 0);
    for (const b of rows) {
      close(cell(scene, a, b).value, cell(scene, b, a).value);
      assert.ok(cell(scene, a, b).value >= 0);
    }
  }
  assert.ok(cell(scene, "bumpA", "bumpB").value < .1);
  assert.ok(cell(scene, "doubleA", "doubleB").value < .1);
  assert.ok(cell(scene, "bumpA", "doubleA").value > .1);
  const position = id => scene.rowOrder.indexOf(id);
  assert.equal(Math.abs(position("bumpA") - position("bumpB")), 1);
  assert.equal(Math.abs(position("doubleA") - position("doubleB")), 1);
  const euclid = layout({ kind: "distance", rows, vectors });
  assert.equal(euclid.metric, "euclidean");
  assert.ok(cell(euclid, "bumpA", "bumpB").value > cell(scene, "bumpA", "bumpB").value);
});

test("dtw distance matrices honor the warping window and metric validation", () => {
  const vectors = [[0, 1, 2, 1, 0, 0], [0, 0, 1, 2, 1, 0], [0, 0, 0, 1, 2, 1]];
  const full = layout({ kind: "distance", metric: "dtw", normalize: false, vectors });
  const lockstep = layout({ kind: "distance", metric: "dtw", normalize: false, window: 0, vectors });
  check(full);
  assert.ok(cell(full, "1", "2").value < cell(lockstep, "1", "2").value);
  close(cell(lockstep, "1", "3").value, Math.hypot(...vectors[0].map((x, k) => x - vectors[2][k])));
  assert.deepEqual(layout({ kind: "distance", metric: "euclidean", vectors }).cells,
    layout({ kind: "distance", vectors }).cells);
  assert.throws(() => layout({ kind: "distance", metric: "cosine", vectors }), /metric/);
  assert.throws(() => layout({ kind: "distance", metric: "sbd", window: 1, vectors }), /window/);
  assert.throws(() => layout({ kind: "distance", metric: "dtw", window: 9, vectors }), RangeError);
  assert.throws(() => layout({ kind: "correlation", metric: "sbd", vectors }), /distance with vectors/);
  assert.throws(() => layout({ kind: "distance", metric: "sbd", values: [[0, 1], [1, 0]] }), /distance with vectors/);
  assert.throws(() => layout({ kind: "distance", metric: "sbd", vectors: [[1, NaN, 2], [1, 2, 3]] }), /finite/);
});

test("sbd and dtw treat constant vectors explicitly", () => {
  const scene = layout({ kind: "distance", metric: "sbd", vectors: [[2, 2, 2], [5, 5, 5], [1, 2, 3]] });
  check(scene);
  close(cell(scene, "1", "2").value, 0);
  close(cell(scene, "1", "3").value, 1);
  assert.equal(layout({ kind: "distance", metric: "dtw", vectors: [[2, 2, 2], [5, 5, 5]] }).cells[1].value, 0);
});
