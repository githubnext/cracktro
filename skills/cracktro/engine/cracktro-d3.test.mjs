import test from "node:test";
import assert from "node:assert/strict";
import V from "./viz.js";
import C from "./cracktro-d3.js";

const { d3 } = C;
const ids = scene => scene.marks.map(m => m.id);
const find = (scene, id) => scene.marks.find(m => m.id === id);

function bars(states, extra = {}) {
  return C.compile({
    states, summary: (_, i) => `state ${i}`,
    setup(root) { root.attr("viewBox", "0 0 400 200"); root.append("g").attr("class", "bars"); },
    draw(root, data) {
      const x = d3.scaleBand().domain(data.map(d => d.k)).range([0, 400]);
      const t = root.transition().duration(600);
      root.select(".bars").selectAll("rect").data(data, d => d.k).join(
        enter => enter.append("rect").attr("x", d => x(d.k)).attr("width", x.bandwidth()).attr("y", 200).attr("height", 0),
        update => update,
        exit => exit.transition(t).attr("y", 200).attr("height", 0).remove())
        .transition(t).delay((_, i) => i * 200).attr("x", d => x(d.k)).attr("width", x.bandwidth())
        .attr("y", d => 200 - d.v).attr("height", d => d.v);
    },
    ...extra,
  });
}

test("the data() key is the observable mark identity", () => {
  const { scenes, warnings } = bars([[{ k: "a", v: 30 }, { k: "b", v: 50 }], [{ k: "b", v: 80 }, { k: "c", v: 20 }]]);
  assert.deepEqual(warnings, []);
  assert.deepEqual(ids(scenes[0]), ["g.bars/rect[a]", "g.bars/rect[b]"]);
  assert.deepEqual(ids(scenes[1]), ["g.bars/rect[b]", "g.bars/rect[c]"]);
  assert.equal(find(scenes[1], "g.bars/rect[b]").x, 0, "the kept key moves instead of fading");
  assert.deepEqual(find(scenes[1], "g.bars/rect[c]").enter, { y: 200, height: 0 });
  assert.deepEqual(scenes[1].exits.map(m => [m.id, m.y, m.height]), [["g.bars/rect[a]", 200, 0]]);
  assert.deepEqual(find(scenes[1], "g.bars/rect[c]").window, [0.25, 1], "delay staggers within the step");
  assert.equal(find(scenes[0], "g.bars/rect[a]").window, undefined);
  const mid = V.interpolate(scenes[0], scenes[1], 0.5);
  assert.deepEqual(mid.marks.map(m => m.id), ["g.bars/rect[a]", "g.bars/rect[b]", "g.bars/rect[c]"]);
});

test("ids survive clear-and-redraw and do not depend on creation order", () => {
  const draw = (root, data) => {
    root.selectAll("*").remove();
    root.selectAll("circle").data(data, d => d).join("circle").attr("r", d => d);
  };
  const plain = C.compile({ summary: "c", states: [[1, 2], [2, 3]], draw });
  assert.deepEqual(plain.scenes.map(ids), [["circle[1]", "circle[2]"], ["circle[2]", "circle[3]"]]);
  const shifted = C.compile({ summary: "c", states: [[1, 2], [2, 3]], draw, setup: root => root.append("g").append("g") });
  assert.deepEqual(shifted.scenes.map(ids), plain.scenes.map(ids));
});

test("unkeyed object joins and duplicate keys are reported", () => {
  const unkeyed = C.compile({ summary: "u", states: [[{ v: 1 }, { v: 2 }]],
    draw: (root, data) => root.selectAll("rect").data(data).join("rect").attr("width", d => d.v).attr("height", 1) });
  assert.deepEqual(ids(unkeyed.scenes[0]), ["rect", "rect:1"]);
  assert.match(unkeyed.warnings.join(), /without a key/);
  const dup = C.compile({ summary: "d", states: [[{ id: "a" }, { id: "a" }]],
    draw: (root, data) => root.selectAll("rect").data(data, d => d.id).join("rect").attr("width", 1).attr("height", 1) });
  assert.equal(new Set(ids(dup.scenes[0])).size, 2);
  assert.match(dup.warnings.join(), /duplicate join key "a"/);
  assert.throws(() => C.compile({ ...unkeyed, strict: true, summary: "u", states: [[{ v: 1 }, { v: 2 }]],
    draw: (root, data) => root.selectAll("rect").data(data).join("rect") }), /strict mode/);
});

test("axes key ticks by value and keep author typography", () => {
  const { scenes } = C.compile({
    summary: "axis", states: [[0, 100], [0, 200]],
    setup: root => root.append("g").attr("class", "y").attr("font-size", 12),
    draw(root, domain) {
      const y = d3.scaleLinear().domain(domain).range([200, 0]);
      root.select(".y").transition().duration(500).call(d3.axisLeft(y).ticks(2));
    },
  });
  const label = find(scenes[0], "g.y/g.tick[100]/text");
  assert.equal(label.text, "100");
  assert.equal(label.fontSize, 12);
  assert.equal(label.anchor, "end");
  assert.equal(find(scenes[1], "g.y/g.tick[100]/text").y < label.y, false, "tick 100 moves down as the domain grows");
  const entering = find(scenes[1], "g.y/g.tick[200]/text").enter;
  assert.equal(entering.opacity, 1e-6);
  assert.ok(entering.y < 0, "a new tick enters from where the old scale would have put it, as in D3");
});

test("helpers match D3 v7 outputs", () => {
  const root = d3.hierarchy({ children: [6, 6, 4, 3, 2, 2, 1].map(v => ({ v })) }).sum(d => d.v ?? 0);
  d3.treemap().size([600, 400])(root);
  assert.deepEqual(root.leaves().map(n => [n.x0, n.y0, n.x1, n.y1].map(v => +v.toFixed(3))), [[0, 0, 300, 200], [0, 200, 300, 400],
    [300, 0, 471.429, 233.333], [471.429, 0, 600, 233.333], [300, 233.333, 540, 316.667], [300, 316.667, 540, 400], [540, 233.333, 600, 400]]);
  assert.deepEqual(d3.scaleLinear().domain([0, 97]).nice().ticks(5), [0, 20, 40, 60, 80, 100]);
  assert.deepEqual([d3.format(",.0f")(1234567.8), d3.format(".1%")(0.256), d3.format("~s")(15300), d3.format("+.2f")(-3.14159)],
    ["1,234,568", "25.6%", "15.3k", "−3.14"]);
  assert.deepEqual(d3.pie()([3, 1, 2]).map(a => [a.index, +a.startAngle.toFixed(6), +a.endAngle.toFixed(6)]),
    [[0, 0, 3.141593], [2, 5.235988, 6.283185], [1, 3.141593, 5.235988]]);
  assert.deepEqual(d3.stack().keys(["a", "b"])([{ a: 1, b: 2 }, { a: 3, b: 4 }]).map(s => s.map(p => [p[0], p[1]])), [[[0, 1], [0, 3]], [[1, 3], [3, 7]]]);
});

test("paths flatten to fixed sample counts and counting text tweens", () => {
  const { scenes } = C.compile({
    summary: "p", states: [[1, 3, 2], [2, 1, 4]],
    setup: root => { root.append("path").attr("class", "line").attr("fill", "none").attr("stroke", "red"); root.append("text").attr("class", "n").text("0"); },
    draw(root, values, d3) {
      const line = d3.line((_, i) => i * 50, d => d * 10).curve(d3.curveMonotoneX);
      root.select(".line").datum(values).transition().attr("d", line);
      root.select(".n").transition().tween("text", function () {
        const i = d3.interpolateNumber(+this.textContent, d3.sum(values) * 100);
        return t => { this.textContent = d3.format(",d")(i(t)); };
      });
    },
  });
  const [a, b] = scenes.map(s => find(s, "path.line"));
  assert.equal(a.kind, "polyline");
  assert.equal(a.points.length, b.points.length);
  assert.equal(find(scenes[1], "text.n").count, true);
  assert.equal(find(scenes[1], "text.n").text, "700");
  assert.equal(V.interpolate(scenes[0], scenes[1], 0.5).marks.find(m => m.id === "text.n").text, "650");
});

test("compile is deterministic and refuses unsafe or live-only APIs", () => {
  const states = [[{ k: "a", v: 30 }], [{ k: "a", v: 60 }, { k: "b", v: 10 }]];
  assert.deepEqual(bars(states), bars(states));
  const run = draw => () => C.compile({ summary: "x", states: [0], draw });
  assert.throws(run(root => root.append("div").html("<b>x</b>")), /html/);
  assert.throws(run(root => root.append("rect").attr("onclick", "alert(1)")), C.Error);
  assert.throws(run(root => root.append("a").attr("href", "https://example.com")), C.Error);
  assert.throws(run((_, __, d3) => d3.timer(() => {})), /timers do not exist/);
  assert.throws(run((_, __, d3) => d3.forceSimulation()), /CracktroViz.compute/);
  assert.throws(run((_, __, d3) => d3.geoMercator()), /not available/);
  assert.throws(run(() => Promise.resolve()), /synchronous/);
});

test("story reuses describe() for summaries and keeps scenes out of slide spreads", () => {
  const previous = globalThis.window;
  globalThis.window = { CracktroDeck: { stepper: (n, o) => ({ steps: () => [0, n], describe: o.describe }) } };
  try {
    const host = { getAttribute: () => null };
    const out = C.story({ host, states: [[{ k: "a", v: 1 }], [{ k: "a", v: 2 }]], describe: i => `Week ${i + 1}`,
      draw: (root, data) => root.selectAll("rect").data(data, d => d.k).join("rect").attr("width", d => d.v).attr("height", 1) });
    assert.deepEqual(out.scenes.map(s => s.summary), ["Week 1", "Week 2"]);
    assert.deepEqual(Object.keys({ ...out }).sort(), ["describe", "graph", "steps"]);
    assert.equal(out.graph.viz.scenes, out.scenes);
  } finally {
    globalThis.window = previous;
  }
});

test("scientific helpers: directed links, barycentric simplex, polygons, statistical scales, tidy tree, facets, callouts and topology attributes", () => {
  const simplex = d3.barycentric().extent([[0, 0], [200, 180]]);
  const p = simplex([0.5, 0.3, 0.2]);
  const inv = simplex.invert(p);
  assert.ok(Math.abs(inv[0] - 0.5) < 1e-9 && Math.abs(inv[1] - 0.3) < 1e-9 && Math.abs(inv[2] - 0.2) < 1e-9);
  assert.equal(simplex.ticks(4).length, 9);
  assert.match(simplex.outline(), /^M.*Z$/);

  const sq = [[0, 0], [0, 10], [10, 10], [10, 0]];
  assert.equal(Math.abs(d3.polygonArea(sq)), 100);
  assert.deepEqual(d3.polygonCentroid(sq), [5, 5]);
  assert.equal(d3.polygonLength(sq), 40);
  assert.equal(d3.polygonContains(sq, [5, 5]), true);
  assert.equal(d3.polygonContains(sq, [15, 5]), false);
  const hull = d3.polygonHull([[0, 0], [5, 5], [10, 0], [10, 10], [0, 10], [3, 4]]);
  assert.equal(hull.length, 4);

  const sym = d3.scaleSymlog().constant(2).domain([-100, 100]).range([0, 200]);
  assert.equal(sym(0), 100);
  assert.ok(Math.abs(sym.invert(sym(24)) - 24) < 1e-9);
  const div = d3.scaleDiverging([-1, 0, 2], d3.interpolateNumber(0, 1));
  assert.equal(div(0), 0.5);
  assert.equal(div(2), 1);
  const quant = d3.scaleQuantile().domain([1, 2, 3, 4, 10, 20, 30, 40]).range(["q1", "q2", "q3", "q4"]);
  assert.equal(quant(1), "q1");
  assert.equal(quant(40), "q4");
  assert.equal(quant.quantiles().length, 3);
  assert.equal(d3.schemeOkabeIto.length, 8);

  const bern = d3.randomBernoulli.source(d3.randomLcg(42))(0.7);
  const draws = Array.from({ length: 100 }, bern);
  assert.ok(draws.every(v => v === 0 || v === 1) && d3.sum(draws) > 50);
  const exp = d3.randomExponential.source(d3.randomLcg(42))(2);
  assert.ok(exp() > 0);

  // Asymmetric cousin subtrees stay non-overlapping without emitting a warning in strict mode.
  const treeRoot = d3.hierarchy({
    id: "r", children: [
      { id: "a", children: [{ id: "a1" }, { id: "a2" }, { id: "a3" }] },
      { id: "b", children: [{ id: "b1", children: [{ id: "b1x" }, { id: "b1y" }] }] },
    ],
  });
  const compiled = C.compile({
    strict: true,
    summary: "scientific chart",
    states: [
      { parentOfN2: "n1", weight: 4 },
      { parentOfN2: "n0", weight: 10 },
    ],
    draw(root, state) {
      root.selectAll("*").remove();
      d3.tree().size([300, 160])(treeRoot);
      const depth1 = treeRoot.descendants().filter(n => n.depth === 1);
      assert.ok(depth1[0].x < depth1[1].x);
      const cells = d3.facetGrid(["one", "two"], { width: 320, height: 120, columns: 2, gap: 20 });
      assert.equal(cells.length, 2);
      const nodes = { n0: [20, 40], n1: [120, 20], n2: [220, 60] };
      const arrow = d3.linkDirected().sourceRadius(8).targetRadius(8).width(d => d.w);
      root.append("g").attr("class", "edges").selectAll("path")
        .data([{ id: "n2", source: nodes[state.parentOfN2], target: nodes.n2, parent: state.parentOfN2, w: state.weight }], d => d.id)
        .join("path")
        .attr("d", arrow)
        .attr("fill", "#0072b2")
        .attr("data-topology", d => d.parent)
        .attr("data-viz-group", "search-tree");
      root.append("circle").attr("cx", state.weight * 10).attr("cy", 80).attr("r", 5)
        .attr("data-via", "100,20");
      root.append("g").attr("class", "note").call(d3.callout, { x: 220, y: 60, dx: 24, dy: -18, label: "Rewired", detail: state.parentOfN2 });
    },
  });
  assert.deepEqual(compiled.warnings, []);
  const e0 = find(compiled.scenes[0], "g.edges/path[n2]");
  const e1 = find(compiled.scenes[1], "g.edges/path[n2]");
  assert.equal(e0.kind, "polygon");
  assert.equal(e0.points.length, 7);
  assert.equal(e0.points.length, e1.points.length, "weighted directed arrows keep constant vertex count");
  assert.equal(e0.topology, "n1");
  assert.equal(e1.topology, "n0");
  assert.equal(e0.group, "search-tree");
  const mid = V.interpolate(compiled.scenes[0], compiled.scenes[1], 0.25);
  assert.ok(find(mid, "g.edges/path[n2]").opacity < 1, "topology change fades parent replacement instead of sweeping across obstacles");
  assert.deepEqual(find(compiled.scenes[1], "circle").via, [[100, 20]]);
  assert.equal(find(compiled.scenes[1], "g.note/text.callout-detail").text, "n0");
});
