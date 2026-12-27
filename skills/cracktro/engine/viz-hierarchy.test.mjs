import assert from "node:assert/strict";
import { test } from "node:test";
import H from "./viz-hierarchy.js";
import V from "./viz.js";

const root = { id: "repo", value: 999, children: [
  { id: "lib", label: "Library", children: [{ id: "a", value: 3 }, { id: "b" }] },
  { id: "test", value: 6 }, { id: "empty", value: 0 },
] };
const views = ["treemap", "icicle", "sunburst", "pack", "radial"];
const eps = 1e-8;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < eps, `${actual} != ${expected}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const shape = (scene, id) => {
  const { markId } = scene.nodes.find(n => n.id === id);
  return scene.marks.find(m => m.id === markId);
};

test("partition aggregates only leaves and gives siblings adjacent normalized spans", () => {
  const { nodes } = H.partition({ root });
  assert.deepEqual(nodes.map(n => [n.id, n.depth, n.value]), [
    ["repo", 0, 10], ["test", 1, 6], ["lib", 1, 4], ["a", 2, 3], ["b", 2, 1], ["empty", 1, 0],
  ]);
  let end = 0;
  for (const id of ["test", "a", "b", "empty"]) {
    const leaf = nodes.find(n => n.id === id);
    assert.equal(leaf.start, end);
    near(leaf.end - leaf.start, leaf.value / 10);
    end = leaf.end;
  }
  assert.equal(end, 1);
  assert.deepEqual(H.partition({ root, focus: "a" }).path, ["repo", "lib", "a"]);
});

function checkTiles(scene) {
  for (const node of scene.nodes) {
    const box = shape(scene, node.id);
    const siblings = scene.nodes.filter(n => n.parent === node.id && n.value > 0);
    for (const [i, child] of siblings.entries()) {
      const a = shape(scene, child.id);
      assert.ok(a.x >= box.x - eps && a.y >= box.y - eps);
      assert.ok(a.x + a.width <= box.x + box.width + eps && a.y + a.height <= box.y + box.height + eps);
      near(a.width * a.height / (box.width * box.height), child.value / node.value);
      for (const other of siblings.slice(0, i)) {
        const b = shape(scene, other.id);
        assert.ok(a.x + a.width <= b.x + eps || b.x + b.width <= a.x + eps ||
          a.y + a.height <= b.y + eps || b.y + b.height <= a.y + eps);
      }
    }
  }
}

test("squarification forms square rows and conserves area at each nesting level", () => {
  const square = H.layout({ width: 100, height: 100,
    root: { id: "r", children: ["a", "b", "c", "d"].map(id => ({ id })) } });
  for (const id of ["a", "b", "c", "d"]) {
    const { width, height } = shape(square, id);
    near(width, 50);
    near(height, 50);
  }
  checkTiles(square);
  checkTiles(H.layout({ root, width: 237, height: 690 }));
});

test("icicle widths and sunburst angles project the same partition into depth bands", () => {
  const bars = H.layout({ root, view: "icicle", width: 200, height: 120 });
  const { x, y, width, height } = shape(bars, "lib");
  assert.deepEqual([x, y, width, height], [120, 40, 80, 40]);
  const disk = H.layout({ root, view: "sunburst", width: 200, height: 120 });
  assert.deepEqual(disk.nodes, bars.nodes);
  for (const n of disk.nodes.filter(n => n.value)) {
    const { points } = shape(disk, n.id);
    const [x0, y0] = points[0], [x1, y1] = points[points.length / 2 - 1];
    const r = 20 * (n.depth + 1);
    near(x0, 100 + r * Math.sin(2 * Math.PI * n.start));
    near(y0, 60 - r * Math.cos(2 * Math.PI * n.start));
    near(x1, 100 + r * Math.sin(2 * Math.PI * n.end));
    near(y1, 60 - r * Math.cos(2 * Math.PI * n.end));
    for (const [px, py] of points) {
      const d = Math.hypot(px - 100, py - 60);
      assert.ok(d <= r + eps && d >= r - 20 - eps);
    }
  }
});

test("packed siblings do not overlap, parents enclose them, and leaf area has one global scale", () => {
  const tree = { id: "r", children: Array.from({ length: 7 }, (_, i) => ({
    id: `g${i}`, children: Array.from({ length: 19 }, (_, j) => ({
      id: `${i}:${j}`, value: (i + 3) * (j + 1) % 23 + 1,
    })),
  })) };
  const scene = H.layout({ root: tree, view: "pack", width: 200, height: 300 });
  const unit = shape(scene, "0:0").r ** 2 / 4;
  near(shape(scene, "r").r, 100);
  for (const n of scene.nodes) {
    const parent = shape(scene, n.id);
    const children = scene.nodes.filter(c => c.parent === n.id).map(c => shape(scene, c.id));
    if (!children.length) near(parent.r ** 2 / n.value, unit);
    for (const [i, a] of children.entries()) {
      assert.ok(distance(a, parent) + a.r <= parent.r + eps);
      for (const b of children.slice(0, i)) assert.ok(distance(a, b) + eps >= a.r + b.r);
    }
  }
});

test("radial links meet the node centers, with disjoint dots even for zero-weight leaves", () => {
  const scene = H.layout({ root, view: "radial" });
  const center = shape(scene, "repo"), dots = scene.marks.filter(m => m.kind === "circle");
  const edges = scene.marks.filter(m => m.kind === "polyline");
  assert.equal(dots.length, scene.nodes.length);
  assert.equal(edges.length, dots.length - 1);
  near(distance(center, shape(scene, "lib")), distance(center, shape(scene, "a")) / 2);
  for (const [i, a] of dots.entries()) for (const b of dots.slice(0, i))
    assert.ok(distance(a, b) + eps >= a.r + b.r);
  for (const n of scene.nodes.slice(1)) {
    const from = shape(scene, n.parent), to = shape(scene, n.id);
    assert.ok(edges.some(e => e.points[0][0] === from.x && e.points[0][1] === from.y &&
      e.points.at(-1)[0] === to.x && e.points.at(-1)[1] === to.y));
  }
});

test("incremental updates retain sibling order, treemap strips and packing bearings", () => {
  const original = { id: "r", children: [6, 5, 4, 3, 2, 1].map((value, i) => ({ id: String(i), value })) };
  const changed = { id: "r", children: original.children.toReversed().map(n => ({ ...n, value: 7 - n.value })) };
  for (const view of views) {
    const first = H.layout({ view, root: original }), before = structuredClone(first.nodes);
    const next = H.layout({ view, root: changed, previous: first.nodes });
    assert.deepEqual(first.nodes, before);
    const placement = s => s.nodes.map(n => [n.id, n.row, n.vertical, n.bearing]);
    assert.deepEqual(placement(next), placement(first));
    assert.notDeepEqual(placement(next), placement(H.layout({ view, root: changed })));
    if (view === "treemap") checkTiles(next);
  }
  const previous = H.layout({ root: original }).nodes;
  const updated = H.layout({ root: { id: "r", children: [{ id: "new", value: 12 }, ...changed.children.slice(1)] }, previous });
  assert.deepEqual(updated.nodes.map(n => n.id), ["r", "0", "1", "2", "3", "4", "new"]);
  checkTiles(updated);

  const square = values => ({ width: 120, height: 120,
    root: { id: "r", children: values.map((value, i) => ({ id: String(i), value })) } });
  const equal = H.layout(square([4, 4, 4, 4]));
  const shifted = H.layout({ ...square([7, 1, 4, 4]), previous: equal.nodes });
  near(shape(shifted, "0").height, 105);
  assert.deepEqual(shape(equal, "2"), shape(shifted, "2"));
  assert.deepEqual(shape(equal, "3"), shape(shifted, "3"));
});

test("reorder, drill and roll-up preserve keyed JSON geometry without modifying the tree", () => {
  const before = structuredClone(root);
  for (const view of views) {
    const all = H.layout({ root, view });
    assert.deepEqual(all, H.layout({ view, root: { ...root, children: root.children.toReversed() } }));
    assert.deepEqual(all, JSON.parse(JSON.stringify(all)));
    assert.equal(new Set(all.marks.map(m => m.id)).size, all.marks.length);
    assert.ok(all.marks.every(m => m.label));
    const detail = H.layout({ root, view, focus: "lib", previous: all.nodes });
    assert.deepEqual(detail.path, ["repo", "lib"]);
    assert.deepEqual(detail.nodes.map(n => n.id), ["lib", "a", "b"]);
    assert.match(detail.summary, /Library.*4/);
    assert.equal(detail.nodes[0].depth, 0);
    const down = V.validate(V.interpolate(all, detail, .5));
    const up = V.validate(V.interpolate(detail, all, .5));
    for (const m of detail.marks.filter(m => m.kind !== "text")) {
      const old = all.marks.find(p => p.id === m.id);
      assert.equal(old.kind, m.kind);
      assert.equal(old.points?.length, m.points?.length);
      const coordinate = mark => {
        const [x, y] = mark.points?.[0] ?? [mark.x, mark.y];
        return view === "sunburst" || view === "radial" ? Math.hypot(x - all.width / 2, y - all.height / 2) : x;
      };
      for (const frame of [down, up]) {
        const moving = frame.marks.find(p => p.id === m.id);
        assert.ok(moving.opacity > 0);
        near(coordinate(moving), (coordinate(old) + coordinate(m)) / 2);
      }
    }
    assert.deepEqual(H.layout({ root, view, focus: detail.path.at(-2), previous: detail.nodes }), all);
  }
  assert.deepEqual(root, before);
});

test("drilling down without a previous layout keeps expanding treemap siblings tiled", () => {
  const root = { id: "r", children: [{ id: "c", value: 2 }, { id: "b", children: [{ id: "x" }, { id: "y" }] }] };
  const a = H.layout({ root }), b = H.layout({ root, focus: "b" });
  for (const t of [.25, .5, .75]) {
    const { marks } = V.interpolate(a, b, t);
    checkTiles({ ...b, marks });
  }
});

test("sunburst sectors expand without folding and radial links keep parent and child apart", () => {
  const branch = { id: "b", children: [{ id: "x" }, { id: "y" }] };
  const root = { id: "r", children: [{ id: "a", value: 4 }, branch] };
  const a = H.layout({ root, view: "sunburst" });
  const b = H.layout({ root, view: "sunburst", focus: "b", previous: a.nodes });
  for (const [start, end] of [[a, b], [b, a]]) {
    const { points } = V.select(V.interpolate(start, end, .5), shape(a, "b").id)[0];
    for (let i = 0; i < points.length / 2; i++) {
      const [x, y] = points[i], [u, v] = points.at(-1 - i);
      near((x - 320) * (v - 200), (u - 320) * (y - 200));
      assert.ok(Math.hypot(x - 320, y - 200) > Math.hypot(u - 320, v - 200));
      if (i) assert.ok((points[i-1][0] - 320) * (y - 200) > (points[i-1][1] - 200) * (x - 320));
    }
  }
  const tree = { id: "r", children: [...Array.from({ length: 9 }, (_, i) => ({ id: `a${i}`, value: 3 })),
    { ...branch, children: [...branch.children, { id: "z" }] }, { id: "c", value: 3 }] };
  const all = H.layout({ root: tree, view: "radial" });
  const zoom = H.layout({ root: tree, view: "radial", focus: "b", previous: all.nodes });
  const mid = { ...zoom, ...V.interpolate(all, zoom, .376) };
  const parent = shape(mid, "b"), child = shape(mid, "x");
  assert.ok(distance(parent, child) > parent.r + child.r);
  const [edge] = V.select(mid, V.id("hierarchy-link", "b", "x"));
  assert.deepEqual(edge.points[0], [parent.x, parent.y]);
  assert.deepEqual(edge.points.at(-1), [child.x, child.y]);
});

test("crowded names remain accessible without painting text outside small shapes", () => {
  const named = { id: "r", children: [{ id: "x", label: "Short", value: 100 }, { id: "y", label: "Very long name" }] };
  for (const view of ["treemap", "icicle", "sunburst", "pack"]) {
    const scene = H.layout({ root: named, view, summary: "Short accounts for 100 of 101." });
    assert.equal(scene.summary, "Short accounts for 100 of 101.");
    assert.ok(scene.marks.some(m => m.text === "Short"));
    assert.ok(!scene.marks.some(m => m.text === "Very long name"));
    assert.match(shape(scene, "y").label, /Very long name: 1/);
  }
});

test("zero, tiny and single-node weights never produce non-finite scene data", () => {
  for (const view of views) {
    const empty = H.layout({ view, root: { id: "root", children: [{ id: "z", value: 0 }] } });
    if (view !== "radial") {
      assert.deepEqual(empty.marks, []);
      assert.match(empty.summary, /No positive/);
    }
    for (const data of [{ id: "leaf", value: Number.MIN_VALUE }, { id: "tree", children: [
      { id: "big", value: Number.MAX_VALUE }, { id: "tiny", value: Number.MIN_VALUE },
    ] }]) {
      const s = H.layout({ view, root: data });
      assert.deepEqual(s, JSON.parse(JSON.stringify(s)));
      assert.ok(s.marks.length > 0);
    }
  }
});

test("malformed trees, invalid placement hints, overflow and oversized inputs fail explicitly", () => {
  const cycle = { id: "cycle" };
  cycle.children = [cycle];
  for (const bad of [cycle, null, {}, { id: " " }, { id: "r", children: "no" },
    { id: "r", children: [{ id: "a" }, { id: "a" }] }, { id: "r", value: -1 },
    { id: "r", value: Infinity }, { id: "r", value: NaN }, { id: "r", children: [
      { id: "a", value: Number.MAX_VALUE }, { id: "b", value: Number.MAX_VALUE },
    ] }]) assert.throws(() => H.layout({ root: bad }), /hierarchy|children|weight|finite/);
  assert.throws(() => H.layout({ root, focus: "missing" }), /focus/);
  assert.throws(() => H.layout({ root, view: "circle" }), /view/);
  assert.throws(() => H.layout({ root, width: 0 }), /positive/);
  assert.throws(() => H.layout({ root: { id: "r", children: [{ id: "b", value: 1000 },
    { id: "a", children: [{ id: "x" }, { id: "y", value: 1e-100 }] }] },
    view: "pack", width: Number.MAX_VALUE, height: Number.MAX_VALUE }), /finite/);
  assert.throws(() => H.layout({ root, previous: [{ id: "lib", parent: "repo", bearing: NaN }] }), /bearing/);
  assert.throws(() => H.layout({ root, previous: [{ id: "lib", parent: "repo", row: -1 }] }), /row/);
  assert.throws(() => H.layout({ root: { id: "r", children: Array.from({ length: 2048 }, (_, i) =>
    ({ id: String(i) })) } }), /2048/);
  let deep = { id: "leaf" };
  for (let i = 0; i < 65; i++) deep = { id: String(i), children: [deep] };
  assert.throws(() => H.layout({ root: deep }), /depth/);
});
