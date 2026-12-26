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
