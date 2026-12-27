import assert from "node:assert/strict";
import { test } from "node:test";
import viz from "./viz.js";
import sets from "./viz-sets.js";

const rows = (...members) => members.map((items, i) => ({ id: "ABC"[i], members: items }));
const trio = masks => rows(...[1, 2, 4].map(bit => masks.flatMap((m, i) => m & bit ? [i] : [])));
const keys = scene => scene.marks.map(m => m.id).sort();

function checkScene(scene) {
  viz.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  assert.equal(new Set(keys(scene)).size, scene.marks.length);
  assert.ok(scene.summary);
  const inside = (x, y) => assert.ok(x >= 0 && x <= scene.width && y >= 0 && y <= scene.height, `${x}, ${y}`);
  for (const m of scene.marks) {
    assert.ok(m.id && m.label);
    if (m.kind === "line") {
      inside(m.x1, m.y1);
      inside(m.x2, m.y2);
    } else if (m.points) {
      for (const [x, y] of m.points) inside(x, y);
    } else {
      inside(m.x, m.y);
      if (m.kind === "rect") inside(m.x + m.width, m.y + m.height);
      if (m.kind === "circle") {
        inside(m.x - m.r, m.y - m.r);
        inside(m.x + m.r, m.y + m.r);
      }
    }
  }
}

test("exact regions partition the union, while the common intersection includes other memberships", () => {
  const input = rows([2, 1, 1, "1", "x"], [2, "1", "x"], ["x"]);
  const original = structuredClone(input);
  assert.deepEqual(sets.intersection(input.slice(0, 2)), [2, "1", "x"]);
  assert.deepEqual(sets.intersection(input), ["x"]);
  const exact = sets.intersections(input);
  assert.deepEqual(exact.map(r => [r.sets, r.count, r.members]), [
    [["A", "B"], 2, [2, "1"]], [["A"], 1, [1]], [["A", "B", "C"], 1, ["x"]],
  ]);
  assert.deepEqual(input, original);
  assert.deepEqual(exact, sets.intersections(input.slice().reverse()));
  assert.deepEqual(sets.intersection(rows([1], [])), []);
});

test("UpSet uses a zero baseline and connects only the first and last active rows; matrix shows each member", () => {
  const input = rows(["a", "b", "c"], ["d"], ["a", "b"]);
  const scene = sets.layout({ sets: input });
  assert.equal(scene.total, 4);
  assert.deepEqual(scene.sets.map(r => r.size), [3, 1, 2]);
  const bars = scene.marks.filter(m => m.kind === "rect" && m.label.startsWith("Only"));
  assert.equal(bars.length, 3);
  assert.equal(bars[0].height, 2 * bars[1].height);
  assert.equal(bars[0].y + bars[0].height, bars[1].y + bars[1].height);
  const joins = scene.marks.filter(m => m.kind === "line");
  assert.equal(joins.length, 1);
  const cells = scene.marks.filter(m => m.kind === "circle" && m.x === joins[0].x1);
  assert.deepEqual(scene.membership.map(row => row[0]), [true, false, true]);
  assert.deepEqual([joins[0].y1, joins[0].y2], [cells[0].y, cells[2].y]);
  assert.ok(cells[1].r < cells[2].r);
  assert.ok(viz.select(scene, scene.intersections[0].id).includes(joins[0]));
  const matrix = sets.layout({ sets: input, view: "matrix" });
  assert.deepEqual(matrix.columns, ["a", "b", "c", "d"]);
  assert.deepEqual(matrix.membership, [
    [true, true, true, false], [false, false, false, true], [true, true, false, false],
  ]);
  assert.equal(matrix.marks.filter(m => m.kind === "circle").length, 12);
  assert.equal(matrix.marks.filter(m => m.kind === "circle" && m.opacity === 1).length, 6);
});

test("the lattice merges identical inclusive intersections and contains only cover edges", () => {
  const input = [...rows([1, 2, 3], [2, 3, 4], [2]), { id: "D", members: [2, 3] }];
  const { nodes, edges } = sets.layout({ sets: input, view: "lattice" });
  const lookup = new Map(nodes.map(n => [n.id, n.sets.join("")]));
  assert.deepEqual(Object.fromEntries(nodes.map(n => [lookup.get(n.id), n.count])),
    { "": 4, A: 3, B: 3, ABD: 2, ABCD: 1 });
  assert.deepEqual(edges.map(e => `${lookup.get(e.source)}>${lookup.get(e.target)}`).sort(),
    [">A", ">B", "A>ABD", "ABD>ABCD", "B>ABD"]);
  const empty = sets.layout({ sets: rows([], []), view: "lattice" });
  assert.equal(empty.nodes.length, 1);
  assert.equal(empty.nodes[0].count, 0);
});

test("lattice diamonds separate incomparable nodes and skipped covers bypass intervening boxes", () => {
  const diamond = sets.layout({ view: "lattice", sets: rows([1], [1], [2]) });
  const [, left, right] = diamond.nodes;
  assert.equal(diamond.edges.length, 4);
  assert.equal(left.y, right.y);
  assert.notEqual(left.x, right.x);
  const longer = sets.layout({ view: "lattice", sets: rows([1, 2], [2], [3]) });
  checkScene(longer);
  const box = longer.marks.find(m => m.id === viz.id("inclusive", "A", "B"));
  const route = longer.marks.find(m => m.kind === "polyline");
  const [, [x, top], [u, bottom]] = route.points;
  assert.ok(top <= box.y && bottom >= box.y + box.height);
  assert.equal(x, u);
  assert.ok(x < box.x || x > box.x + box.width);
});

function memberships(circles, x, y) {
  return circles.filter(d => Math.hypot(x - d.x, y - d.y) < d.r).flatMap(d => d.sets).sort();
}

test("Euler omits empty regions and shares identical boundaries; Venn shows every combination including zeros", () => {
  const input = rows([1, 2], [1, 2], []);
  const euler = sets.layout({ sets: input, view: "euler" });
  assert.deepEqual(euler.circles.map(c => c.sets), [["A", "B"]]);
  const venn = sets.layout({ sets: input, view: "venn" });
  assert.equal(venn.circles.length, 3);
  assert.equal(venn.zones.length, 7);
  assert.equal(venn.zones.filter(z => z.count === 0).length, 6);
  for (const zone of venn.zones) assert.deepEqual(memberships(venn.circles, zone.x, zone.y), zone.sets);
  const ring = sets.layout({ sets: trio([1, 2, 3, 4, 5, 6]), view: "euler" });
  assert.equal(ring.zones.length, 6);
  assert.equal(ring.zones.some(z => z.sets.length === 3), false);
});

test("nested Euler labels find open space even when the centroid and left arc are blocked", () => {
  const values = Array.from({ length: 20 }, (_, i) => i + 1);
  const draw = input => sets.layout({ sets: input, view: "euler", areaProportional: true });
  const scene = draw(rows(values.slice(0, 4), values.slice(4, 10), values));
  const zone = scene.zones.find(z => z.count === 10);
  assert.ok(scene.circles.every(d => Math.abs(Math.hypot(d.x - zone.x, d.y - zone.y) - d.r) > 30));
  assert.ok(scene.marks.find(m => m.label === "Only C: 10").fontSize >= 16);
  const input = rows([0, 1], [1]);
  for (const pair of [input, input.toReversed()]) assert.ok(draw(pair).marks.some(m => m.label === "Only A"));
});

test("all three-set Euler outputs place counts inside the right regions without inventing overlaps", () => {
  for (let support = 0; support < 128; support++) {
    const masks = [1, 2, 3, 4, 5, 6, 7].filter(m => support & (1 << (m - 1)));
    const scene = sets.layout({ sets: trio(masks), view: "euler", width: 160, height: 120 });
    checkScene(scene);
    if (scene.fallback) {
      assert.equal(scene.fallback.code, "topology");
      continue;
    }
    const expected = scene.intersections.map(g => g.sets.join("")).sort();
    for (const z of scene.zones) {
      assert.equal(z.count, 1);
      assert.deepEqual(memberships(scene.circles, z.x, z.y), z.sets);
    }
    const sampled = new Set();
    for (let x = .3; x < scene.width; x += 2) {
      for (let y = .7; y < scene.height; y += 2) {
        const region = memberships(scene.circles, x, y);
        if (region.length) sampled.add(region.join(""));
      }
    }
    assert.deepEqual([...sampled].sort(), expected, `membership masks ${masks}`);
  }
});

test("proportional circles match set and lens areas, including a nested third set", () => {
  const input = rows([1, 2, 3, 4], [3, 4, 5], [4]);
  const scene = sets.layout({ sets: input, view: "euler", areaProportional: true });
  const [a, b, c] = scene.circles;
  const d = Math.hypot(a.x - b.x, a.y - b.y), x = (d * d + a.r ** 2 - b.r ** 2) / (2 * d);
  const lens = a.r ** 2 * Math.acos(x / a.r) + b.r ** 2 * Math.acos((d - x) / b.r)
    - d * Math.sqrt(a.r ** 2 - x ** 2);
  const unit = Math.PI * c.r ** 2;
  assert.ok(Math.abs(lens / unit - 2) < 1e-8);
  assert.ok(Math.abs(Math.PI * a.r ** 2 / unit - 4) < 1e-8);
  for (const disk of [a, b]) assert.ok(Math.hypot(c.x - disk.x, c.y - disk.y) + c.r <= disk.r + 1e-8);
  for (const z of scene.zones) assert.deepEqual(memberships(scene.circles, z.x, z.y), z.sets);
  for (const nested of [rows([1], [2], [1, 2, 3, 4]), rows([1], [2, 3], [1, 2, 3, 4, 5, 6])]) {
    for (const input of [nested, nested.slice().reverse()]) {
      const packed = sets.layout({ sets: input, view: "euler", areaProportional: true });
      assert.equal(packed.view, "euler");
      checkScene(packed);
      for (const z of packed.zones) assert.deepEqual(memberships(packed.circles, z.x, z.y), z.sets);
    }
  }
});

test("infeasible topology, pair distances, triple area and zero-area Venn trigger explicit UpSet results", () => {
  for (const [input, view, code] of [
    [rows([1, 2], [1], [2]), "euler", "topology"],
    [rows([1], [2], [1, 2, 3]), "euler", "area"],
    [trio([1, 2, 3, 4, 5, 6, 7]), "euler", "area"],
    [rows([1], [2]), "venn", "area"],
    [[...rows([1], [2], [3]), { id: "D", members: [4] }], "venn", "limit"],
  ]) {
    const scene = sets.layout({ sets: input, view, areaProportional: code === "area", summary: "Example" });
    assert.equal(scene.view, "upset");
    assert.equal(scene.fallback.code, code);
    assert.equal(scene.fallback.requested, view);
    assert.match(scene.summary, /Showing UpSet/);
    assert.ok(scene.marks.some(m => m.text === scene.fallback.message));
    assert.deepEqual(scene.intersections, sets.intersections(input));
    assert.ok(!("circles" in scene));
  }
});

test("stable semantic keys survive row and member reorders, even with separators and mixed member IDs", () => {
  const input = [{ id: "a,b", members: [1, "1"] }, { id: "a", members: [2] }, { id: "b", members: [2] }];
  const reverse = input.slice().reverse().map(s => ({ ...s, members: s.members.slice().reverse() }));
  for (const view of ["upset", "matrix", "lattice", "euler", "venn"]) {
    const scene = sets.layout({ view, sets: input, width: 29, height: 7 });
    checkScene(scene);
    checkScene(sets.layout({ view, sets: rows([], []) }));
    assert.deepEqual(keys(sets.layout({ view, sets: reverse })), keys(scene));
    if (["upset", "euler", "venn"].includes(view))
      for (const region of scene.intersections) assert.ok(keys(scene).includes(region.id));
  }
});

test("invalid records, unsupported options and excessive layouts fail before rendering", () => {
  for (const input of [[], [null], [{ id: "", members: [] }], [{ id: "X", members: null }],
    ...[NaN, Infinity, 0.3, true, {}, ""].map(m => rows([m]))]) assert.throws(() => sets.intersections(input));
  assert.throws(() => sets.intersection([...rows([]), ...rows([])]), /Duplicate/);
  assert.throws(() => sets.intersection(rows(new Array(50001).fill("x"))), /50000/);
  const many = Array.from({ length: 25 }, (_, i) => ({ id: String(i), members: [] }));
  assert.throws(() => sets.layout({ sets: many }), /24/);
  assert.throws(() => sets.layout({ sets: many.slice(0, 9), view: "lattice" }), /lattice/);
  const members = Array.from({ length: 129 }, (_, i) => i + 1);
  assert.throws(() => sets.layout({ sets: rows(members), view: "matrix" }), /columns/);
  const dense = many.slice(0, 8).map((s, i) => ({ ...s, members: members.filter(m => m & (1 << i)) }));
  assert.throws(() => sets.layout({ sets: dense }), /columns/);
  for (const options of [{ width: 0 }, { height: NaN }, { view: "pie" }, { areaProportional: true },
    { view: "euler", areaProportional: "yes" }]) assert.throws(() => sets.layout({ sets: rows([]), ...options }));
});
