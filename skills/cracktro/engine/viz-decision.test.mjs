import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import decision from "./viz-decision.js";
import viz from "./viz.js";

const { layout } = decision;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} != ${b}`);

function checked(config) {
  const before = structuredClone(config);
  const scene = viz.validate(layout(config));
  assert.deepEqual(config, before);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  const { width, height, marks } = scene;
  const inside = (x, y) => assert.ok(x >= 0 && x <= width && y >= 0 && y <= height, `${x}, ${y}`);
  for (const m of marks) {
    assert.ok(m.label && m.id);
    if (m.points) for (const [x, y] of m.points) inside(x, y);
    else if (m.kind === "line") {
      inside(m.x1, m.y1);
      inside(m.x2, m.y2);
    } else if (m.kind === "circle") {
      inside(m.x - m.r, m.y - m.r);
      inside(m.x + m.r, m.y + m.r);
    } else {
      inside(m.x, m.y);
      if (m.kind === "rect") {
        assert.ok(m.width >= 0 && m.height >= 0);
        inside(m.x + m.width, m.y + m.height);
      }
    }
  }
  return scene;
}

test("the frontier sweep agrees with strict pairwise dominance, including ties, for all four goals", () => {
  const points = [
    { id: "A", x: .25, y: 2 }, { id: "C", x: .75, y: 3.5 }, { id: "B", x: .75, y: 3.5 },
    { id: "D", x: .75, y: 3 }, { id: "E", x: 1, y: 3.5 }, { id: "F", x: 1, y: 4 },
  ];
  for (const gx of ["min", "max"]) for (const gy of ["min", "max"]) {
    const dominates = (a, b) => {
      const dx = (a.x - b.x) * (gx === "min" ? 1 : -1), dy = (a.y - b.y) * (gy === "min" ? 1 : -1);
      return dx <= 0 && dy <= 0 && (dx < 0 || dy < 0);
    };
    const scene = checked({ points, goals: [gx, gy], width: 113, height: 78 });
    for (const p of scene.points) {
      const witnesses = points.filter(a => dominates(a, p));
      assert.equal(scene.frontier.includes(p.id), witnesses.length === 0);
      if (witnesses.length) assert.ok(witnesses.some(a => a.id === p.dominatedBy));
      else assert.equal(p.dominatedBy, null);
    }
  }
  const scene = checked({ points });
  assert.deepEqual(scene.frontier, ["A", "B", "C", "F"]);
  assert.deepEqual(scene.tradeoffs, [
    { from: "A", to: "B", dx: .5, dy: 1.5 }, { from: "B", to: "F", dx: .25, dy: .5 },
  ]);
  const changed = checked({ points: [...points].reverse().map(p => p.id === "D" ? { ...p, y: 5 } : p) });
  const ids = s => s.marks.filter(m => m.kind === "circle").map(m => m.id).sort();
  assert.deepEqual(ids(scene), ids(changed));
  assert.deepEqual(changed.frontier, ["A", "D"]);
  assert.deepEqual(checked({ points: [{ id: "only", x: -0, y: -7 }] }).frontier, ["only"]);
});

function area(polygons) {
  return polygons.reduce((sum, ring) => sum + ring.reduce((s, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return s + (x * v - y * u) / 2;
  }, 0), 0);
}

test("interpolated boundaries, filled cells and iterates share physical coordinates and an upward y axis", () => {
  const trajectory = [[10, -5], [11.5, 1], [12, -2]];
  const config = { surface: [[0, 2, 4], [1, 3, 5]], xDomain: [10, 14], yDomain: [-5, 1], threshold: 2.5, trajectory };
  const scene = checked(config);
  near(area(scene.feasible), 12);
  assert.deepEqual(scene.boundary, [[[12, -2], [11.5, 1]], [[12.5, -5], [12, -2]]]);
  const path = scene.marks.find(m => m.kind === "polyline" && m.group === "trajectory");
  assert.deepEqual(path.points[2], scene.marks.find(m => m.group === "boundary").points[0]);
  assert.ok(path.points[1][1] < path.points[0][1]);
  const single = checked({ surface: [[-1, -1, 1], [-1, -1, 1]], threshold: 0 });
  const earlier = checked({ surface: [[1, -1, 1], [1, -1, 1]], threshold: 0 });
  const lastBoundary = s => s.marks.filter(m => m.group === "boundary").at(-1);
  assert.deepEqual(lastBoundary(earlier), lastBoundary(single));
  assert.deepEqual(checked({ trajectory: [[2, 3], [2, 3]] }).trajectory, [[2, 3], [2, 3]]);
  const flat = [[2, 2], [2, 2]];
  assert.equal(area(checked({ surface: flat, threshold: 2 }).feasible), 1);
  assert.deepEqual(checked({ surface: flat, threshold: 3 }).feasible, []);
  assert.deepEqual(checked({ surface: flat }).boundary, []);
  const saddle = checked({ surface: [[1, -1], [-1, 1]], threshold: 0 });
  near(area(saddle.feasible), .5);
  assert.equal(saddle.boundary.length, 4);
});

test("edge equalities, narrow domains and close thresholds preserve the sampled decision", () => {
  const corner = checked({ surface: [[1, 1], [1, 0]], threshold: 1 });
  assert.equal(area(corner.feasible), 0);
  assert.equal(corner.boundary.length, 2);
  const ridge = checked({ surface: [[1, 0, 1], [1, 0, 1]], threshold: 0 });
  assert.deepEqual(ridge.boundary, [[[1, 0], [1, 1]]]);
  const narrow = checked({ surface: [[0, 1], [0, 1]], threshold: .5, xDomain: [1, 1 + Number.EPSILON] });
  for (const tile of viz.select(narrow, "response")) near(tile.width, 259.2);
  for (const [x] of viz.select(narrow, "boundary")[0].points) near(x, 348.8);
  const response = checked({ surface: Array(2).fill([.9999998, .99999995]), threshold: .9999999 });
  assert.match(viz.select(response, viz.id("text", "key"))[0].text, /0\.9999999 \| 0\.9999998 to 0\.99999995/);
  const plane = checked({ points: [{ id: "a", x: 1e8, y: 0 }, { id: "b", x: 1.001e8, y: 1 }] });
  const [lo, hi] = ["x0", "x1"].map(k => viz.select(plane, viz.id("text", k))[0]);
  assert.notEqual(lo.text, hi.text);
  assert.notEqual(lo.label, hi.label);
});

test("tornado ranks endpoint spans without reversing the input settings or hiding same-side changes", () => {
  const factors = [{ id: "same", low: 11, high: 14 }, { id: "reverse", low: 14, high: 8 }];
  const { factors: ranked, marks } = checked({ baseline: 10, factors });
  assert.deepEqual(ranked, [
    { ...factors[1], lowChange: 4, highChange: -2, span: 6 },
    { ...factors[0], lowChange: 1, highChange: 4, span: 3 },
  ]);
  const base = marks.find(m => m.kind === "line").x1;
  const [low, high, a, b] = marks.filter(m => m.kind === "rect");
  near(low.x, base);
  near(high.x + high.width, base);
  near(low.width, high.width * 2);
  assert.ok(a.x === base && b.x === base && a.y + a.height < b.y);
  const flat = checked({ baseline: 0, factors: [{ id: "flat", low: 0, high: 0 }] });
  assert.ok(flat.marks.filter(m => m.kind === "rect").every(m => m.width === 0));
});

async function completed(t, spec) {
  const sim = CracktroSim.create({ ...spec, seed: 42, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  await sim.ready;
  const initial = await stateAt(sim, 0);
  assert.throws(() => layout({ state: initial }), /completed/);
  await sim.step();
  return stateAt(sim, 1);
}

test("a completed Monte Carlo frame plots experiment spread, not uncertainty of the mean", async t => {
  const state = await completed(t, CracktroSim.monteCarlo({ batch: 32, experiments: [
    { name: "fixed", inputs: [{ kind: "constant", value: 1 }] },
    { name: "variable", inputs: [{ kind: "uniform", min: 2, max: 4 }] },
  ] }));
  const scene = checked({ state });
  assert.deepEqual(scene.frontier, ["fixed", "variable"]);
  near(scene.points[1].x, Math.sqrt(state.results[1].variance));
  near(scene.points[1].y, state.results[1].mean);
  assert.deepEqual(checked({ state, goals: ["min", "min"] }).frontier, ["fixed"]);
  assert.throws(() => layout({ state: { ...state, samples: 1 } }), /trials/);
});

for (const family of ["linear", "logistic"]) {
  test(`the ${family} surface reproduces predictions from a completed two-predictor regression`, async t => {
    const x = [-1, -1, 0, 0, 1, 1], y = [0, 1, 0, 1, 0, 1];
    const z = family === "linear" ? x.map((u, i) => 3 + 2 * u - 5 * y[i]) : [0, 0, 0, 1, 1, 1];
    const state = await completed(t, CracktroSim.regression({
      data: { columns: [{ name: "x", values: x }, { name: "y", values: y }, { name: "z", values: z }] },
      predictors: ["x", "y"], response: "z", family, ridge: 1, predict: [.5, 1],
    }));
    const config = { state, xDomain: [-1, 1], yDomain: [0, 1], threshold: .5 };
    const result = checked(config);
    near(result.surface.at(-1)[24], state.prediction.estimate);
    assert.ok(result.boundary.length);
    if (family === "logistic") assert.ok(result.surface.flat().every(p => p >= 0 && p <= 1));
    assert.throws(() => layout({ state }), /xDomain/);
  });
}

test("decision surfaces retain the fitted response near a large predictor offset", async t => {
  const base = 1e15, x = [0, 0, 16, 16, 32, 32].map(v => base + v), y = [0, 1, 0, 1, 0, 1];
  const z = x.map((v, i) => v - base + y[i] + .01);
  const state = await completed(t, CracktroSim.regression({
    data: { columns: [{ name: "x", values: x }, { name: "y", values: y }, { name: "z", values: z }] },
    predictors: ["x", "y"], response: "z", predict: [base, 0],
  }));
  const config = { state, xDomain: [base, base + 32], yDomain: [0, 1], threshold: .005 };
  const scene = checked(config);
  near(scene.surface[0][0], state.prediction.estimate);
  assert.equal(scene.boundary.length, 0);
  assert.match(layout({ ...config, state: { ...state, standardized: undefined } }).summary, /lose precision/);
});

test("rejects incomplete, conflicting, unbounded and non-finite inputs before returning a scene", () => {
  const p = { id: "p", x: 1, y: 2 }, points = [p], surface = [[0, 1], [1, 2]];
  for (const config of [
    {}, { points: [] }, { points: [p, p] }, { points: [{ ...p, y: null }] },
    { points, goals: ["min", "lower"] }, { points, xDomain: [2, 3] }, { points, yDomain: [2, 2] },
    { points, surface }, { points, threshold: 0 }, { state: { report: { engine: "regression", step: 0 } } },
    { surface: [[0, 1], [1]] }, { surface: [[0, 1], [1, NaN]] }, { surface, threshold: Infinity },
    { surface, trajectory: [[1, 2]] }, { trajectory: [] }, { trajectory: [[1, 0, 1]] },
    { baseline: 0, factors: [{ id: "f", low: -1e308, high: 1e308 }] },
    { factors: [{ id: "unknown", low: 1, high: 2 }] }, { points, width: 0 },
  ]) assert.throws(() => layout(config));
  assert.throws(() => layout({ points: Array(2049) }), /2048/);
  assert.throws(() => layout({ surface: Array(65).fill(Array(65)) }), /4096/);
  assert.throws(() => layout({ trajectory: Array(1025) }), /1024/);
  assert.throws(() => layout({ baseline: 0, factors: Array(25) }), /24/);
});

const { spatialSearch, simplexProject, simplexInvert, beliefUpdate, beliefBounds, beliefSearch } = decision;
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const corridors = {
  bounds: [[0, 10], [0, 10]], start: [1, 5], goal: { center: [9, 5], radius: .6 }, stepSize: 1, iterations: 500,
  obstacles: [
    { id: "wall-low", kind: "rect", min: [4.5, 0], max: [5.5, 1.6] },
    { id: "wall-mid", kind: "rect", min: [4.5, 3.4], max: [5.5, 6.6] },
    { id: "wall-high", kind: "rect", min: [4.5, 8.4], max: [5.5, 10] },
  ],
};

function assertTree(search) {
  const byId = new Map(search.nodes.map(n => [n.id, n]));
  assert.equal(search.nodes[0].id, "n0");
  assert.equal(search.nodes[0].parent, null);
  near(search.nodes[0].cost, 0);
  for (const node of search.nodes.slice(1)) {
    const p = byId.get(node.parent);
    assert.ok(p, `${node.id} has a parent`);
    assert.ok(Math.abs(node.cost - p.cost - dist(node.position, p.position)) < 1e-9, `${node.id} cost`);
    let hops = 0, at = node;
    while (at.parent !== null) { at = byId.get(at.parent); assert.ok(++hops <= search.nodes.length, "cycle"); }
    assert.equal(at.id, "n0");
  }
}

function crossesBox(o, a, b) {
  for (let i = 0; i <= 4000; i++) {
    const t = i / 4000, p = a.map((v, k) => v + t * (b[k] - v));
    if (p.every((v, k) => v >= o.min[k] && v <= o.max[k])) return true;
  }
  return false;
}

test("RRT* keeps an acyclic tree whose edges are obstacle-free and whose costs follow every rewire", () => {
  const search = spatialSearch(corridors);
  assertTree(search);
  assert.ok(search.rewires.length > 0, "the fixture rewires");
  for (const r of search.rewires) assert.ok(r.newCost < r.oldCost);
  const byId = new Map(search.nodes.map(n => [n.id, n]));
  for (const node of search.nodes.slice(1)) {
    const p = byId.get(node.parent);
    for (const o of search.obstacles) assert.ok(!crossesBox(o, p.position, node.position), `${node.id} crosses ${o.id}`);
    assert.ok(dist(p.position, node.position) <= 1 + 1e-9, "edges never exceed stepSize");
  }
  assert.ok(search.bestCost !== null && search.bestPath[0] === "n0");
  assert.equal(search.bestCost, byId.get(search.bestPath.at(-1)).cost);
  assert.ok(dist(byId.get(search.bestPath.at(-1)).position, corridors.goal.center) <= corridors.goal.radius);
  for (const state of search.milestones.states) {
    assert.ok(state.nodes.length > 0);
    const ids = new Map(state.nodes.map(n => [n.id, n]));
    for (const n of state.nodes.slice(1)) {
      assert.ok(Math.abs(n.cost - ids.get(n.parent).cost - dist(n.position, ids.get(n.parent).position)) < 1e-9);
    }
  }
  assert.deepEqual(search.edges.map(e => e.id), search.nodes.slice(1).map(n => `edge:${n.id}`));
});

test("rewiring is an explicit parent change that descendants inherit", () => {
  const search = spatialSearch(corridors);
  const rewired = search.rewires[0];
  const events = search.trace.filter(t => t.rewired.includes(rewired.nodeId));
  assert.ok(events.length > 0);
  assert.ok(["rewire", "improvement"].includes(events[0].kind) || events[0].rewired.length > 0);
  const node = search.nodes.find(n => n.id === rewired.nodeId);
  assert.ok(node.cost <= rewired.newCost + 1e-9);
  assert.equal(search.trace.at(-1).kind, "convergence");
  assert.equal(search.trace[0].kind, "initial");
});

test("RRT* is no costlier than RRT on average across two corridors, RRG is also valid", () => {
  const total = algorithm => {
    let sum = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = spatialSearch({ ...corridors, algorithm, seed });
      assert.notEqual(s.bestCost, null, `${algorithm} seed ${seed} reaches the goal`);
      sum += s.bestCost;
    }
    return sum;
  };
  assert.ok(total("rrt*") <= total("rrt") + 1e-9);
  const rrg = spatialSearch({ ...corridors, algorithm: "rrg" });
  assertTree(rrg);
  assert.ok(rrg.edges.length >= rrg.nodes.length - 1);
  assert.ok(rrg.edges.every(e => e.id.startsWith("edge:")));
});

test("spatial search is deterministic and a shorter run is a prefix of a longer one", () => {
  const a = spatialSearch(corridors), b = spatialSearch(corridors);
  assert.deepEqual(a, b);
  const short = spatialSearch({ ...corridors, iterations: 120 });
  assert.deepEqual(a.nodes.filter(n => n.step <= 120).map(n => n.position), short.nodes.map(n => n.position));
  assert.deepEqual(a.costHistory.length, 502);
  assert.notDeepEqual(spatialSearch({ ...corridors, seed: 2 }).nodes, a.nodes);
});

test("collision checks are exact: thin walls and tangent balls are never missed", () => {
  const wall = {
    bounds: [[0, 10], [0, 10]], start: [1, 5], goal: { center: [9, 5], radius: .5 }, stepSize: 9, iterations: 300,
    obstacles: [{ kind: "box", min: [5, 0], max: [5, 4.5] }, { kind: "box", min: [5, 5.5], max: [5, 10] }],
  };
  for (const algorithm of ["rrt", "rrt*", "rrg"]) {
    const s = spatialSearch({ ...wall, algorithm });
    const at = new Map(s.nodes.map(n => [n.id, n.position]));
    for (const e of s.edges) {
      const a = at.get(e.source), b = at.get(e.target);
      if ((a[0] - 5) * (b[0] - 5) < 0) {
        const y = a[1] + (b[1] - a[1]) * (5 - a[0]) / (b[0] - a[0]);
        assert.ok(y > 4.5 && y < 5.5, `${algorithm} crosses the zero-thickness wall at y=${y}`);
      }
    }
    assert.ok(s.rejected.length > 0);
  }
  const ball = { bounds: [[0, 4], [0, 4]], start: [0, 0], goal: { center: [3.5, 3.5], radius: .4 },
    obstacles: [{ kind: "circle", center: [2, 1], radius: 1 }], iterations: 1 };
  assert.throws(() => spatialSearch({ ...ball, start: [2, 0] }), /obstacle-free/);
});

test("3D spatial search stays feasible and exposes depth geometry", () => {
  const config = {
    bounds: [[0, 10], [0, 10], [0, 10]], start: [1, 1, 1], goal: { center: [9, 9, 9], radius: 1.2 },
    obstacles: [{ id: "slab", kind: "box", min: [4, 0, 0], max: [6, 10, 7] }, { id: "orb", kind: "sphere", center: [7.5, 7.5, 7.5], radius: 1 }],
    iterations: 700, stepSize: 1.5, seed: 3,
  };
  const s = spatialSearch(config);
  assert.equal(s.dimensions, 3);
  assertTree(s);
  const byId = new Map(s.nodes.map(n => [n.id, n.position]));
  for (const n of s.nodes.slice(1)) for (const o of s.obstacles) {
    if (o.kind === "box") assert.ok(!crossesBox(o, byId.get(n.parent), n.position));
    else assert.ok(!crossesBall(o, byId.get(n.parent), n.position));
  }
  assert.equal(s.geometry3D.nodePositions.length, s.nodes.length * 3);
  assert.equal(s.geometry3D.treePositions.length, s.edges.length * 6);
  const flat = spatialSearch(corridors).geometry3D;
  assert.ok(flat.nodePositions.every(Number.isFinite));
  const scene = checked({ search: config });
  assert.equal(scene.view, "search");
  assert.match(scene.summary, /projected/);
});

function crossesBall(o, a, b) {
  for (let i = 0; i <= 4000; i++) {
    const t = i / 4000;
    if (dist(a.map((v, k) => v + t * (b[k] - v)), o.center) <= o.radius) return true;
  }
  return false;
}

test("search scenes carry stable identities, topology and a best path", () => {
  const scene = checked({ search: corridors, showDensity: true, width: 520, height: 360 });
  const search = scene.search;
  const edges = scene.marks.filter(m => m.group === "tree" || m.group === "rewired");
  assert.equal(edges.length, search.edges.length);
  const byId = new Map(search.nodes.map(n => [n.id, n]));
  for (const m of edges) assert.ok(byId.has(m.topology));
  assert.ok(scene.marks.some(m => m.group === "rewired"));
  assert.ok(scene.marks.some(m => m.group === "best-path" && m.kind === "polyline"));
  assert.ok(scene.marks.some(m => m.group === "density"));
  assert.ok(scene.marks.some(m => m.group === "goal"));
  assert.deepEqual(scene.marks.filter(m => m.group === "obstacle").length, 3);
  assert.equal(new Set(scene.marks.map(m => m.id)).size, scene.marks.length);
  checked({ search: { ...corridors, algorithm: "rrg", iterations: 80 } });
  checked({ search: { ...corridors, obstacles: [{ kind: "circle", center: [0, 0], radius: 3 }, { kind: "box", min: [9, 9], max: [12, 12] }] } });
  assert.throws(() => layout({ search: corridors, simplex: {} }), /one of/);
  assert.throws(() => layout({ search: corridors, points: [] }), /search or simplex/);
});

test("spatial search validates its inputs", () => {
  const bad = patch => () => spatialSearch({ ...corridors, ...patch });
  assert.throws(bad({ start: [11, 5] }), /inside bounds/);
  assert.throws(bad({ start: [5, 5] }), /obstacle-free/);
  assert.throws(bad({ dimensions: 3 }), /dimensions/);
  assert.throws(bad({ algorithm: "a*" }), /algorithm/);
  assert.throws(bad({ iterations: 2501 }), /iterations/);
  assert.throws(bad({ goalBias: .6 }), /goalBias/);
  assert.throws(bad({ stepSize: 0 }), /stepSize/);
  assert.throws(bad({ goal: { center: [9, 5], radius: 0 } }), /radius/);
  assert.throws(bad({ densityGrid: 3 }), /densityGrid/);
  assert.throws(bad({ obstacles: [{ kind: "sphere", center: [1, 1], radius: 1 }] }), /3 dimensions/);
  assert.throws(bad({ obstacles: [{ id: "a", kind: "rect", min: [0, 0], max: [1, 1] }, { id: "a", kind: "rect", min: [2, 2], max: [3, 3] }] }), /Duplicate/);
});

const tiger = {
  states: ["left", "right"], actions: ["listen", "open-left", "open-right"], observations: ["hear-left", "hear-right"],
  transitions: { listen: [[1, 0], [0, 1]], "open-left": [[.5, .5], [.5, .5]], "open-right": [[.5, .5], [.5, .5]] },
  observationProbs: { listen: [[.85, .15], [.15, .85]], "open-left": [[.5, .5], [.5, .5]], "open-right": [[.5, .5], [.5, .5]] },
  rewards: { listen: [-1, -1], "open-left": [-100, 10], "open-right": [10, -100] }, discount: .95,
};

test("belief projection normalizes, rejects invalid beliefs and inverts barycentric coordinates", () => {
  const p = simplexProject([.2, .3, .5]);
  near(p.belief.reduce((s, v) => s + v, 0), 1);
  const inv = simplexInvert(p.point);
  assert.ok(inv.inside);
  inv.belief.forEach((v, i) => assert.ok(Math.abs(v - p.belief[i]) < 1e-9));
  near(simplexProject([1 / 3, 1 / 3, 1 / 3]).entropy, Math.log2(3));
  assert.equal(simplexProject([0, 1, 0]).entropy, 0);
  assert.deepEqual(simplexProject([1, 0, 0]).point, [320, 44]);
  assert.equal(Object.is(simplexProject([1, 0, -0]).belief[2], -0), false);
  assert.equal(simplexInvert([0, 0]).inside, false);
  assert.throws(() => simplexProject([1.2, -.2, 0]), /nonnegative/);
  assert.throws(() => simplexProject([.5, .2, .2]), /sum to 1/);
  assert.throws(() => simplexProject([.5, .5]), /3 entries/);
  assert.throws(() => simplexProject([1, 0, 0], [[0, 0], [1, 1], [2, 2]]), /collinear/);
  const custom = [[0, 0], [10, 0], [0, 10]];
  assert.deepEqual(simplexProject([0, 1, 0], custom).point, [10, 0]);
});

test("belief updates apply Bayes' rule and keep hidden state apart from belief", () => {
  const u = beliefUpdate(tiger, [.5, .5], "listen", "hear-left", "right");
  near(u.observationProb, .5);
  near(u.posterior[0], .85);
  near(u.posterior.reduce((s, v) => s + v, 0), 1);
  assert.equal(u.hiddenState, "right");
  assert.deepEqual(beliefUpdate(tiger, [.5, .5], "listen", "hear-left").posterior, u.posterior);
  assert.ok(u.entropyAfter < u.entropyBefore);
  near(u.expectedImmediateReward, -1);
  const chain = beliefUpdate(tiger, u.posterior, "listen", "hear-left");
  assert.ok(chain.posterior[0] > .96);
  assert.equal(beliefUpdate(tiger, [1, 0], "listen", "hear-right").impossible, false);
  const sharp = { ...tiger, observationProbs: { ...tiger.observationProbs, listen: [[1, 0], [0, 1]] } };
  const none = beliefUpdate(sharp, [1, 0], "listen", "hear-right");
  assert.deepEqual([none.impossible, none.observationProb, none.posterior, none.entropyAfter], [true, 0, null, null]);
  assert.throws(() => beliefUpdate(tiger, [.6, .6], "listen", "hear-left"), /sum to 1/);
  assert.throws(() => beliefUpdate(tiger, [.5, .5], "wait", "hear-left"), /Unknown action/);
  assert.throws(() => beliefUpdate(tiger, [.5, .5], "listen", "hear-left", "nowhere"), /hidden state/);
  assert.throws(() => beliefUpdate({ ...tiger, transitions: { ...tiger.transitions, listen: [[.9, 0], [0, 1]] } }, [.5, .5], "listen", "hear-left"), /sum to 1/);
});

test("the sawtooth upper bound interpolates between corners and interior points", () => {
  const base = { alphas: [{ id: "floor", action: "a", values: [0, 0] }], corners: [0, 10], upperPoints: [{ belief: [.5, .5], value: 3 }] };
  near(beliefBounds({ ...base, belief: [.5, .5] }).upperBound, 3);
  near(beliefBounds({ ...base, belief: [.25, .75] }).upperBound, 6.5);
  near(beliefBounds({ ...base, belief: [0, 1] }).upperBound, 10);
  near(beliefBounds({ ...base, belief: [1, 0] }).upperBound, 0);
  const b = beliefBounds({ ...base, belief: [.25, .75] });
  assert.equal(b.bestAlphaId, "floor");
  near(b.gap, 6.5);
  assert.ok(b.consistent);
});

test("action pruning is strict: ties are kept and strictly dominated actions are pruned", () => {
  const config = {
    alphas: [{ id: "A", action: "a", values: [1, 1] }, { id: "B", action: "b", values: [0, 0] }],
    corners: [2, 2], belief: [.5, .5],
  };
  const row = (r, action) => r.actions.find(x => x.action === action);
  const tie = beliefBounds({ ...config, actionBounds: { a: { lower: 1, upper: 2 }, b: { lower: 0, upper: 1 } } });
  assert.equal(row(tie, "b").prunedBy, null);
  assert.equal(row(tie, "a").prunedBy, null);
  const strict = beliefBounds({ ...config, actionBounds: { a: { lower: 1, upper: 2 }, b: { lower: 0, upper: .9 } } });
  assert.equal(row(strict, "b").prunedBy, "a");
  assert.equal(row(strict, "a").prunedBy, null);
  assert.throws(() => beliefBounds({ ...config, actionBounds: { a: { lower: 3, upper: 2 } } }), /exceeds/);
});

test("backed-up bounds, observation priorities and policy grids stay consistent", () => {
  const search = beliefSearch({ model: tiger, initialBelief: [.5, .5], steps: 12, maxDepth: 3 });
  const config = { model: tiger, alphas: search.alphas, corners: search.beliefs.length ? [200, 200] : [0, 0],
    upperPoints: search.upperPoints, belief: [.5, .5], resolution: 20 };
  const b = beliefBounds(config);
  assert.ok(b.consistent && b.lowerBound <= b.upperBound);
  assert.equal(b.observations.length, 2);
  near(b.observations.reduce((s, o) => s + o.probability, 0), 1);
  for (const o of b.observations) near(o.weightedGap, o.probability * o.gap);
  assert.equal(b.policyGrid.points.length, 21);
  assert.equal(b.policyGrid.regions.reduce((s, r) => s + r.count, 0), 21);
  for (const p of b.policyGrid.points) assert.ok(p.lowerBound <= p.upperBound + 1e-9 && p.gap >= 0);
  const three = beliefBounds({ alphas: [{ id: "x", action: "a", values: [0, 1, 2] }, { id: "y", action: "b", values: [2, 1, 0] }],
    corners: [3, 3, 3], belief: [1 / 3, 1 / 3, 1 / 3], resolution: 6 });
  assert.equal(three.policyGrid.points.length, 28);
  assert.deepEqual(three.policyGrid.regions.map(r => r.action).sort(), ["a", "b"]);
  assert.ok(three.policyGrid.points.every(p => p.point.every(Number.isFinite)));
  assert.throws(() => beliefBounds({ ...config, resolution: 3 }), /resolution/);
});

test("recorded solver rows give gap convergence milestones without a solver runtime", () => {
  // Synthetic rows shaped like AdaCompNUS/sarsop log output (time, lower, upper, #alpha, #beliefs).
  const recorded = [
    [0, -20, 92.9, 4, 1], [.01, -6.4, 61.2, 9, 14], [.03, 2.1, 38.7, 14, 33], [.06, 7.3, 21.5, 20, 61],
    [.1, 11.6, 16.2, 22, 80], [.2, 14.8, 15.9, 22, 115], [.4, 18.8, 19.0, 25, 190], [.9, 19.3, 19.3005, 25, 330],
  ].map(([time, lowerBound, upperBound, alphas, beliefs]) => ({ time, lowerBound, upperBound, alphas, beliefs }));
  const s = beliefSearch({ recorded, precision: .001, maxMilestones: 5 });
  assert.equal(s.kind, "recorded");
  assert.equal(s.rows.length, recorded.length);
  assert.ok(s.rows.every(r => r.lowerBound <= r.upperBound && r.gap >= 0));
  assert.equal(s.converged, true);
  assert.ok(s.gapReduction > 90);
  assert.ok(s.milestones.states.length <= 5);
  assert.equal(s.milestones.states[0].kind, "initial");
  assert.equal(s.milestones.states.at(-1).kind, "convergence");
  assert.equal(s.milestones.states.at(-1).finalGap ?? s.milestones.states.at(-1).gap, s.finalGap);
  assert.throws(() => beliefSearch({ recorded: [{ time: 0, lowerBound: 2, upperBound: 1 }] }), /exceeds/);
  assert.throws(() => beliefSearch({ recorded: [{ time: 1, lowerBound: 0, upperBound: 1 }, { time: 0, lowerBound: 0, upperBound: 1 }] }), /nondecreasing/);
  assert.throws(() => beliefSearch({}), /recorded rows or a model/);
});

test("the illustrative belief search tightens bounds monotonically and says it is not SARSOP", () => {
  const s = beliefSearch({ model: tiger, initialBelief: [.5, .5], steps: 25, maxDepth: 3 });
  assert.equal(s.kind, "illustrative-point-based");
  assert.equal(s.implementsSarsop, false);
  assert.match(s.note, /does not implement SARSOP/);
  for (let i = 0; i < s.rows.length; i++) {
    assert.ok(s.rows[i].lowerBound <= s.rows[i].upperBound + 1e-9);
    if (i) {
      assert.ok(s.rows[i].gap <= s.rows[i - 1].gap + 1e-9);
      assert.ok(s.rows[i].lowerBound >= s.rows[i - 1].lowerBound - 1e-9);
    }
  }
  assert.ok(s.finalGap < s.initialGap);
  assert.ok(s.beliefs.some(b => b.explored) && s.beliefs.some(b => b.reachable && !b.explored));
  assert.equal(s.beliefs[0].id, "b0");
  const ids = new Set(s.beliefs.map(b => b.id));
  assert.ok(s.edges.every(e => ids.has(e.source) && ids.has(e.target)));
  for (const b of s.beliefs) near(b.belief.reduce((x, v) => x + v, 0), 1);
  assert.equal(s.milestones.states.at(-1).kind, "convergence");
  assert.throws(() => beliefSearch({ model: { ...tiger, rewards: undefined }, initialBelief: [.5, .5] }), /rewards/);
});

test("simplex scenes draw policy regions, search nodes, trajectory and a distinct hidden state", () => {
  const states = ["a", "b", "c"];
  const cube = { alphas: [{ id: "x", action: "left", values: [0, 1, 2] }, { id: "y", action: "right", values: [2, 1, 0] }], corners: [3, 3, 3] };
  const scene = checked({ width: 560, height: 360, simplex: {
    states, belief: [.2, .3, .5], hiddenState: "b", bounds: cube,
    trajectory: [[1 / 3, 1 / 3, 1 / 3], [.5, .3, .2], [.8, .1, .1]],
  } });
  assert.equal(scene.view, "simplex");
  for (const group of ["simplex", "policy", "trajectory", "belief", "hidden", "legend"])
    assert.ok(scene.marks.some(m => m.group === group), group);
  assert.match(scene.summary, /hidden true state b/);
  assert.match(scene.summary, /not the hidden state|separate/);
  assert.equal(scene.marks.filter(m => m.group === "policy").length, 91);
  assert.throws(() => layout({ simplex: { states: ["a", "b"] } }), /states/);
  assert.throws(() => layout({ simplex: { states, hiddenState: "z" } }), /hiddenState/);
  assert.throws(() => layout({ simplex: { states, search: { model: tiger, initialBelief: [.5, .5] } } }), /three states/);
  const cycle = { states, actions: ["stay", "shift"], observations: ["x", "y"],
    transitions: { stay: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], shift: [[0, 1, 0], [0, 0, 1], [1, 0, 0]] },
    observationProbs: { stay: [[.8, .2], [.5, .5], [.2, .8]], shift: [[.5, .5], [.5, .5], [.5, .5]] },
    rewards: { stay: [1, 0, -1], shift: [-.2, -.2, -.2] }, discount: .9 };
  const searched = checked({ simplex: { search: { model: cycle, initialBelief: [.4, .3, .3], steps: 8 }, hiddenState: 0 } });
  assert.ok(searched.marks.some(m => m.group === "explored") && searched.marks.some(m => m.group === "reachable"));
  assert.match(searched.summary, /Not the full SARSOP/);
  assert.equal(searched.search.implementsSarsop, false);
});
