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

// A = {a,b,c,d}, B = {c,d,e}, C = {d}: exact regions A, B, AB, ABC.
const files = [
  { id: "A", members: ["a", "b", "c", "d"] },
  { id: "B", members: ["c", "d", "e"] },
  { id: "C", members: ["d"] },
];
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-12, `${message}: ${actual} vs ${expected}`);
const bars = scene => scene.marks.filter(m => m.kind === "rect" && /^\["bar"/.test(m.id));

// Independent reference for Lex et al. (2014, Fig. 7), written without the engine's loops.
function independence(input, mask, universe, exact) {
  const sizes = input.map(s => new Set(s.members).size);
  return input.reduce((p, _, i) => (mask >> i) & 1 ? p * sizes[i] / universe : exact ? p * (1 - sizes[i] / universe) : p, 1);
}

test("exact intersections report degree and independence deviation that reconcile across the full partition", () => {
  const total = 5;
  for (const universe of [undefined, 5, 12]) {
    const N = universe ?? total;
    const list = sets.intersections(files, { universe });
    assert.deepEqual(list.map(r => [r.degree, r.sets.length]).filter(([a, b]) => a !== b), []);
    let expected = 0, deviation = 0, covered = 0;
    for (let mask = 0; mask < 8; mask++) {
      const keys = files.filter((_, i) => (mask >> i) & 1).map(s => s.id);
      const row = list.find(r => r.sets.join() === keys.join());
      const p = independence(files, mask, N, true);
      // The empty mask holds the members outside every set (the universe remainder).
      const count = mask ? row?.count ?? 0 : N - total;
      if (row) {
        close(row.expected, N * p, `expected ${keys}`);
        close(row.deviation, count / N - p, `deviation ${keys}`);
      }
      expected += N * p;
      deviation += count / N - p;
      covered += count;
    }
    close(expected, N, "expected counts fill the universe");
    close(deviation, 0, "deviations cancel over a full partition");
    assert.equal(covered, N);
    assert.equal(list.reduce((sum, r) => sum + r.count, 0), total);
  }
  const [only] = sets.intersections(rows([1]), { universe: 1 });
  assert.deepEqual([only.expected, only.deviation], [1, 0]);
  assert.deepEqual(sets.intersections(rows([]), { universe: 0 }), []);
  assert.throws(() => sets.intersections(files, { universe: 4 }), /universe/);
  assert.throws(() => sets.intersections(files, { universe: 5.5 }), /universe/);
});

test("deviation is bitwise independent of set order and signs over- and under-representation", () => {
  const forward = sets.intersections(files, { universe: 9 });
  assert.deepEqual(forward, sets.intersections(files.toReversed(), { universe: 9 }));
  const byId = Object.fromEntries(forward.map(r => [r.sets.join(""), r]));
  assert.ok(byId.ABC.deviation > 0 && byId.AB.deviation < 0);
});

test("inclusive intersections are the lattice closures with their own independence baseline", () => {
  const input = [...rows([1, 2, 3], [2, 3, 4], [2]), { id: "D", members: [2, 3] }];
  const lattice = sets.layout({ sets: input, view: "lattice" });
  const inclusive = sets.intersections(input, { mode: "inclusive" });
  assert.deepEqual(inclusive.map(r => [r.id, r.count]).sort(),
    lattice.nodes.filter(n => n.sets.length).map(n => [n.id, n.count]).sort());
  for (const row of inclusive) {
    const mask = input.reduce((m, s, i) => row.sets.includes(s.id) ? m | (1 << i) : m, 0);
    const brute = [1, 2, 3, 4].filter(m => input.every((s, i) => !((mask >> i) & 1) || s.members.includes(m)));
    assert.deepEqual(row.members, brute);
    close(row.expected, 4 * independence(input, mask, 4, false), `expected ${row.sets}`);
    close(row.deviation, row.count / 4 - independence(input, mask, 4, false), `deviation ${row.sets}`);
  }
  assert.ok(inclusive.every(r => r.id === viz.id("inclusive", ...r.sets)));
  assert.ok(sets.intersections(input).every(r => r.id === viz.id("exact", ...r.sets)));
  const everyone = sets.intersections(rows([1, 2], [1, 2]), { mode: "inclusive" });
  assert.deepEqual(everyone.map(r => [r.sets, r.count]), [[["A", "B"], 2]]);
  assert.throws(() => sets.intersections(files, { mode: "union" }), /mode/);
});

test("sorting orders by count, degree, deviation, set IDs or attributes with deterministic ties", () => {
  const order = (sort, extra) => sets.intersections(files, { sort, ...extra }).map(r => r.sets.join(""));
  assert.deepEqual(order(undefined), ["A", "B", "AB", "ABC"]);
  assert.deepEqual(order("count"), ["A", "B", "AB", "ABC"]);
  assert.deepEqual(order("degree"), ["A", "B", "AB", "ABC"]);
  assert.deepEqual(order("sets"), ["A", "AB", "ABC", "B"]);
  const input = [{ id: "A", members: [1, 2, 3, 4, 5, 6] }, { id: "B", members: [4, 5, 6, 7] }, { id: "C", members: [8, 9] }];
  const byDeviation = sets.intersections(input, { sort: "deviation" });
  assert.deepEqual(byDeviation.map(r => r.deviation), byDeviation.map(r => r.deviation).sort((a, b) => b - a));
  assert.equal(byDeviation[0].sets.join(""), "C");
  const degrees = sets.intersections(input, { sort: "degree" }).map(r => r.degree);
  assert.deepEqual(degrees, degrees.toSorted((a, b) => a - b));
  const attributes = { 1: 5, 2: 5, 4: -1, 5: 1, 8: 0, 9: 0 };
  const attribute = sets.intersections(input, { sort: "attribute", attributes });
  // A mean of exactly 0 is a value: it ranks below positive means, ahead of regions without attributed members.
  assert.deepEqual(attribute.map(r => [r.sets.join(""), r.attributeSummary?.mean]),
    [["A", 5], ["AB", 0], ["C", 0], ["B", undefined]]);
  assert.deepEqual(attribute[0].attributeSummary, { count: 2, mean: 5, median: 5, q1: 5, q3: 5, min: 5, max: 5 });
  const spread = sets.intersections(rows([1, 2, 3, 4, 5]), { attributes: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 10 } });
  assert.deepEqual(spread[0].attributeSummary, { count: 5, mean: 4, median: 3, q1: 2, q3: 4, min: 1, max: 10 });
  assert.equal(sets.intersections(input, { attributes })[3].attributeSummary, undefined);
  assert.throws(() => sets.intersections(input, { sort: "attribute" }), /attributes/);
  assert.throws(() => sets.intersections(input, { sort: "size" }), /sort/);
});

test("set-algebraic and member queries select members, and overlays reconcile with Sets.query", () => {
  const ids = result => result.intersections.map(r => r.sets.join(""));
  const must = sets.query(files, { must: ["A"], not: ["C"] });
  assert.deepEqual(must.members, ["a", "b", "c"]);
  assert.equal(must.count, 3);
  assert.deepEqual(must.intersections.map(r => [r.sets.join(""), r.count, r.matched, r.members]),
    [["A", 2, 2, ["a", "b"]], ["AB", 1, 1, ["c"]]]);
  assert.deepEqual(sets.query(files, { may: ["B"] }).members, ["a", "b", "c", "d", "e"]);
  assert.deepEqual(sets.query(files, {}).members, ["a", "b", "c", "d", "e"]);
  assert.deepEqual(sets.query(files, { must: ["A"], not: ["A"] }).members, []);
  assert.deepEqual(sets.query(files, [{ must: ["C"] }, { must: ["B"], not: ["A"] }]).members, ["d", "e"]);
  const picked = sets.query(files, { members: ["e", "zzz", "a", "a"] });
  assert.deepEqual([picked.members, ids(picked)], [["a", "e"], ["A", "B"]]);
  assert.deepEqual(sets.query([{ id: "A", members: [1, "1"] }], { members: [1] }).members, [1]);
  for (const bad of [[], null, 3, { must: ["Z"] }, { not: "A" }, { may: ["A", "Q"] }, [{ must: ["A"] }, 4],
    { members: "a" }, { members: [1.5] }, { members: ["a"], must: ["A"] }, [{ members: ["a"] }]])
    assert.throws(() => sets.query(files, bad), bad === 3 || bad === null || bad?.not ? TypeError : undefined);

  const scene = sets.layout({ sets: files, query: { must: ["A"], not: ["C"] } });
  checkScene(scene);
  assert.deepEqual(scene.queried, { count: 3, members: must.members });
  assert.deepEqual(scene.intersections.map(r => [r.id, r.queryCount]),
    scene.intersections.map(r => [r.id, must.intersections.find(m => m.id === r.id)?.matched ?? 0]));
  const overlays = scene.marks.filter(m => m.id.startsWith('["query"'));
  assert.equal(overlays.length, must.intersections.length);
  for (const overlay of overlays) {
    const key = overlay.group, bar = scene.marks.find(m => m.id === viz.id("bar", key));
    const row = scene.intersections.find(r => r.id === key);
    assert.equal(overlay.id, viz.id("query", key));
    assert.equal(overlay.fill, "#e69f00");
    close(overlay.height / bar.height, row.queryCount / row.count, key);
    close(overlay.y + overlay.height, bar.y + bar.height, "overlay shares the baseline");
    assert.ok(viz.select(scene, key).includes(overlay));
  }
  assert.ok(!scene.marks.some(m => m.id === viz.id("query", scene.intersections.find(r => !r.queryCount).id)));
  assert.match(scene.summary, /3 members match the query/);
  assert.ok(!("queried" in sets.layout({ sets: files })));

  const matrix = sets.layout({ sets: files, view: "matrix", query: { members: ["c", "e"] } });
  checkScene(matrix);
  assert.deepEqual(matrix.queried.members, ["c", "e"]);
  const hot = matrix.marks.filter(m => m.fill === "#e69f00");
  assert.deepEqual(new Set(hot.map(m => m.group)), new Set([viz.id("member", "c"), viz.id("member", "e")]));
  assert.equal(hot.filter(m => m.kind === "text").length, 2);
  assert.equal(hot.filter(m => m.kind === "circle").length, 6);
  assert.equal(sets.layout({ sets: files, view: "lattice", query: { must: ["B"] } }).queried.count, 3);
  assert.throws(() => sets.layout({ sets: files, query: { must: ["Z"] } }), /unknown set/);
});

test("aggregation partitions by degree and covers by set without hiding overlap", () => {
  const byDegree = sets.aggregate(files, { by: "degree" });
  assert.equal(byDegree.disjoint, true);
  assert.deepEqual(byDegree.groups.map(g => [g.id, g.count, g.intersections.map(i => i.sets.join(""))]),
    [["1", 3, ["A", "B"]], ["2", 1, ["AB"]], ["3", 1, ["ABC"]]]);
  assert.equal(byDegree.groups.reduce((sum, g) => sum + g.count, 0), 5);
  const bySet = sets.aggregate(files, { by: "set" });
  assert.equal(bySet.disjoint, false);
  assert.deepEqual(bySet.groups.map(g => [g.id, g.label, g.count, g.intersections.length]),
    [["A", "A", 4, 3], ["B", "B", 3, 3], ["C", "C", 1, 1]]);
  assert.ok(bySet.groups.reduce((sum, g) => sum + g.count, 0) > 5);
  const inclusive = sets.aggregate(files, { by: "degree", mode: "inclusive" });
  assert.deepEqual(inclusive.groups.map(g => g.count), [5, 2, 1]);
  assert.throws(() => sets.aggregate(files, { by: "size" }), /by/);
  assert.throws(() => sets.aggregate(files), TypeError);

  const grouped = sets.layout({ sets: files, groupBy: "degree", sort: "degree" });
  checkScene(grouped);
  assert.equal(grouped.disjoint, true);
  assert.deepEqual(grouped.groups.map(g => g.id), ["1", "2", "3"]);
  assert.deepEqual(grouped.groups.flatMap(g => g.intersections), grouped.intersections.map(i => i.id));
  assert.ok(grouped.marks.some(m => m.id === viz.id("group", "degree:2")));
  const cover = sets.layout({ sets: files, groupBy: "set" });
  checkScene(cover);
  assert.equal(cover.disjoint, false);
  assert.match(cover.summary, /groups overlap/);
  assert.equal(cover.intersections.length, 4);
  // The ABC column is listed under A, B and C but drawn once, under A.
  assert.equal(cover.groups.filter(g => g.intersections.includes(viz.id("exact", "A", "B", "C"))).length, 3);
  assert.equal(new Set(cover.groups.flatMap(g => g.intersections)).size, 4);
  assert.deepEqual(cover.groups.map(g => g.count), [4, 3, 1]);
  assert.ok(!("groups" in sets.layout({ sets: files })));
  assert.throws(() => sets.layout({ sets: files, groupBy: "size" }), /groupBy/);
});

test("progressive disclosure filters UpSet columns while totals stay exact and omissions reconcile", () => {
  const all = sets.intersections(files);
  const cases = [{ minCount: 2 }, { minDegree: 2 }, { maxDegree: 1 }, { limit: 1 }, { minDegree: 2, maxDegree: 2 },
    { minCount: 99 }, { limit: 0 }, {}];
  for (const options of cases) {
    const scene = sets.layout({ sets: files, ...options });
    checkScene(scene);
    const hidden = all.length - scene.intersections.length;
    assert.equal(scene.omitted.intersections, hidden);
    assert.equal(scene.total, 5);
    assert.deepEqual(scene.sets.map(s => s.size), [4, 3, 1]);
    assert.equal(scene.omitted.members + scene.intersections.reduce((sum, r) => sum + r.count, 0), 5);
    assert.equal(bars(scene).length, scene.intersections.length);
    assert.equal(hidden > 0, /Showing/.test(scene.summary));
    assert.equal(hidden > 0, scene.marks.some(m => m.id === viz.id("omitted")));
    assert.equal(scene.marks.some(m => m.label === "Set size" || m.text === "Set size"), scene.intersections.length > 0);
  }
  const limited = sets.layout({ sets: files, limit: 1, summary: "Mine" });
  assert.deepEqual(limited.omitted, { intersections: 3, members: 3 });
  assert.match(limited.summary, /^Mine Showing 1 of 4 intersections; 3 of 5 members are in none of them\.$/);
  assert.deepEqual(sets.layout({ sets: files }).omitted, { intersections: 0, members: 0 });
  // A limit applies after sorting; the tallest bar of what remains still starts from zero.
  const top = sets.layout({ sets: files, sort: "degree", minCount: 1, limit: 2 });
  assert.deepEqual(top.intersections.map(r => r.sets.join("")), ["A", "B"]);
  assert.equal(bars(top)[0].height, 2 * bars(top)[1].height);
  // Inclusive overlap: members covered by a shown column are not omitted.
  const inclusive = sets.layout({ sets: files, mode: "inclusive", minDegree: 2 });
  assert.deepEqual(inclusive.omitted, { intersections: 2, members: 3 });
  assert.match(inclusive.summary, /at least the marked sets/);
  const wide = Array.from({ length: 8 }, (_, i) => ({ id: String(i), members: Array.from({ length: 255 }, (_, m) => m + 1).filter(m => m & (1 << i)) }));
  assert.throws(() => sets.layout({ sets: wide }), /columns/);
  assert.equal(sets.layout({ sets: wide, limit: 128 }).intersections.length, 128);
  for (const bad of [{ minCount: -1 }, { minDegree: 0 }, { maxDegree: 25 }, { limit: 129 }, { limit: 1.5 },
    { minDegree: 3, maxDegree: 2 }]) assert.throws(() => sets.layout({ sets: files, ...bad }), RangeError);
});

test("semantic mark IDs survive reordering, switching modes and every UpSet option", () => {
  const draw = (input, options) => sets.layout({ sets: input, view: "upset", ...options });
  const base = keys(draw(files));
  for (const sort of ["count", "degree", "deviation", "sets"]) {
    const reordered = draw(files.toReversed(), { sort });
    assert.deepEqual(keys(reordered), base);
    assert.deepEqual(sets.intersections(files, { sort }).map(r => r.id).sort(), sets.intersections(files).map(r => r.id).sort());
  }
  const positions = scene => Object.fromEntries(bars(scene).map(m => [m.id, m.x]));
  const counted = positions(draw(files)), degree = positions(draw(files, { sort: "sets" }));
  assert.deepEqual(Object.keys(counted).sort(), Object.keys(degree).sort());
  assert.notDeepEqual(counted, degree);
  // Columns, upset marks and Euler counts share identifiers, so selection follows a region across views.
  const euler = sets.layout({ sets: files, view: "euler" });
  const selected = sets.intersections(files)[0].id;
  assert.ok(viz.select(draw(files), selected).length > 0);
  assert.ok(viz.select(euler, selected).length > 0);
  assert.ok(viz.select(sets.layout({ sets: files, view: "lattice" }), viz.id("inclusive", "A")).length > 0);
  const grouped = draw(files.toReversed(), { groupBy: "degree", query: { members: ["c"] }, limit: 4 });
  assert.deepEqual(keys(grouped).filter(k => k.startsWith('["bar"')), keys(draw(files)).filter(k => k.startsWith('["bar"')));
  const attributes = { a: 1, b: 2, c: 3 };
  const sorted = draw(files, { sort: "attribute", attributes });
  checkScene(sorted);
  assert.deepEqual(keys(sorted), base);
  for (const view of ["upset", "matrix", "lattice", "euler", "venn"]) {
    checkScene(sets.layout({ sets: files, view, width: 29, height: 7, mode: "inclusive", query: { must: ["A"] }, groupBy: "set" }));
  }
});

test("Euler and Venn zone symbols and counts do not overlap vertically", () => {
  for (const view of ["venn", "euler"]) {
    for (const input of [trio([1, 2, 3, 4, 5, 6, 7]), trio([1, 2, 4, 3, 5, 6, 7, 7])]) {
      const scene = sets.layout({ sets: input, view });
      checkScene(scene);
      let compared = 0;
      for (const symbol of scene.marks.filter(m => m.id.startsWith('["zone"'))) {
        const count = scene.marks.find(m => m.id === symbol.group);
        assert.ok(symbol.y + symbol.fontSize * .6 <= count.y - count.fontSize * .6,
          `${symbol.text}: ${symbol.y} ${symbol.fontSize} / ${count.y} ${count.fontSize}`);
        compared++;
      }
      assert.ok(compared > 0);
    }
  }
});

test("new options reject malformed values before layout", () => {
  for (const bad of [{ attributes: [] }, { attributes: null }, { attributes: { a: NaN } }, { attributes: { a: "1" } },
    { mode: "both" }, { sort: "random" }, { universe: -1 }, { universe: 4 }, { query: [] }, { query: { must: ["Z"] } }])
    assert.throws(() => sets.layout({ sets: files, ...bad }), bad.attributes ? TypeError : undefined);
  assert.throws(() => sets.intersections(files, null), TypeError);
  // Member i is in every set but i, so all 2^13 - 1 proper intersections of those patterns are distinct closures.
  const crowd = Array.from({ length: 13 }, (_, i) => ({ id: String(i),
    members: Array.from({ length: 13 }, (_, m) => m).filter(m => m !== i) }));
  assert.throws(() => sets.intersections(crowd, { mode: "inclusive" }), /inclusive intersections/);
  assert.equal(sets.intersections(crowd).length, 13);
});
