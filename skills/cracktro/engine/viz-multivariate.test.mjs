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

// Discrete distributions and graphical-model transforms (synthetic data).
const { marginal, conditional, scoreParents, factorize, perturbMarginals, sampleNetwork, variationDistance, compareStages } = multivariate;
const sumOf = list => list.reduce((a, b) => a + b, 0);
function synthetic(n = 1200) {
  let state = 7;
  const next = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  return { rows: Array.from({ length: n }, (_, i) => {
    const a = next() < .4 ? 1 : 0, b = next() < (a ? .8 : .2) ? 1 : 0, c = next() < (b ? .7 : .1) ? "yes" : "no";
    const d = next() < .5 ? 1 : 0, e = next() < (a && d ? .9 : .3) ? 1 : 0;
    return { id: `r${i}`, values: { a, b, c, d, e } };
  }) };
}
const table = synthetic();
const chain = [{ attribute: "a", parents: [] }, { attribute: "b", parents: ["a"] }, { attribute: "c", parents: ["b"] },
  { attribute: "d", parents: [] }, { attribute: "e", parents: ["a", "d"] }];

test("marginal enumerates the Cartesian domain order and accepts rows or a Dataset alike", () => {
  const rows = { attributes: ["size", "ok"], domains: { size: ["s", "m", "l"], ok: [false, true] }, rows: [
    { id: "1", values: { size: "m", ok: true } }, { id: "2", values: { size: "m", ok: true } },
    { id: "3", values: { size: "s", ok: false } }, { id: "4", values: { size: "m", ok: false } } ] };
  const joint = marginal(rows, ["size", "ok"]);
  assert.deepEqual(joint.cells.map(c => c.values), [["s", false], ["s", true], ["m", false], ["m", true], ["l", false], ["l", true]]);
  assert.deepEqual(joint.cells.map(c => c.count), [1, 0, 1, 2, 0, 0]);
  close(sumOf(joint.cells.map(c => c.probability)), 1);
  assert.equal(joint.total, 4);
  const dataset = { columns: [{ name: "size", labels: ["m", "m", "s", "m"] }, { name: "ok", booleans: [true, true, false, false] }] };
  const inferred = marginal(dataset, ["size", "ok"]);
  assert.deepEqual(inferred.domains, { size: ["l", "m", "s"].filter(v => v !== "l"), ok: [false, true] });
  assert.equal(marginal(dataset, ["ok"]).cells[1].probability, .5);
});

test("tables reject missing values and oversized inputs", () => {
  const one = (values, extra = {}) => ({ rows: [{ id: "1", values }], ...extra });
  assert.throws(() => marginal(one({ a: null }), ["a"]), /missing/);
  assert.throws(() => marginal(one({ a: 1 }, { attributes: ["a", "b"] }), ["a"]), /missing b/);
  assert.throws(() => marginal({ columns: [{ name: "a", values: [1, 2], missing: [1] }] }, ["a"]), /missing/);
  assert.throws(() => marginal({ rows: Array.from({ length: 10_001 }, (_, i) => ({ id: `${i}`, values: { a: 0 } })) }, ["a"]), /row count/);
  const wide = Object.fromEntries(Array.from({ length: 33 }, (_, i) => [`x${i}`, 0]));
  assert.throws(() => marginal(one(wide), ["x0"]), /attributes count/);
  const big = { rows: [{ id: "1", values: { a: 0, b: 0 } }], domains: { a: Array.from({ length: 300 }, (_, i) => i), b: Array.from({ length: 300 }, (_, i) => i) } };
  assert.throws(() => marginal(big, ["a", "b"]), /65536 cells/);
  assert.throws(() => marginal(table, Array.from({ length: 13 }, (_, i) => `x${i}`)), /attributes count/);
  assert.throws(() => marginal(table, ["a", "a"]), /repeat/);
  assert.throws(() => marginal(table, ["nope"]), /Unknown attribute/);
});

test("conditional tables normalize per parent configuration and flag unobserved ones", () => {
  const rows = { domains: { g: ["x", "y", "z"], v: [0, 1] }, rows: [
    { id: "1", values: { g: "x", v: 0 } }, { id: "2", values: { g: "x", v: 1 } }, { id: "3", values: { g: "x", v: 1 } },
    { id: "4", values: { g: "y", v: 0 } } ] };
  const cpt = conditional(rows, "v", ["g"]);
  assert.equal(cpt.cellCount, 6);
  assert.deepEqual(cpt.parentConfigs.map(c => c.parentCount), [3, 1, 0]);
  assert.deepEqual(cpt.parentConfigs.map(c => c.unobserved), [false, false, true]);
  assert.deepEqual(cpt.parentConfigs[2].probabilities, [.5, .5]);
  close(cpt.parentConfigs[0].probabilities[1], 2 / 3);
  assert.deepEqual(cpt.parentConfigs[1].cells, [{ value: 0, count: 1, probability: 1 }, { value: 1, count: 0, probability: 0 }]);
  const root = conditional(table, "a");
  assert.deepEqual(root.parentConfigs[0].parentValues, []);
  close(sumOf(root.parentConfigs[0].probabilities), 1);
  assert.throws(() => conditional(table, "a", ["a"]), /own parent/);
});

test("scoreParents reports exact mutual information, the F surrogate and the Lemma 1 / Theorem 2 sensitivities", () => {
  const entropy = p => -sumOf(p.filter(v => v > 0).map(v => v * Math.log2(v)));
  const probs = (attrs) => marginal(table, attrs).cells.map(c => c.probability);
  const { candidates, best } = scoreParents(table, "b", [[], ["a"], ["d"], ["a", "d"]]);
  const [none, a] = candidates;
  assert.equal(none.mutualInformation, 0);
  close(a.mutualInformation, entropy(probs(["b"])) + entropy(probs(["a"])) - entropy(probs(["a", "b"])));
  assert.ok(candidates[2].mutualInformation < .01 && a.mutualInformation > .2);
  assert.deepEqual(best, { mutualInformation: ["a", "d"], F: ["a"] });
  assert.ok(candidates.every(c => c.relationship === "statistical-dependency" && c.causal === false &&
    c.guarantee === "illustrative-educational-only" && c.rScore >= 0 && c.mutualInformation >= 0));
  close(none.F, -.5);
  const n = table.rows.length;
  close(a.sensitivityI, Math.log2(n) / n + (n - 1) / n * Math.log2(n / (n - 1)));
  close(a.sensitivityF, 1 / n);
  const three = { domains: { x: [0, 1, 2], y: [0, 1] }, rows: [{ id: "1", values: { x: 0, y: 0 } }, { id: "2", values: { x: 1, y: 1 } },
    { id: "3", values: { x: 2, y: 0 } }, { id: "4", values: { x: 2, y: 1 } }] };
  const general = scoreParents(three, "x", [["y"]]).candidates[0];
  assert.equal(general.sensitivityMode, "binary");
  assert.equal(general.F, null);
  const wide = scoreParents({ domains: { x: [0, 1, 2], y: [0, 1, 2] }, rows: three.rows.map(r => ({ id: r.id, values: r.values })) }, "x", [["y"]]).candidates[0];
  assert.equal(wide.sensitivityMode, "general");
  close(wide.sensitivityI, 2 / 4 * Math.log2(2.5) + 3 / 4 * Math.log2(5 / 3));
  assert.throws(() => scoreParents({ domains: { x: [0, 1, 2], y: [0, 1, 2] }, rows: three.rows }, "x", [["y"]], { sensitivityMode: "binary" }), /Binary sensitivity/);
});

test("the F surrogate reproduces Table 3 and matches brute force over every label assignment", () => {
  // Table 3(a) with n = 10: pi = 00 holds six X=0 rows; each other pi holds one X=1 row.
  const configs = ["00", "01", "10", "11"], rows = [];
  for (let i = 0; i < 6; i++) rows.push({ id: `z${i}`, values: { p: "00", x: 0 } });
  for (const p of configs) rows.push({ id: `o${p}`, values: { p, x: 1 } });
  close(scoreParents({ rows }, "x", [["p"]]).candidates[0].F, -.2);
  let state = 11;
  const next = max => (state = (Math.imul(state, 1103515245) + 12345) >>> 0) % max;
  for (let trial = 0; trial < 25; trial++) {
    const k = 2 + next(5), data = [];
    for (let i = 0; i < 12 + next(30); i++) data.push({ id: `${i}`, values: { p: next(k), x: next(2) } });
    const n = data.length, domains = { p: Array.from({ length: k }, (_, i) => i), x: [0, 1] };
    const cells = conditional({ rows: data, domains }, "x", ["p"]).parentConfigs.map(c => c.cells.map(cell => cell.count));
    let best = Infinity;
    for (let mask = 0; mask < 1 << k; mask++) {
      let a = 0, b = 0;
      cells.forEach(([c0, c1], i) => { if (mask >> i & 1) a += c0; else b += c1; });
      best = Math.min(best, Math.max(0, .5 - a / n) + Math.max(0, .5 - b / n));
    }
    close(scoreParents({ rows: data, domains }, "x", [["p"]]).candidates[0].F, -best);
  }
});

test("exponential-mechanism probabilities use Delta = 2(d - 1)S/epsilon and favor higher scores", () => {
  const sets = [[], ["a"], ["d"]], n = table.rows.length;
  const tight = scoreParents(table, "b", sets, { epsilon: 1 }), loose = scoreParents(table, "b", sets, { epsilon: .01 });
  assert.equal(tight.d, 5);
  close(tight.deltaF, 2 * 4 / n);
  close(tight.deltaI, 2 * 4 * tight.candidates[1].sensitivityI);
  for (const key of ["expMechanismI", "expMechanismF"]) {
    close(sumOf(tight.candidates.map(c => c[key])), 1);
    assert.ok(tight.candidates[1][key] > tight.candidates[2][key]);
    assert.ok(loose.candidates[1][key] < tight.candidates[1][key]);
  }
  assert.equal(scoreParents(table, "b", sets).candidates[0].expMechanismF, undefined);
  assert.throws(() => scoreParents(table, "b", sets, { epsilon: 0 }), /epsilon/);
});

test("factorize counts network cells, validates the DAG and applies Lemma 3", () => {
  const f = factorize(table, { dag: chain, epsilon: 1, n: 45_222 });
  assert.deepEqual(f.order, ["a", "b", "c", "d", "e"]);
  assert.equal(f.degree, 2);
  assert.equal(f.jointCells, 32);
  assert.equal(f.networkCells, 2 + 4 + 4 + 2 + 8);
  close(f.compressionRatio, 32 / 20);
  close(f.fractionOfJoint, 20 / 32);
  close(f.minRowsPerCellGain, 32 / 8);
  close(sumOf(f.tables.map(t => t.shareOfNetwork)), 1);
  // d = 5: k = 4 gives 45222 / (1 * 128) = 353 >= 4, so the largest feasible k wins.
  assert.equal(f.chosenK, 4);
  assert.equal(factorize({ a: [0, 1], b: [0, 1], c: [0, 1] }, { n: 100, epsilon: .1 }).chosenK, 0);
  // d = 4: k = 1 needs 200 / (3 * 16) >= 4, but k = 2 and 3 fall to 200 / 64 < 4.
  assert.equal(factorize({ a: [0, 1], b: [0, 1], c: [0, 1], d: [0, 1] }, { n: 200, epsilon: 1 }).chosenK, 1);
  assert.equal(factorize({ a: [0, 1], b: [0, 1, 2] }).jointCells, 6);
  const swapped = chain.map(node => node.attribute === "a" ? { attribute: "a", parents: ["b"] } : node);
  assert.throws(() => factorize(table, { dag: swapped }), /cycle/);
  assert.throws(() => factorize(table, { dag: [{ attribute: "a", parents: ["a"] }, ...chain.slice(1)] }), /cycle/);
  assert.throws(() => factorize(table, { dag: [...chain.slice(0, 4), { attribute: "e", parents: ["zzz"] }] }), /Unknown parent/);
  assert.throws(() => factorize(table, { dag: [...chain.slice(0, 4), { attribute: "zzz", parents: [] }] }), /Unknown attribute/);
  assert.throws(() => factorize(table, { dag: chain.slice(0, 4) }), /every attribute/);
  const reversed = [...chain].reverse();
  assert.deepEqual(factorize(table, { dag: reversed }).order.indexOf("b") > factorize(table, { dag: reversed }).order.indexOf("a"), true);
});

test("perturbMarginals is deterministic, normalized, labeled illustrative and shrinks with epsilon", () => {
  const model = perturbMarginals(table, chain, { epsilon: 1, seed: 9 });
  assert.deepEqual(perturbMarginals(table, chain, { epsilon: 1, seed: 9 }), model);
  assert.notDeepEqual(perturbMarginals(table, chain, { epsilon: 1, seed: 10 }).cpts, model.cpts);
  assert.equal(model.illustrative, true);
  assert.equal(model.guarantee, "illustrative-educational-only");
  assert.equal(model.k, 2);
  close(model.scale, 4 * (5 - 2) / (table.rows.length * 1));
  assert.deepEqual(model.cpts.map(c => c.child), model.order);
  for (const t of model.cpts) for (const config of t.parentConfigs) {
    close(sumOf(config.probabilities), 1);
    assert.ok(config.probabilities.every(p => p >= 0));
  }
  const exact = conditional(table, "b", ["a"]), tiny = perturbMarginals(table, chain, { epsilon: 1e6, seed: 1 }).cpts[1];
  exact.parentConfigs.forEach((config, i) => config.probabilities.forEach((p, x) => assert.ok(Math.abs(p - tiny.parentConfigs[i].probabilities[x]) < 1e-3)));
  // A huge scale clips almost everything; an all-zero parent configuration falls back to uniform.
  const harsh = perturbMarginals({ rows: [{ id: "1", values: { a: 0, b: 0 } }] }, undefined, { epsilon: 1e-9 });
  for (const t of harsh.cpts) for (const config of t.parentConfigs) close(sumOf(config.probabilities), 1);
  assert.throws(() => perturbMarginals(table, chain, {}), /epsilon/);
  assert.throws(() => perturbMarginals(table, chain, { epsilon: 1, k: 5 }), /k must be/);
});

test("sampleNetwork draws in dependency order and returns a population-ready dataset", () => {
  const cpts = [conditional(table, "a"), conditional(table, "b", ["a"]), conditional(table, "c", ["b"])];
  const sample = sampleNetwork(cpts, { count: 4000, seed: 5 });
  assert.equal(sample.rows.length, 4000);
  assert.deepEqual([sample.rows[0].id, sample.rows[3999].id], ["syn-1", "syn-4000"]);
  assert.deepEqual(sampleNetwork(cpts, { count: 4000, seed: 5 }), sample);
  assert.deepEqual(sample.dataset.columns.map(c => c.name), ["a", "b", "c"]);
  assert.ok(sample.dataset.columns[0].values.every(v => v === 0 || v === 1));
  assert.ok(sample.dataset.columns[2].labels.every(v => v === "yes" || v === "no"));
  const fitted = marginal(sample.dataset, ["a", "b"]), truth = marginal(table, ["a", "b"]);
  assert.ok(variationDistance(fitted, truth).tvd < .04);
  const forward = sample.rows.filter(r => r.values.a === 1);
  assert.ok(Math.abs(forward.filter(r => r.values.b === 1).length / forward.length - .8) < .04);
  assert.throws(() => sampleNetwork([cpts[1], cpts[0]], { count: 1 }), /sampled before/);
  assert.throws(() => sampleNetwork(cpts, { count: 0 }), /count/);
  assert.throws(() => sampleNetwork(cpts, { count: 10_001 }), /count/);
});

test("variationDistance is half the L1 gap on aligned distributions", () => {
  assert.deepEqual(variationDistance([.5, .5], [.5, .5]), { tvd: 0, l1: 0 });
  assert.deepEqual(variationDistance([1, 0], [0, 1]), { tvd: 1, l1: 2 });
  close(variationDistance(marginal(table, ["a"]), [.5, .5]).tvd, Math.abs(marginal(table, ["a"]).cells[0].probability - .5));
  assert.throws(() => variationDistance([1], [.5, .5]), /aligned/);
  assert.throws(() => variationDistance([.7, .7], [.5, .5]), /sum to 1/);
  assert.throws(() => variationDistance(marginal(table, ["a"]), marginal(table, ["d"])), /same attributes/);
});

test("compareStages attributes error to approximation, perturbation and sampling", () => {
  const strong = compareStages(table, chain, { epsilon: 5, seed: 2 }), weak = compareStages(table, chain, { epsilon: .05, seed: 2 });
  assert.equal(strong.queries.length, 5 + 10);
  assert.equal(strong.guarantee, "illustrative-educational-only");
  for (const q of strong.queries) {
    for (const key of ["approximationError", "perturbationError", "samplingError", "totalError"]) assert.ok(q[key] >= 0 && q[key] <= 1);
    assert.ok(q.totalError <= q.approximationError + q.perturbationError + q.samplingError + 1e-12);
    for (const stage of ["original", "network", "perturbed", "sampled"]) close(sumOf(q.distributions[stage]), 1);
  }
  assert.ok(weak.perturbationError > strong.perturbationError);
  assert.deepEqual(compareStages(table, chain, { epsilon: 5, seed: 2 }), strong);
  // A -> B holds the entire two-attribute joint, so the exact network adds no approximation error.
  const pair = compareStages({ rows: table.rows.map(r => ({ id: r.id, values: { a: r.values.a, b: r.values.b } })) },
    [{ attribute: "a", parents: [] }, { attribute: "b", parents: ["a"] }], { epsilon: 1, queryAttributes: [["a", "b"]], count: 500 });
  assert.ok(pair.approximationError < 1e-12);
  assert.equal(pair.count, 500);
  assert.ok(compareStages(table, [{ attribute: "a", parents: [] }, { attribute: "b", parents: [] }, { attribute: "c", parents: [] },
    { attribute: "d", parents: [] }, { attribute: "e", parents: [] }], { epsilon: 5 }).approximationError > strong.approximationError);
});
