import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import dynamics from "./viz-dynamics.js";
import viz from "./viz.js";

const { layout } = dynamics;
const quiet = { seeds: [], field: 0, nullclines: 0 };

function checkScene(scene) {
  viz.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  const { marks, width, height } = scene;
  function inside(x, y) {
    assert.ok(x >= 0 && x <= width && y >= 0 && y <= height, `out of bounds: ${x}, ${y}`);
  }
  for (const m of marks) {
    assert.ok(m.id && m.label);
    if (m.points) m.points.forEach(([x, y]) => inside(x, y));
    else if (m.kind === "line") {
      inside(m.x1, m.y1);
      inside(m.x2, m.y2);
    } else if (m.kind === "circle") {
      inside(m.x - m.r, m.y - m.r);
      inside(m.x + m.r, m.y + m.r);
    } else {
      inside(m.x, m.y);
      if (m.kind === "rect") inside(m.x + m.width, m.y + m.height);
    }
  }
}

test("the oscillator projects velocities, zero contours and RK4 trajectories into the same phase plane", () => {
  const config = { model: "oscillator", parameter: 0, seeds: [[1, 0]], yDomain: [-3, 3],
    dt: 0.1, steps: 10, field: 3, nullclines: 8 };
  const scene = layout(config);
  checkScene(scene);
  assert.equal(scene.field.length, 9);
  assert.equal(scene.field[0].velocity[0], -2);
  const arrows = scene.marks.filter(m => m.group === "field");
  assert.equal(arrows.length, 8, "no arbitrary direction at zero velocity");
  const [tail, tip] = arrows[0].points;
  assert.ok(tip[0] < tail[0] && tip[1] < tail[1], "positive y velocity points up on screen");
  for (const [key, index] of [["dx", 1], ["dy", 0]]) {
    assert.equal(scene.nullclines[key].length, 8);
    for (const p of scene.nullclines[key].flat()) assert.equal(p[index], 0);
  }
  const error = ({ trajectories: [path] }) => {
    assert.equal(path.method, "rk4");
    assert.equal(path.times.at(-1), 1);
    const [x, y] = path.points.at(-1);
    return Math.hypot(x - Math.cos(1), y + Math.sin(1));
  };
  assert.ok(error(scene) < 1e-6);
  const refined = layout({ ...config, dt: 0.05, steps: 20 });
  assert.ok(error(refined) < error(scene) / 15, "fourth-order convergence at a fixed time");
  assert.deepEqual(refined.marks.map(m => m.id), scene.marks.map(m => m.id));
  checkScene(viz.interpolate(scene, layout({ ...config, parameter: 0.35 }), 0.5));
  assert.match(scene.summary, /numerical RK4/);
  const edge = layout({ ...config, seeds: [], xDomain: [-2, 0], yDomain: [0, 2], nullclines: 4 });
  assert.equal(edge.nullclines.dx.length, 4);
  assert.equal(edge.nullclines.dy.length, 4);
});

test("bounded paths and their 3D buffers match native phase laws and sample clocks without mutating the registry", () => {
  const D = globalThis.CracktroDynamics;
  const options = { initial: [-.35, 1.1], steps: 32, dt: .1 };
  for (const [model, native, parameters] of [
    ["oscillator", "damped", { gamma: .35 }], ["hopf", "hopf", { mu: .35 }],
    ["unforced-duffing", "duffing", { delta: .8, alpha: -.35, beta: 1, gamma: 0 }],
  ]) {
    const { samples } = D.run(native, { ...options, parameters });
    const { trajectories: [path] } = layout({ ...quiet, model, parameter: .35, steps: options.steps, dt: options.dt,
      seeds: [options.initial], timeDepth: 2 });
    assert.deepEqual(path.points, samples.map(s => s.x));
    assert.deepEqual(path.times, samples.map(s => s.t));
    assert.deepEqual(path.geometry.positions, samples.flatMap(s => [...s.y, (s.t - 1.6) * 2]));
    assert.deepEqual(path.geometry.indices.slice(-4), [30, 31, 31, 32]);
  }
  assert.equal(D.models.duffing.autonomous, false);
  assert.equal(D.models.pitchfork.variables.length, 1);
  assert.equal(D.stability("pitchfork", [0]).type, "unstable");
  assert.equal(layout({ ...quiet, model: "planar-pitchfork" }).equilibria[0].stability, "saddle");
  assert.equal(layout({ ...quiet, parameter: 0, xDomain: [-1.9, 2.1] }).equilibria.length, 1);
  for (const model of ["duffing", "pitchfork"]) assert.throws(() => layout({ model }), /Unknown planar model/);
  assert.throws(() => layout({ model: "hopf", parameter: 11 }), /domain/);
  assert.throws(() => layout({ model: "oscillator", timeDepth: Infinity }), /timeDepth/);
  const [early] = layout({ model: "oscillator", seeds: [[2, 1]], timeDepth: 1 }).trajectories;
  assert.ok(early.escaped);
  assert.equal(early.geometry, undefined, "one sample has no line segments to upload");
});

test("analytical pitchfork branches retain the origin and distinguish saddles from zero real parts", () => {
  const scene = layout({ view: "bifurcation", range: [-1, 1], samples: 3 });
  checkScene(scene);
  const [minus, zero, plus] = scene.sweep;
  assert.deepEqual(scene.sweep.map(row => row.parameter), [-1, 0, 1]);
  assert.deepEqual([minus, zero, plus].map(row => row.equilibria.map(e => e.stability)),
    [["stable"], ["inconclusive"], ["saddle", "stable", "stable"]]);
  assert.deepEqual(plus.equilibria.map(e => e.point), [[0, 0], [-1, 0], [1, 0]]);
  assert.ok(scene.sweep.every(row => row.equilibria.every(e => e.method === "analytical" && e.residual === 0)));
  const shapes = scene.marks.filter(m => m.group === "equilibrium");
  assert.deepEqual(shapes.map(m => m.kind), ["circle", "rect", "polygon", "circle", "circle"]);
  assert.equal(layout({ ...quiet, model: "hopf", parameter: 0 }).equilibria[0].stability, "inconclusive");
  assert.equal(layout({ ...quiet, model: "oscillator", parameter: -0.1 }).equilibria[0].stability, "unstable");
  assert.deepEqual(layout({ ...quiet, xDomain: [0.25, 1] }).equilibria.map(e => e.id), ["right"]);
  for (const model of ["planar-pitchfork", "unforced-duffing"]) {
    const branch = range => layout({ model, view: "bifurcation", range, samples: 7 }).sweep[3];
    assert.equal(branch([-.1, .1]).parameter, 0);
    assert.equal(branch([-.1, .1]).equilibria.length, 1);
    assert.equal(branch([-.1, .1 + Number.EPSILON]).equilibria.length, 3);
  }
});

test("Newton refines off-grid polynomial roots, but does not report a singular continuum as isolated points", () => {
  const model = { dx: [[0, 0, 0, 1], [-1, 1, 0], [1, 1, 2]], dy: [[0.5, 0, 0], [-1, 0, 1]] };
  const scene = layout({ ...quiet, model, parameter: 0.3 });
  assert.equal(scene.equilibria.length, 1);
  const [root] = scene.equilibria;
  assert.equal(root.method, "newton");
  assert.ok(root.residual < 1e-12 && Math.abs(root.point[0] - 0.4) < 1e-12);
  assert.deepEqual([root.point[1], root.trace, root.determinant, root.stability], [0.5, -1.75, 0.75, "stable"]);
  assert.match(scene.summary, /numerical Newton/i);
  const bifurcation = layout({ model, view: "bifurcation", range: [-0.375, 0.375], samples: 3 });
  assert.deepEqual(bifurcation.sweep.map(row => row.equilibria[0].point[0]), [-0.5, 0, 0.5]);
  const slow = { dx: [[-1e-6, 1, 0]], dy: [[-1e-6, 0, 1]] };
  assert.equal(layout({ ...quiet, model: slow }).equilibria[0].stability, "stable", "time units do not change stability");
  const line = layout({ ...quiet, view: "basins", grid: 5, xDomain: [-.001, .001],
    model: { dx: [[1, 2, 0]], dy: [[1, 1, 1]] } });
  assert.deepEqual(line.equilibria, []);
  assert.ok(line.basins.every(b => b.target === null));
  for (const singular of [{ dx: [], dy: [] }, { dx: [[1, 1, 0]], dy: [[2, 1, 0]] }]) {
    const flat = layout({ model: singular, seeds: [] });
    assert.deepEqual(flat.equilibria, []);
    checkScene(flat);
  }
});

test("a stationary polynomial root keeps its identity when new roots appear", () => {
  const model = { dx: [[0, 1, 0, 1], [-1, 3, 0]], dy: [[-1, 0, 1]] };
  const before = layout({ ...quiet, model, parameter: -1 }), after = layout({ ...quiet, model, parameter: 1 });
  assert.equal(after.equilibria.length, 3);
  assert.equal(before.equilibria[0].id, after.equilibria[1].id);
  assert.notEqual(before.equilibria[0].id, after.equilibria[0].id);
});

test("finite-time basins leave the separatrix and unconverged trials unassigned", () => {
  const config = { ...quiet, view: "basins", grid: 5 };
  const scene = layout(config);
  checkScene(scene);
  assert.equal(scene.basins.length, 25);
  for (const { point: [x], target, escaped } of scene.basins) {
    assert.equal(target, x < 0 ? "left" : x > 0 ? "right" : null);
    assert.equal(escaped, false);
  }
  assert.ok(layout({ ...config, steps: 1 }).basins.every(b => b.target === null));
  assert.ok(layout({ ...config, model: "hopf" }).basins.every(b => b.target === null));
  const duffing = layout({ ...config, model: "unforced-duffing", grid: 19, steps: 320 });
  const exits = duffing.basins.filter(b => b.escaped);
  assert.ok(exits.length && exits.every(b => b.target === null));
  const { samples } = globalThis.CracktroDynamics.run("duffing", { steps: 320, dt: .05, initial: exits[0].point,
    parameters: { delta: .8, gamma: 0 } });
  assert.ok(samples.some(s => s.x.some(v => Math.abs(v) > 2)));
  assert.ok(Math.abs(Math.abs(samples.at(-1).x[0]) - 1) < .05, "an exit can later return to a well");
  assert.ok(duffing.basins.some(b => b.point[0] < 0 && b.target === "right"), "initial velocity can cross the barrier");
});

test("sweeps restart each seed and omit exits instead of inventing boundary equilibria", () => {
  const config = { model: { dx: [[0, 0, 0, 1]], dy: [] }, seeds: [[0, 0], [1, 0]], steps: 4, dt: 0.5 };
  const scene = layout({ ...config, view: "sweep", range: [-2, 2], samples: 5 });
  checkScene(scene);
  assert.deepEqual(scene.sweep.map(row => row.endpoints), [
    [null, null], [[-2, 0], [-1, 0]], [[0, 0], [1, 0]], [[2, 0], null], [null, null],
  ]);
  assert.equal(scene.marks.filter(m => m.group === "sweep").length, 5);
  assert.match(scene.summary, /not equilibria/);
  const [escaped] = layout({ ...config, parameter: 2 }).trajectories;
  assert.deepEqual(escaped, { method: "rk4", points: [[0, 0], [1, 0], [2, 0]], times: [0, 0.5, 1], escaped: true });
  const boundary = { ...config, seeds: [[0, 0]], xDomain: [0, .1], dt: .1, steps: 1 };
  assert.deepEqual(layout(boundary).trajectories[0].points, [[0, 0], [.1, 0]]);
  assert.deepEqual(layout({ ...boundary, view: "sweep", range: [0, 1], samples: 3 }).sweep.at(-1).endpoints, [[.1, 0]]);
  assert.equal(layout({ ...boundary, parameter: 1 + 1e-12 }).trajectories[0].escaped, true);
});

test("close stock values and times remain distinct in the labels and history summary", () => {
  const stocks = [{ name: "a" }, { name: "b" }];
  const history = [{ time: 10000, stocks: [10001, 10000] }, { time: 10001, stocks: [10000, 10001] }];
  const scene = layout({ snapshot: { state: { stocks, history } } });
  assert.match(scene.summary, /t=10000 to 10001, \(10001, 10000\) to \(10000, 10001\)/);
  for (const view of [scene, layout({ ...quiet, xDomain: [1, 1.0001] })]) {
    const tick = i => viz.select(view, viz.id("axis", `x${i}`))[0].text;
    assert.notEqual(tick(0), tick(1));
  }
});

test("a real stock-and-flow snapshot preserves model time and stock order without inventing a field", async t => {
  const spec = CracktroSim.dynamics({ interval: 0.5, historyLimit: 3,
    stocks: [{ name: "stock", initial: 5 }, { name: "used", initial: 0 }],
    flows: [{ name: "use", from: "stock", to: "used", rate: { value: 2 } }] });
  const sim = CracktroSim.create({ ...spec, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  await sim.ready;
  await stateAt(sim, 0);
  checkScene(layout({ snapshot: sim.latest() }));
  await sim.step(3);
  await stateAt(sim, 3);
  const snapshot = sim.latest();
  const scene = layout({ snapshot, stocks: ["used", "stock"] });
  checkScene(scene);
  assert.deepEqual(scene.trajectories, [{ method: "snapshot", points: [[1, 4], [2, 3], [3, 2]], times: [0.5, 1, 1.5], escaped: false }]);
  assert.equal(scene.field.length + scene.equilibria.length + scene.basins.length, 0);
  assert.match(scene.summary, /Euler/);
  assert.throws(() => layout({ snapshot, model: "planar-pitchfork" }), /history/);
  assert.throws(() => layout({ snapshot, xDomain: [0, 2] }), /outside/);
  assert.throws(() => layout({ snapshot, stocks: ["stock", "missing"] }), /stocks/);
  assert.throws(() => layout({ snapshot: { ...snapshot, error: "failed" } }), /snapshot/);
});

test("untrusted equations, invalid domains and excessive work fail before rendering", () => {
  for (const config of [
    "x + y", { view: "unknown" }, { view: "history" }, { width: -1 }, { xDomain: [2, 2] }, { yDomain: [1, -1] },
    { model: "constructor" }, { model: () => 0 }, { model: { dx: "x", dy: [] } },
    { model: { dx: [[1, 2, 2]], dy: [] } }, { model: { dx: [[1, 0, 0, Infinity]], dy: [] } },
    { model: { dx: Array(11).fill([1, 0, 0]), dy: [] } }, { parameter: NaN }, { range: [0, Infinity] },
    { seeds: [[0, 3]] }, { seeds: [[null, 0]] }, { steps: 0 }, { dt: 0 }, { dt: 2 }, { field: 33 },
    { nullclines: 97 }, { view: "basins", grid: 65 }, { view: "sweep", samples: 202 }, { view: "sweep", seeds: [] },
  ]) assert.throws(() => layout(config), { name: /^(Range|Type)Error$/ });
  assert.throws(() => layout({ view: "basins", grid: 64, steps: 123 }), /500000/);
  assert.throws(() => layout({ model: { dx: [[1e6, 3, 0, 1e6]], dy: [] }, parameter: 1e6,
    xDomain: [-1e6, 1e6], seeds: [[1e6, 1]], dt: 1 }), /overflow/);
});
