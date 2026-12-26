import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import viz from "./viz.js";
import field from "./viz-field.js";

const { Scene } = createRequire(import.meta.url)("./cracktro3d.js");
const near = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
const constant = v => ({ vectors: [[v, v], [v, v]] });
const plane = { x: [0, 2, 8], y: [-1, 3, 9], values: [[0, 2, 8], [0, 2, 8], [0, 2, 8]] };

function checkScene(scene) {
  viz.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
  assert.equal(new Set(scene.marks.map(m => m.id)).size, scene.marks.length);
  assert.ok(scene.summary);
  for (const m of scene.marks) {
    assert.ok(m.id && m.label);
    const points = m.points ?? (m.kind === "rect" ? [[m.x, m.y], [m.x + m.width, m.y + m.height]]
      : [[m.x - m.r, m.y - m.r], [m.x + m.r, m.y + m.r]]);
    for (const [x, y] of points) {
      assert.ok(x >= 0 && x <= scene.width, `x=${x}`);
      assert.ok(y >= 0 && y <= scene.height, `y=${y}`);
    }
  }
}

test("sampling respects nonuniform node spacing, inclusive endpoints and nearest ties", () => {
  const grid = { ...plane, values: plane.y.map(y => plane.x.map(x => x * y)),
    vectors: plane.y.map(y => plane.x.map(x => [y, x])) };
  assert.deepEqual(field.sample(grid, [5, 4]), { value: 20, vector: [4, 5] });
  assert.deepEqual(field.sample(grid, [5, 4], "nearest"), { value: 24, vector: [3, 8] });
  assert.deepEqual(field.sample(grid, [8, 9]), { value: 72, vector: [9, 8] });
  assert.equal(field.sample(grid, [-.01, 3]), null);
  const n = Number.MAX_VALUE;
  assert.equal(field.sample({ values: [[-n, n], [-n, n]] }, [.5, .5]).value, 0);
});

test("Gaussian peaks sample a scalar and its negative gradient on the same mesh", () => {
  const grid = { x: [-1, 0, 1], y: [-1, 0, 1], peaks: [{ at: [0,0], sigma: 1, amplitude: 2 }] };
  assert.deepEqual(field.sample(grid, [0,0]), { value: 2, vector: [0,0] });
  const weight = 2 * Math.exp(-.5);
  assert.deepEqual(field.sample(grid, [1,0]), { value: weight, vector: [weight,0] });
  assert.deepEqual(field.heightField(grid, 3).positions.slice(12,15), [0,6,0]);
  const large = { x: [0, 1e154], y: [0, 1e154], peaks: [{ at: [0,0], sigma: 1e154, amplitude: 1 }] };
  const probe = field.sample(large, [1e154, 1e154]);
  near(probe.value, Math.exp(-1));
  for (const speed of probe.vector) near(speed * 1e154, probe.value);
  assert.throws(() => field.layout({ ...grid, values: plane.values }), /instead/);
  assert.throws(() => field.layout({ ...grid, peaks: [{ ...grid.peaks[0], sigma: 0 }] }), /sigma/);
});

test("marching cuts join across cells; painted superlevels have the analytic areas", () => {
  const scene = field.layout({ ...plane, levels: [1, 5] });
  checkScene(scene);
  assert.deepEqual(scene.isolines, [1, 5].map(level => ({
    level, closed: false, points: [[level, -1], [level, 3], [level, 9]],
  })));
  const area = ring => ring.reduce((a, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return a + (x * v - y * u) / 2;
  }, 0);
  assert.deepEqual(scene.bands.map(b => b.level), [1, 5]);
  for (const { level, polygons } of scene.bands)
    near(polygons.reduce((a, p) => a + area(p), 0), 10 * (8 - level));
  const moved = field.layout({ ...plane, levels: [1, 5], values: plane.values.map(row => row.map(x => x + .2)) });
  assert.deepEqual(scene.marks.map(m => m.id), moved.marks.map(m => m.id));
  assert.notDeepEqual(scene.isolines, moved.isolines);
  viz.validate(viz.interpolate(scene, moved, .5));
  const scaled = field.layout({ ...plane, values: plane.values.map(row => row.map(x => x * 2)) });
  assert.deepEqual(scaled.marks.map(m => m.id), field.layout(plane).marks.map(m => m.id));
  assert.deepEqual(field.layout({ ...plane, filled: false }).bands, []);
  assert.deepEqual(field.layout({ ...plane, isolines: false }).isolines, []);
  const far = field.layout({ width: 400, height: 400, x: [1e16, 1e16 + 2], values: [[0,2],[0,2]], levels: [1] });
  assert.deepEqual(far.marks.at(-1).points, [[200,20],[200,380]]);
  assert.equal(Math.min(...far.marks[1].points.map(p => p[0])), 200);
});

test("rings close once, duplicate level ridges merge, exact saddles retain four branches", () => {
  const draw = values => field.layout({ values, levels: [0] });
  const peak = draw([[-1,-1,-1],[-1,1,-1],[-1,-1,-1]]);
  assert.equal(peak.isolines.length, 1);
  const [ring] = peak.isolines;
  assert.ok(ring.closed);
  assert.equal(ring.points.length, 5);
  assert.deepEqual(ring.points.at(-1), ring.points[0]);
  const ridge = draw([[-1,0,-1],[-1,0,-1],[-1,0,-1]]);
  assert.deepEqual(ridge.isolines, [{ level: 0, closed: false, points: [[1,0],[1,1],[1,2]] }]);
  const cross = draw([[1,-1],[-1,1]]);
  checkScene(cross);
  assert.equal(cross.bands[0].polygons.length, 2);
  assert.equal(cross.isolines.length, 4);
  for (const { points } of cross.isolines) assert.ok(points.some(([x, y]) => x === .5 && y === .5));
  assert.deepEqual(draw([[0,0],[0,0]]).isolines, []);
  assert.deepEqual(draw([[0,-1],[-1,-1]]).bands[0].polygons, []);
});

test("streamlines trace both ways at unit speed; particles use physical velocity and stop at first exit", () => {
  const seeds = [[.5, .5]], particles = { seeds, dt: .125, steps: 1 };
  const config = { ...constant([2, 0]), width: 18, height: 9, streamlines: { seeds, step: .25 }, particles };
  const before = structuredClone(config);
  const scene = field.layout(config);
  checkScene(scene);
  assert.deepEqual(scene.streamlines, [[[0,.5],[.25,.5],[.5,.5],[.75,.5],[1,.5]]]);
  assert.deepEqual(scene.particles, [[.75, .5]]);
  assert.deepEqual(field.advect(constant([4, 2]), { seeds, dt: 1, steps: 3 }), [[1, .75]]);
  assert.deepEqual(field.advect(constant([-4, -2]), { seeds, dt: 1 }), [[0, .25]]);
  const still = field.layout({ ...config, ...constant([0, 0]) });
  assert.deepEqual(still.particles, seeds);
  assert.deepEqual(still.streamlines, [seeds]);
  assert.deepEqual(still.glyphs, []);
  const row = [[1,0], [-1,0]];
  const sink = field.layout({ vectors: [row,row], streamlines: { seeds: [[.01,.5]], step: .2 } });
  const xs = sink.streamlines[0].map(p => p[0]);
  assert.ok(xs.every((x, i) => (!i || x > xs[i - 1]) && x <= .5));
  assert.ok(xs.at(-1) > .3);
  assert.deepEqual(config, before);
  assert.deepEqual(field.layout(config), scene);
});

test("midpoint transport resolves rotation; glyph lengths share a scale in the projected metric", () => {
  const vortex = { x: [-2, 2], y: [-2, 2], vectors: [[[2,-2],[2,2]],[[-2,-2],[-2,2]]] };
  const [[x, y], center] = field.advect(vortex, { seeds: [[1,0],[0,0]], dt: .01, steps: 100 });
  near(x, Math.cos(1), .00002);
  near(y, Math.sin(1), .00002);
  assert.deepEqual(center, [0, 0]);
  const grid = { ...vortex, vectors: [[[1,1],[2,2]],[[0,0],[0,0]]], width: 440, height: 240 };
  const scene = field.layout(grid);
  checkScene(scene);
  const [a, b] = scene.marks.map(m => m.points);
  near(a[1][0] - a[0][0], 2 * (a[1][1] - a[0][1]));
  near(b[1][0] - b[0][0], 2 * (a[1][0] - a[0][0]));
  assert.deepEqual(field.layout({ ...grid, stride: 2 }).glyphs, [{ at: [-2,-2], vector: [1,1] }]);
  checkScene(field.layout({ ...constant([-0, 1]), values: [[1,0],[0,-1]], heightScale: 0 }));
});

test("height fields make upward-wound Cracktro3D triangles and unit normals on physical axes", () => {
  const flat = field.heightField({ values: [[16777216, 16777217], [16777216, 16777217]] });
  assert.deepEqual(flat.normals.slice(0, 3), [0, 1, 0]);
  const grid = { ...plane, values: plane.y.map(y => plane.x.map(x => 2 * x - y)) };
  const mesh = field.heightField(grid, .5);
  assert.deepEqual(field.layout({ ...grid, heightScale: .5 }).geometry, mesh);
  const scene = new Scene({ geometries: { slope: mesh }, objects: [{ id: "surface", geometry: "slope" }] });
  const { positions, indices, normals } = scene.nodes.get("surface").geometry;
  assert.equal(indices.length, 24);
  assert.deepEqual([...positions.slice(-3)], [8, 3.5, 9]);
  for (let i = 0; i < normals.length; i += 3) {
    near(normals[i], -2/3, 1e-6);
    near(normals[i + 1], 2/3, 1e-6);
    near(normals[i + 2], 1/3, 1e-6);
  }
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(k => 3 * k);
    const up = (positions[b+2] - positions[a+2]) * (positions[c] - positions[a])
      - (positions[b] - positions[a]) * (positions[c+2] - positions[a+2]);
    assert.ok(up > 0);
  }
});

test("PDE history keeps cell centers and actual times; physics deposits count and mean velocity", () => {
  const frame = (time, values) => ({ position: { time }, state: { dx: .5, fields: [{ name: "heat", values }] } });
  const frames = [frame(0, [2, 0]), frame(.05, [1, 1]), frame(.2, [0, 2])];
  const history = field.fromPde1d(frames, "heat");
  assert.deepEqual(history.x, [.25, .75]);
  assert.deepEqual(history.y, [0, .05, .2]);
  near(field.sample(history, [.25, .125]).value, .5);
  assert.throws(() => field.fromPde1d(frames, "missing"), /field/);
  assert.throws(() => field.fromPde1d(frames.toReversed(), "heat"), /increasing/);
  const axes = { x: [0, 4, 6], y: [-1, 3] };
  const bodies = [{ x: 2, y: 1, vx: 5, vy: 2 }, { x: 4, y: 3, vx: 0, vy: -3 }];
  const grid = field.fromPhysics2d({ bodies }, axes);
  assert.deepEqual(grid.values, [[.25,.25,0],[.25,1.25,0]]);
  assert.deepEqual(grid.vectors[1][0], [5,2]);
  near(grid.vectors[1][1][0], 1);
  near(grid.vectors[1][1][1], -2);
  assert.deepEqual(grid.vectors[1][2], [0,0]);
  checkScene(field.layout(grid));
  assert.throws(() => field.fromPhysics2d({ bodies }, { ...axes, y: [0, 2] }), /outside/);
});

test("invalid data, nonfinite results and oversized workloads fail explicitly", () => {
  const flow = constant([1, 0]);
  for (const grid of [{}, { values: [[1, 2]] }, { values: [[1, 2], [0]] }, { ...plane, ...flow },
    { ...plane, x: [0, 0, 1] }, { ...plane, y: [0, 2] }, { values: [[0, 1], [null, 2]] },
    constant([0, NaN]), constant([1]), constant([1, 2, 3]), { ...flow, stride: 0 }, { ...flow, filled: true },
    { ...plane, levels: [1,1] }, { ...plane, levels: [NaN] }, { ...plane, width: 0 }])
    assert.throws(() => field.layout(grid));
  assert.throws(() => field.sample(plane, [1, 2], "cubic"), /nearest/);
  assert.throws(() => field.advect(flow, { seeds: [[2, .1]], dt: 1 }), /outside/);
  assert.throws(() => field.advect(flow, { seeds: [[0, 0]], dt: 0 }), /positive/);
  assert.throws(() => field.advect(constant([1e308, 2]), { seeds: [[0,0]], dt: 4 }), /finite/);
  assert.throws(() => field.layout({ ...constant([0, 1]), x: [0, 1e308], width: 1e-180, stride: 3 }), /projection/);
  assert.throws(() => field.heightField(plane, 1e40), /Float32/);
  assert.throws(() => field.heightField({ ...plane, x: [1, 1 + 1e-10, 2] }), /Float32/);
  assert.throws(() => field.layout({ ...flow, streamlines: { seeds: [[0,0]], steps: 4097 } }), /steps/);
  assert.throws(() => field.layout({ ...flow, streamlines: { seeds: Array(257).fill([0,0]) } }), /integration/);
  const row = Array(256).fill(1);
  assert.throws(() => field.layout({ values: Array(257).fill(row) }), /nodes/);
  assert.throws(() => field.layout({ values: Array(256).fill(row), levels: [0,1] }), /cell-level/);
  assert.throws(() => field.layout({ vectors: Array(17).fill(row.map(() => [0,0])), stride: 1 }), /stride/);
});
