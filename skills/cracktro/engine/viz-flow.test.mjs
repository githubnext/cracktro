import assert from "node:assert/strict";
import { test } from "node:test";
import flow from "./viz-flow.js";
import viz from "./viz.js";

const { layout } = flow;
const link = (source, target, value) => ({ source, target, value });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const polygon = (scene, ribbon) => scene.marks.find(m => m.id === ribbon.id).points;

function checkScene(scene) {
  viz.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  function inside(x, y) {
    assert.ok(x >= 0 && x <= scene.width && y >= 0 && y <= scene.height, `outside: ${x}, ${y}`);
  }
  for (const m of scene.marks) {
    assert.ok(m.id && m.label);
    if (m.points) for (const p of m.points) inside(...p);
    else {
      inside(m.x, m.y);
      if (m.kind === "rect") inside(m.x + m.width, m.y + m.height);
    }
  }
}

test("Sankey reserves bypass lanes, stacks splits and merges, and keeps a single width scale", () => {
  const config = {
    conservation: "strict",
    links: [link("Raw", "Review", 75), link("Review", "Done", 45), link("Review", "Held", 30), link("Raw", "Done", 25)],
  };
  const original = structuredClone(config);
  const scene = layout(config);
  assert.deepEqual(config, original);
  assert.deepEqual(layout(config), scene);
  assert.deepEqual(scene.nodes.map(n => [n.stage, n.status, n.net]),
    [[0, "source", -100], [1, "balanced", 0], [2, "sink", 70], [2, "sink", 30]]);
  const unit = scene.nodes[0].span / 100;
  for (const e of scene.ribbons) {
    close(e.span, unit * e.value);
    const points = polygon(scene, e);
    close(points[0][1], e.sourceStart);
    close(points[points.length / 2 - 1][1], e.targetStart);
    for (let i = 0; i < points.length / 2; i++) {
      close(points[i][0], points.at(-i - 1)[0]);
      close(points.at(-i - 1)[1] - points[i][1], e.span);
    }
  }
  const review = scene.marks.find(m => m.kind === "rect" && m.label.startsWith("Review"));
  const bypass = polygon(scene, scene.ribbons[3]);
  for (const x of [review.x, review.x + review.width]) {
    const ys = bypass.filter(p => Math.abs(p[0] - x) < 1e-9).map(p => p[1]);
    assert.equal(ys.length, 2);
    assert.ok(Math.max(...ys) < review.y || Math.min(...ys) > review.y + review.height);
  }
  checkScene(scene);
});

test("a long bypass and a short sibling stay disjoint between the column ports", () => {
  const links = [...Array.from({ length: 10 }, (_, i) => link(`P${i}`, "M1", 1)), link("P9", "End", 1),
    ...Array.from({ length: 8 }, (_, i) => link(`M${i + 1}`, i === 7 ? "End" : `M${i + 2}`, 10))];
  const scene = layout({ links, conservation: "strict" });
  checkScene(scene);
  assert.equal(scene.crossings.after, 0);
  const pair = scene.marks.filter(m => m.label.startsWith("P9 to "));
  assert.equal(pair.filter(m => viz.hitTest({ marks: [m] }, 43.114, 358, 0)).length, 1);
  const [branch, bypass] = pair.map(m => m.points);
  const top = bypass.slice(0, bypass.length / 2);
  for (const [x, y] of branch.slice(branch.length / 2)) {
    const i = top.findIndex(([u]) => u >= x);
    const [u, v] = top[i], [a, b] = top[i - 1] ?? [u, v];
    const edge = x === u ? v : b + (v - b) * (x - a) / (u - a);
    assert.ok(y <= edge + 1e-9);
  }
});

test("crossing reduction improves crossed layers and interleaved chords; zero passes pins input order", () => {
  const nodes = ["A", "B", "C", "D"].map(id => ({ id }));
  for (const kind of ["sankey", "chord"]) {
    const links = kind === "sankey" ? [link("A", "D", 3), link("B", "C", 1)] : [link("A", "C", 3), link("B", "D", 1)];
    const fixed = layout({ kind, links, nodes, iterations: 0 });
    const reduced = layout({ kind, links, nodes });
    assert.deepEqual(fixed.crossings, { before: 1, after: 1 });
    assert.deepEqual(reduced.crossings, { before: 1, after: 0 });
    assert.ok(fixed.nodes[2].start < fixed.nodes[3].start);
    assert.ok(kind === "sankey" ? reduced.nodes[2].start > reduced.nodes[3].start : reduced.nodes[2].start < reduced.nodes[1].start);
  }
});

const cohorts = {
  stages: ["Queue", "Team", "Exit"],
  paths: [
    { categories: ["New", "Core", "Merged"], value: 3 },
    { categories: ["Old", "Core", "Closed"], value: 5 },
    { categories: ["New", "Core", "Merged"], value: 1 },
    { categories: ["Old", "Core", "Merged"], value: 1 },
    { categories: ["New", "Old", "Merged"], value: 2 },
  ],
};

test("alluvial and parallel sets aggregate whole paths, not adjacent pairs, and keep cohort slots continuous", () => {
  const alluvial = layout({ ...cohorts, kind: "alluvial", conservation: "strict" });
  const parallel = layout({ ...cohorts, kind: "parallel-sets", conservation: "strict" });
  assert.deepEqual(alluvial.ribbons.map(e => e.id), parallel.ribbons.map(e => e.id));
  for (const scene of [alluvial, parallel]) {
    assert.equal(scene.nodes.filter(n => n.label === "Old").length, 2);
    const core = scene.nodes.find(n => n.label === "Core");
    assert.equal(core.incoming, 10);
    assert.equal(core.outgoing, 10);
    assert.deepEqual(scene.ribbons.map(e => e.value), [4, 4, 5, 5, 1, 1, 2, 2]);
    const starts = [];
    for (const e of scene.ribbons.filter(e => e.target === core.id)) {
      const exit = scene.ribbons.find(f => f.source === core.id && f.group === e.group);
      close(e.targetStart, exit.sourceStart);
      close(e.span, exit.span);
      starts.push([e.targetStart, e.targetStart + e.span]);
    }
    starts.sort((a, b) => a[0] - b[0]);
    close(starts[0][0], core.start);
    close(starts[0][1], starts[1][0]);
    close(starts[1][1], starts[2][0]);
    close(starts[2][1], core.start + core.span);
    const rect = scene.marks.find(m => m.kind === "rect" && m.label.startsWith("Team: Core"));
    close(scene === alluvial ? rect.height : rect.width, core.span);
    checkScene(scene);
  }
  const points = polygon(parallel, parallel.ribbons[1]);
  const [x0, y0] = points[0], [x1, y1] = points[points.length / 2 - 1];
  assert.ok(y1 > y0);
  for (const [x, y] of points.slice(0, points.length / 2)) close(x, x0 + (x1 - x0) * (y - y0) / (y1 - y0));
});

test("chords give reciprocal links and loops two distinct, equally weighted angular ports", () => {
  const scene = layout({ kind: "chord", links: [link("A", "B", 3), link("B", "A", 1), link("A", "A", 1)] });
  checkScene(scene);
  const [ab, ba, loop] = scene.ribbons;
  close(ab.span, ba.span * 3);
  close(ba.span, loop.span);
  assert.notEqual(loop.sourceStart, loop.targetStart);
  const [a, b] = scene.nodes;
  close(a.span, 6 * ba.span);
  close(b.span, 4 * ba.span);
  for (const node of scene.nodes) {
    const ports = [];
    for (const e of scene.ribbons) {
      if (e.source === node.id) ports.push([e.sourceStart, e.span]);
      if (e.target === node.id) ports.push([e.targetStart, e.span]);
    }
    let cursor = node.start;
    for (const [start, span] of ports.sort((a, b) => a[0] - b[0])) {
      close(start, cursor);
      cursor += span;
    }
    close(cursor, node.start + node.span);
  }
});

test("redistribution preserves each route and fades rather than twisting incompatible outlines", () => {
  const links = [
    link("A:B", "C", 10), link("A", "B:C", 4),
    { ...link("A", "C", 1), id: "first" }, { ...link("A", "C", 0), id: "second" },
  ];
  const before = layout({ links });
  for (const kind of ["sankey", "chord"]) {
    const after = layout({ kind, links: links.map(e => ({ ...e, value: 10 - e.value })).reverse() });
    const mid = viz.interpolate(before, after, 0.5);
    checkScene(after);
    checkScene(mid);
    for (const e of before.ribbons) {
      const next = after.ribbons.find(f => f.id === e.id);
      assert.equal(next.value, 10 - e.value);
      const a = polygon(before, e), b = polygon(after, next);
      assert.notDeepEqual(a, b);
      if (kind === "sankey")
        assert.deepEqual(polygon(mid, e), a.map(([x, y], i) => [(x + b[i][0]) / 2, (y + b[i][1]) / 2]));
      else assert.equal(mid.marks.find(m => m.id === e.id).opacity, 0);
    }
  }
  const beforeTurn = layout({ ...cohorts, kind: "alluvial" }), afterTurn = layout({ ...cohorts, kind: "parallel-sets" });
  const e = beforeTurn.ribbons[0];
  for (const t of [.25, .522476, .75])
    assert.deepEqual(polygon(viz.interpolate(beforeTurn, afterTurn, t), e), polygon(t < .5 ? beforeTurn : afterTurn, e));
});

test("an unchanged rotating chord retains its area and ring radius through a half turn", () => {
  const wheel = x => layout({ kind: "chord", iterations: 0, conservation: "strict",
    links: [link("A", "B", x), link("C", "D", 20), link("E", "F", 80 - x)] });
  const a = wheel(10), b = wheel(63);
  const area = points => points.reduce((sum, [x, y], i) => sum + x * points.at(i - 1)[1] - y * points.at(i - 1)[0], 0) / 2;
  for (const t of [.25, .5, .75]) {
    const frame = viz.validate(viz.interpolate(a, b, t));
    const [x, y] = viz.select(frame, viz.id("flow", "node", "C"))[0].points[0];
    close(Math.hypot(x - 320, y - 200), 160);
    close(area(polygon(frame, a.ribbons[1])), area(polygon(a, a.ribbons[1])));
  }
});

test("conservation distinguishes boundaries, zero, a measured shortfall and roundoff", () => {
  const links = [link("A", "B", 1), link("B", "C", 0)];
  const scene = layout({ links });
  assert.deepEqual(scene.imbalances, ["B"]);
  assert.equal(scene.nodes[1].net, 1);
  assert.equal(scene.ribbons[1].span, 0);
  const [x, y] = polygon(scene, scene.ribbons[1])[10];
  assert.equal(viz.hitTest(scene, x, y), undefined);
  assert.match(scene.summary, /unbalanced/);
  assert.throws(() => layout({ conservation: "strict", links }), /Unbalanced node B/);
  const rounded = layout({ conservation: "strict", links: [link("A", "B", 0.1), link("A", "B", 0.2), link("B", "C", 0.3)] });
  assert.deepEqual(rounded.imbalances, []);
  assert.equal(rounded.ribbons.length, 2);
});

test("missing data never becomes zero or a shortcut through an unobserved stage", () => {
  const links = [link("A", "B", null), link("B", "C", 0)];
  assert.throws(() => layout({ links }), /Missing/);
  const scene = layout({ links, missing: "omit" });
  assert.deepEqual(scene.ribbons.map(e => e.value), [0]);
  assert.equal(scene.omitted, 1);
  assert.match(scene.summary, /missing/);
  const config = { ...cohorts, kind: "alluvial", paths: [{ categories: ["A", null, "C"], value: 3 }] };
  assert.throws(() => layout(config), /Missing/);
  assert.deepEqual(layout({ ...config, missing: "omit" }).ribbons, []);
  assert.throws(() => layout({ ...config, missing: "omit", conservation: "strict" }), /conservation/);
  const duplicate = values => values.map(row => ({ ...row, id: "same" }));
  assert.throws(() => layout({ missing: "omit", links: duplicate(links) }), /Duplicate/);
  assert.throws(() => layout({ ...config, missing: "omit", paths: duplicate([cohorts.paths[0], config.paths[0]]) }), /Duplicate/);
});

test("empty, tiny, all-zero and extreme-scale scenes remain bounded, labeled JSON", () => {
  const chain = Array.from({ length: 15 }, (_, i) => link(String(i), String(i + 1), 1));
  for (const config of [
    { links: [] }, { links: [], nodes: [{ id: "only" }] }, { links: [link("x", "y", -0)] },
    { links: [link("x", "y", Number.MIN_VALUE)] }, { links: [link("x", "y", Number.MAX_VALUE)] },
    { links: [...chain, link("0", "15", 1)] }, { kind: "chord", links: [link("x", "x", 0)] },
    { kind: "chord", links: [link("x", "x", 1)] }, { ...cohorts, kind: "alluvial" }, { ...cohorts, kind: "parallel-sets" },
  ]) {
    checkScene(layout(config));
    checkScene(layout({ ...config, width: 1, height: 2 }));
  }
});

test("invalid data, cycles, overflow and excessive work fail before returning a scene", () => {
  for (const value of [-1, "1", NaN, Infinity, undefined]) assert.throws(() => layout({ links: [link("x", "y", value)] }), /finite|negative/);
  assert.throws(() => layout({ links: [link("A", "B", 1), link("B", "A", 1)] }), /acyclic/);
  assert.throws(() => layout({ links: [link("A", "A", 0)] }), /acyclic/);
  assert.throws(() => layout({ links: [link("A", "B", 2)], nodes: [{ id: "A" }] }), /Unknown/);
  assert.throws(() => layout({ links: [], nodes: [{ id: "A" }, { id: "A" }] }), /Duplicate/);
  assert.throws(() => layout({ links: Array(2).fill({ ...link("A", "B", 1), id: "same" }) }), /Duplicate/);
  assert.throws(() => layout({ kind: "alluvial", stages: ["a", "b"], paths: cohorts.paths }), /category/);
  assert.throws(() => layout({ links: Array(2).fill(link("A", "B", Number.MAX_VALUE)) }), /finite/);
  assert.throws(() => layout({ kind: "chord", links: [link("A", "B", Number.MAX_VALUE)] }), /finite/);
  assert.throws(() => layout({ links: Array.from({ length: 16 }, (_, i) => link(String(i), String(i + 1), 1)) }), /stages/);
  assert.throws(() => layout({ links: Array(1025).fill(link("A", "B", 1)) }), /1024/);
  assert.throws(() => layout({ nodes: Array.from({ length: 257 }, (_, i) => ({ id: String(i) })), links: [] }), /256/);
  assert.throws(() => layout({ links: [], iterations: 17 }), /iterations/);
  assert.throws(() => layout({ links: [], width: 0 }), /positive/);
});
