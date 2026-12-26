import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import "./phase-render.js";

const { Scene } = createRequire(import.meta.url)("./cracktro3d.js");
const R = globalThis.CracktroDynamics.render;
const trace = { id: "orbit", kind: "continuous", samples: Array.from({ length: 5 }, (_, i) =>
  ({ t: i, x: [i, i*i, -1], y: [i, i*i] })) };
const observed = { ...trace, kind: "observed", id: "measurement" };
const bounds = [[0, 4], [0, 16]];
const glyphs = [{ at: [1, 4], delta: [-1, 8] }, { at: [1, 1], delta: [0, 0] }];

test("portable projection shares chart coordinates, limits history and leaves full state alone", () => {
  const snapshot = structuredClone(trace);
  const plot = R.geometry([trace], { width: 80, height: 160, bounds, glyphs, progress: .75, history: 2 });
  assert.deepEqual(plot.paths, [{ id: trace.id, kind: trace.kind, style: "continuous",
    start: 2, points: [[40,120,0],[60,70,0]] }]);
  assert.deepEqual(plot.arrows[0], { from: [20,120,0], to: [0,40,0] });
  const scalar = { ...observed, samples: trace.samples.map(s => ({ ...s, y: [s.y[1]] })) };
  assert.deepEqual(R.geometry([scalar], { bounds, progress: 0 }).paths[0].points, [[0,360,0]]);
  assert.deepEqual(trace, snapshot);
});

test("irregular times use the last reached sample and state interventions split the path", () => {
  const run = { ...trace, samples: trace.samples.map((sample, i) => ({
    ...sample, t: [0, 1, 8, 9, 10][i], event: i === 2 ? { state: sample.x } : undefined,
  })) };
  assert.equal(R.geometry([run], { progress: .6 }).paths[0].points.length, 2);
  assert.deepEqual(R.geometry([run]).paths.map(path => path.start), [0,2]);
  const { scene, options } = R.scene([run], { bounds, glyphs });
  const live = new Scene(scene);
  live.sample(1, {}, null, options.update);
  const line = live.nodes.get("phase-trails").geometry;
  assert.equal(line.count, 6);
  live.sample(1, { values: { "--history": 1, "--fieldVisibility": 0 } }, null, options.update);
  assert.equal(line.count, 0);
  assert.equal(live.nodes.get("phase-vectors").opacity, 0);
});

test("aligned graph index wins when a float32 fraction rounds down across a sample", () => {
  const run = { ...trace, samples: Array.from({ length: 11 }, (_, t) => ({ t, y: [t,t], x: [t,t] })) };
  const progress = Math.fround(.7);
  assert.equal(R.geometry([run], { progress, sampleIndex: 7 }).paths[0].points.length, 8);
  const { scene, options } = R.scene([run]);
  const live = new Scene(scene);
  live.sample(1, { values: { "--progress": progress, "--sampleIndex": 7 } }, null, options.update);
  assert.equal(live.nodes.get("phase-trails").geometry.count, 14);
});

test("midpoint advection uses raw rates, rejects unsupported portraits and removes escaping seeds", () => {
  const flow = { size: 2, bounds: [[-1,1],[-1,1]], vectors: [[-1,1],[-1,-1],[1,1],[1,-1]] };
  const view = R.advection({ flow }, [[.6,0],[.95,.95]], { dt: .05, steps: 32 });
  const [[x,y], escaped] = view.sample();
  assert.ok(Math.abs(x - .6*Math.cos(1.6)) < .001 && Math.abs(y + .6*Math.sin(1.6)) < .001);
  assert.equal(escaped, null);
  assert.throws(() => R.advection({}, [[0,0]], { dt: .1 }), /continuous/);
  assert.throws(() => R.advection({ flow }, [[0,0]], { dt: .1, steps: 200 }), /128/);
});

test("Cracktro3D discards an aborted load, then reuses the prepared trajectories on re-entry", async () => {
  let calls = 0;
  const { scene, options } = R.scene(async () => { calls++; return [trace]; }, { bounds });
  const first = new AbortController();
  const pending = options.prepare(first);
  first.abort();
  await pending;
  assert.equal(scene.objects.length, 0);
  await options.prepare(new AbortController());
  await options.prepare(new AbortController());
  assert.equal(calls, 2);
  const live = new Scene(scene);
  live.sample(1, { values: { "--sampleIndex": 2 } }, null, options.update);
  assert.equal(live.nodes.get("phase-trails").geometry.count, 4);
});

test("Cracktro3D samples a bounded prefix on every seek and instances a static vector field once", () => {
  const { scene, options } = R.scene([trace, observed], { bounds, glyphs, channel: "--orbit", history: 3 });
  const live = new Scene(scene);
  const sample = progress => live.sample(1, { values: { "--orbit": progress } }, null, options.update);
  sample(1);
  const heads = live.nodes.get("phase-heads"), arrows = live.nodes.get("phase-vectors");
  const line = live.nodes.get("phase-trails").geometry, points = live.nodes.get("phase-observed");
  assert.equal(heads.count, 2);
  assert.equal(arrows.count, 1);
  const first = arrows.version;
  assert.deepEqual([...arrows.instances.slice(12,15)], [-.5,-.5,0]);
  assert.deepEqual([...arrows.instances.slice(0,3)], [-.5,1,0]);
  assert.deepEqual([...line.positions], [0,-.5,0, .5,.125,0, .5,.125,0, 1,1,0]);
  assert.equal(points.count, 3);
  assert.deepEqual([...heads.instances.slice(12,15)], [1,1,0]);
  sample(0);
  assert.equal(line.count, 0);
  assert.equal(points.count, 1);
  assert.deepEqual([...heads.instances.slice(12,15)], [-1,-1,0]);
  sample(.5);
  assert.equal(line.count, 4);
  assert.deepEqual([...heads.instances.slice(12,15)], [0,-.5,0]);
  assert.equal(arrows.version, first);
});

test("stochastic and observed samples use different marks; nullclines and equilibria share coordinates", () => {
  const random = { ...trace, stochastic: true };
  const overlays = { bounds, width: 40, height: 160, nullclines: [[[[0,0],[2,4]]], []],
    equilibria: [{ type: "saddle", x: [2,4] }, { type: "stable", x: [1,1] }] };
  const flat = R.geometry([random, observed], overlays);
  assert.deepEqual(flat.paths.map(p => p.style), ["stochastic","observed"]);
  assert.deepEqual(flat.guides[0].segments, [[[0,160,0],[20,120,0]]]);
  assert.equal(flat.guides[2].type, "saddle");
  const { scene, options } = R.scene([random, observed], overlays);
  const live = new Scene(scene);
  live.sample(.25, {}, null, options.update);
  assert.equal(live.nodes.has("phase-trails"), false);
  assert.equal(live.nodes.get("phase-stochastic").count, 5);
  assert.notDeepEqual(live.nodes.get("phase-observed").geometry.positions,
    live.nodes.get("phase-stochastic").geometry.positions);
  assert.equal(live.nodes.get("phase-equilibria").geometry.count, 16);
});

test("a third projection axis changes depth; a map shows iterates without inventing paths", () => {
  const discrete = { ...trace, kind: "discrete", samples: trace.samples.map(s => ({ ...s, y: s.x })) };
  const { scene, options } = R.scene([discrete], { bounds: [...bounds, [-2, 2]] });
  const live = new Scene(scene);
  live.sample(1, {}, null, options.update);
  assert.equal(live.nodes.has("phase-trails"), false);
  assert.equal(live.nodes.get("phase-samples").geometry.count, 5);
  assert.deepEqual([...live.nodes.get("phase-heads").instances.slice(12,15)], [1,1,-.5]);
});

test("scalar reference clamps, quantizes and distinguishes class IDs from magnitudes", () => {
  const grid = { width: 3, height: 1, values: [-3, 0, 3], range: [-1,1], colors: ["#000000", "#ffffff"] };
  assert.deepEqual([...R.raster(grid)], [0,0,0,255, 128,128,128,255, 255,255,255,255]);
  const classes = { ...grid, values: [1,0,1], palette: ["#abcdef", "#020304"] };
  assert.deepEqual([...R.raster(classes)], [2,3,4,255, 171,205,239,255, 2,3,4,255]);
  assert.throws(() => R.raster({ ...classes, values: [1,0,2] }), /class/);
  assert.throws(() => R.raster({ ...grid, values: [0,NaN,1] }), /finite/);
  assert.throws(() => R.raster({ ...grid, width: 513, values: Array(513).fill(0) }, "low"), /512/);
});

test("bad coordinates, duplicate keys and unbounded jobs fail before drawing", () => {
  assert.throws(() => R.geometry([trace, trace]), /unique/);
  assert.throws(() => R.geometry([trace], { bounds: [[1,1], [-1,1]] }), /bounds/);
  assert.throws(() => R.scene([trace], { channel: "clock" }), /channel/);
  assert.throws(() => R.scene([trace], { glyphs: Array(1025).fill(glyphs[0]), quality: "low" }), /1024/);
  assert.throws(() => R.geometry([trace], { progress: Infinity }), /finite/);
  assert.throws(() => R.geometry([trace], { ink: "url(https://example.test)" }), /rrggbb/);
});

test("hybrid routes preserve the measured quantity at both ends, not just a screen position", () => {
  const sample = { key: "run:7", u: 3, v: 4, t: 7, x: 5, y: -2, z: 8, parameter: .3, other: .8,
    x0: 2, y0: 2, dx: 1, dy: -2, response: 10, label: "recovered", color: "#00aa88" };
  for (const [kind, source, spatial, target] of [
    ["simulation-phase", [3,4], [5,-2,7], [5,-2]],
    ["time-state", [7,5], [5,-2,7], [5,-2]],
    ["field-motion", [2,2], [3,0,7], [5,-2]],
    ["phase-bifurcation", [5,-2], [5,-2,.3], [.3,5]],
    ["sweep-regime", [.3,10], [.3,.8,10], [.3,.8]],
    ["attractor-projection", [5,-2,8], [5,-2,8], [5,-2]],
    ["perturbation-displacement", [3,4], [3,-4,5], [3,-4]],
  ]) {
    const { marks } = R.transition(kind, [sample]);
    assert.deepEqual(marks[0], { key: "run:7", sourceKey: "run:7", targetKey: "run:7",
      label: "recovered", color: "#00aa88", source, spatial, target });
  }
});

test("aggregate keys support fan-in and fan-out and reject contradictory correspondences", () => {
  const rows = [0,1].map(i => ({ key: `run-${i}`, x: i, y: -i, cx: .5, cy: -.5, targetKey: "bin-1", density: .8,
    sourceKey: "baseline", x0: 0, y0: 0, run: i }));
  const aggregate = R.transition("population-density", rows);
  assert.deepEqual(aggregate.marks.map(m => m.targetKey), ["bin-1","bin-1"]);
  const scatter = R.transition("trajectory-ensemble", rows);
  assert.deepEqual(scatter.marks.map(m => m.sourceKey), ["baseline","baseline"]);
  const pose = progress => scatter.sample({ values: { "--progress": progress } });
  assert.deepEqual(pose(0).points[0], pose(0).points[1]);
  assert.notDeepEqual(pose(1).points[0], pose(1).points[1]);
  assert.throws(() => R.transition("trajectory-ensemble", [rows[0], { ...rows[1], x0: 5 }]), /inconsistent/);
  assert.throws(() => R.transition("population-density", [rows[0], rows[0]]), /unique/);
  assert.throws(() => R.transition("population-density", [rows[0], { ...rows[1], density: .1 }]), /inconsistent/);
});

test("binding uses art tokens and the existing graph for forward, back and native endpoints", t => {
  globalThis.CracktroArt = createRequire(import.meta.url)("./art-direction.js");
  t.after(() => { delete globalThis.CracktroArt; });
  const host = { dataset: {} }, calls = [];
  const family = "data-topographic";
  const view = R.transition("time-state", [{ key: "run-0", t: 0, x: 1, y: -1 }], {
    family, domains: { t: [0,1], x: [-1,1], y: [-1,1] }, channel: "--reveal-1",
  });
  assert.equal(view.marks[0].color, globalThis.CracktroArt.registry.families[family].ink);
  const graph = view.bind(host, { render() { calls.push(host.dataset.endpoint); } });
  assert.equal(graph.scene3D.host, host);
  const live = new Scene(view.scene);
  for (const amount of [0, .25, 1, .5, 0]) {
    const frame = { values: { "--reveal-1": amount } };
    graph.render(frame);
    live.sample(1, frame, null, graph.scene3D.options.update);
    const xyz = live.nodes.get("phase-keys").instances.slice(12,15);
    assert.deepEqual(xyz, new Float32Array(view.sample(frame).points[0]));
  }
  assert.deepEqual(calls, ["source","spatial","target","spatial","source"]);
  assert.throws(() => view.bind(host, graph), /one spatial layer/);
});

test("a potential lift requires explicit model support, rewrites the mesh on seek, never runs a model", () => {
  const rows = [0,1,2,3].map(i => ({ key: `site-${i}`, x: i % 2, y: i >> 1, potential: i * i }));
  const model = { kind: "continuous", potential() { assert.fail("the renderer must not run equations"); } };
  assert.throws(() => R.transition("contour-potential", rows), /declared model potential/);
  assert.throws(() => R.transition("contour-potential", rows, { model, columns: 3 }), /rectangular/);
  const lift = R.transition("contour-potential", rows, { model, columns: 2, channel: "--lift" });
  const live = new Scene(lift.scene);
  const seek = amount => {
    const frame = { values: { "--lift": amount } };
    live.sample(1, frame, null, lift.options.update);
    return lift.sample(frame);
  };
  const start = seek(0);
  const mesh = live.nodes.get("phase-surface").geometry;
  const flat = mesh.positions.slice();
  assert.equal(start.endpoint, "source");
  assert.equal(seek(.5).endpoint, "spatial");
  assert.notDeepEqual(mesh.positions, flat);
  assert.equal(seek(1).endpoint, "target");
  assert.deepEqual(seek(0), start);
  assert.deepEqual(mesh.positions, flat);
});
