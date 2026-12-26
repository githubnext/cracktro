import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import "./phase-observations.js";

const O = globalThis.CracktroDynamics.observations;
const near = (x, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(x - expected) <= tolerance, `${x} ≉ ${expected}`);
const observations = (values, id = "series", dt = 1) => O.fromSnapshots(
  values.map((x, i) => ({ position: { time: i * dt }, state: { x } })),
  { id, time: "time", fields: values[0].map((_, i) => ({ name: `x${i}`, unit: "1", path: `x.${i}` })) });

test("a real event-clock worker yields only published observations, not hidden state", async t => {
  const worker = nodeWorker(new URL("../sim/work-queue.js", import.meta.url));
  const sim = CracktroSim.create({ name: "queue", worker, seed: 9, config: { workers: 2 } });
  t.after(() => sim.close());
  await sim.ready;
  const snapshots = [];
  for (let step = 1; step <= 4; step++) {
    await sim.step();
    await stateAt(sim, step);
    snapshots.push(sim.latest());
  }
  const trace = O.fromSnapshots(snapshots, { id: "queue", time: "time", seed: 9, stochastic: true,
    fields: [{ name: "queued", unit: "jobs" }, { name: "busy", unit: "workers", domain: [0, 2] }],
    project: x => [x[0] + x[1]],
  });
  assert.equal(trace.kind, "observed");
  assert.equal(trace.source.runId, sim.runId);
  assert.throws(() => O.ensemble([trace, { ...trace, id: "copy" }]), /same run twice/);
  assert.deepEqual(trace.samples, snapshots.map(({ position, state }) => ({
    t: position.time, x: [state.queued, state.busy], y: [state.queued + state.busy],
  })));
  assert.throws(() => O.delay(trace), /uniform sampling/);
});

test("a seeded Monte Carlo trajectory retains support and pointwise uncertainty, never a zero-width first interval", async t => {
  const spec = CracktroSim.monteCarlo({ batch: 1, experiments: [
    { name: "wait", inputs: [{ kind: "normal", mean: 8, sd: 2 }] },
  ] });
  const sim = CracktroSim.create({ ...spec, seed: 10, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  await sim.ready;
  const snapshots = [];
  for (const step of [1, 32, 8192]) {
    await sim.step(step - (snapshots.at(-1)?.position.step ?? 0));
    await stateAt(sim, step);
    snapshots.push(sim.latest());
  }
  const trace = O.monteCarlo(snapshots, { id: "pilot", experiment: "wait", unit: "days" });
  assert.equal(trace.seed, 10);
  assert.equal(trace.stochastic, true);
  assert.deepEqual(trace.samples.map(s => s.t), [1, 32, 8192]);
  assert.equal(trace.uncertainty[0].interval, null);
  const { interval } = trace.uncertainty.at(-1);
  const mean = trace.samples.at(-1).y[0];
  near(mean, 8, 0.1);
  near(interval.stderr, 2 / Math.sqrt(8192), 0.002);
  near(interval.high - mean, 1.96 * interval.stderr);
  near(mean - interval.low, 1.96 * interval.stderr);
  assert.throws(() => O.monteCarlo(snapshots, { id: "pilot", experiment: "oops", unit: "1" }), /unknown/);
});

test("state paths use own fields; projections are explicit; gaps stay visible, invalid samples fail closed", () => {
  const a = { position: { step: 0 }, state: { data: [{ n: 3 }], y: 0 }, runId: "r" };
  const b = { ...a, position: { step: 3 }, coalesced: 1, dropped: 1 };
  const options = { id: "source", fields: [{ path: "data.0.n", name: "q", unit: "people" },
    { name: "y", unit: "1" }], project: [1] };
  const trace = O.fromSnapshots([a, b], options);
  assert.deepEqual(trace.samples[1], { t: 3, x: [3, 0], y: [0] });
  assert.equal(trace.source.dropped, 1);
  assert.match(trace.assumptions.at(-1), /coalesced/);
  assert.throws(() => O.fromSnapshots([a, a], options), /strictly increase/);
  assert.throws(() => O.fromSnapshots([a, { ...b, runId: "next" }], options), /mix/);
  assert.throws(() => O.fromSnapshots([{ ...a, state: Object.create(a.state) }], options), /missing field/);
  assert.throws(() => O.fromSnapshots([a], { ...options, project: () => [NaN] }), /finite/);
  assert.throws(() => O.fromSnapshots([a], { ...options, project: [2] }), /projection/);
  assert.throws(() => O.fromSnapshots([a], { ...options, fields: [
    { path: "__proto__.n", name: "n", unit: "1" },
  ] }), /invalid state field/);
  assert.throws(() => O.fromSnapshots(Array(65537), options), /snapshots length/);
});

test("ensembles use exact time matches and distinguish quantiles, mean intervals and missing support", () => {
  const a = observations([[0], [1], [3]], "a");
  const b = observations([[4], [7]], "b", 2);
  const { points } = O.ensemble([a, b], { independent: true });
  assert.deepEqual(points.map(p => p.n), [2, 1, 2]);
  assert.equal(points[1].ci95, null);
  assert.equal(points[1].variance, null);
  assert.equal(points[2].mean, 5);
  assert.equal(points[2].variance, 8);
  assert.equal(points[2].stderr, 2);
  near(points[2].ci95[1], 5 + 2 * 1.96);
  assert.deepEqual(points[2].quantiles, [3, 3, 7]);
  assert.equal(O.ensemble([a, b]).points[0].stderr, null);
  assert.throws(() => O.ensemble([a, a]), /distinct trace/);
});

test("Hotelling mean regions need independent, nonsingular bivariate observations", () => {
  const paths = [[-2, 0], [2, 0], [0, -1], [0, 1]].map((p, i) => observations([p], `p${i}`));
  const { points: [p] } = O.confidenceRegion(paths, { independent: true });
  assert.deepEqual(p.center, [0, 0]);
  near(p.covariance[0][0], 8 / 3);
  near(p.ellipse.radii[0], Math.sqrt(38));
  near(p.ellipse.radii[1], Math.sqrt(9.5));
  near(p.ellipse.angle, 0);
  assert.equal(O.confidenceRegion(paths).points[0].ellipse, null);
  assert.equal(O.confidenceRegion(paths.slice(0, 2), { independent: true }).points[0].ellipse, null);
  paths[2] = observations([[1, 0]], "p2");
  assert.equal(O.confidenceRegion(paths.slice(0, 3), { independent: true }).points[0].ellipse, null);
});

test("empirical drift weights runs, not repeated visits, and masks unsupported bins", () => {
  const a = observations([[0, 0], [1, 0], [2, 0], [3, 0]], "a");
  const b = observations([[0, 0], [3, 3]], "b");
  const grid = { bins: [2, 1], domain: [[0, 4], [0, 1]], independent: true };
  const o = O.occupancy([a, b], grid);
  assert.deepEqual(o.counts, [3, 2]);
  assert.equal(o.outside, 1);
  near(o.values[0], 0.5);
  near(o.density[0], 0.25);
  assert.throws(() => O.drift([a], grid), /traces length/);
  const d = O.drift([a, b], grid);
  assert.equal(d.cells[0].count, 3);
  assert.equal(d.cells[0].runs, 2);
  near(d.cells[0].components[0].stderr, 1);
  assert.equal(d.cells[1].runs, 1);
  assert.equal(d.cells[1].components, null);
  assert.deepEqual(d.vectors, [{ at: [1, 0.5], delta: [2, 1.5] }]);
  a.samples[2].event = { state: [2, 0] };
  assert.equal(O.drift([a, b], { ...grid, lag: 2 }).skipped, 2);
  assert.throws(() => O.drift([a, b], { ...grid, bins: [200, 50] }), /bins/);
});

test("grid and regime transitions retain self-loops and distinguish pooled counts from visiting runs", () => {
  const a = observations([[0, 0], [0, 0], [1, 0], [2, 0]], "a");
  const b = observations([[0, 0], [1, 0], [3, 0]], "b");
  const options = { bins: [2, 1], domain: [[0, 2], [0, 1]], independent: true };
  const grid = O.transitions([a, b], options);
  const regimes = O.regimes([a, b], { cuts: [1], independent: true });
  const start = regimes.transitions[0];
  assert.deepEqual(grid.transitions[0], start);
  assert.equal(start.count, 3);
  assert.equal(start.runs, 2);
  const jump = start.edges.find(e => e.to === 1);
  near(jump.frequency, 2 / 3);
  near(jump.mean, .75);
  near(jump.stderr, .25);
  assert.equal(grid.transitions[1].edges.find(e => e.to === -1).count, 1);
  assert.throws(() => O.regimes([a], { cuts: [1, 1] }), /strictly increase/);
});

test("first passage uses right-censored risk sets; recovery requires sustained return after the disturbance", () => {
  const a = observations([[0], [5], [1], [0], [1]], "a");
  const b = observations([[0], [2], [5], [1], [2]], "b");
  const c = observations([[0], [3]], "c");
  const p = O.firstPassage([a, b, c], { threshold: 5, independent: true });
  assert.equal(p.median, 2);
  assert.deepEqual(p.records.map(r => r.t), [1, 2, null]);
  assert.equal(p.curve[0].atRisk, 3);
  assert.equal(p.curve[0].censored, 1);
  near(p.curve[0].survival, 2 / 3);
  near(p.curve[0].stderr, Math.sqrt(2 / 27));
  assert.equal(p.curve[1].atRisk, 1);
  const r = O.recovery([a, b, c], { target: 0, tolerance: 1, start: 1, dwell: 2 });
  assert.equal(r.records[0].t, 3);
  assert.equal(r.records[0].duration, 2);
  assert.equal(r.records[1].censored, true);
  assert.equal(r.records[2].duration, 0);
  assert.throws(() => O.recovery([c], { target: 1, tolerance: 1, start: 2 }), /sampled time/);
});

test("directed Poincaré returns interpolate crossings once and preserve elapsed times", () => {
  const path = observations([[-1, 1], [1, 3], [-1, 1], [0, 3], [1, 4], [-1, 4]]);
  const result = O.section(path);
  assert.deepEqual(result.crossings.map(p => p.t), [0.5, 3]);
  assert.deepEqual(result.periods, [2.5]);
  assert.deepEqual(O.returnMap(path, { axis: 1, section: {} }).points, [[2, 3]]);
  assert.deepEqual(O.section(path, { direction: -1 }).crossings.map(p => p.t), [1.5, 4.5]);
  assert.throws(() => O.section({ ...path, kind: "discrete" }), /discrete map/);
  path.samples[2].event = { state: [-1, 1] };
  assert.deepEqual(O.section(path).periods, []);
  assert.deepEqual(O.returnMap(path, { axis: 1, section: {} }).points, []);
});

test("a continuous model's intervention is not a section crossing; its subsequent orbit is", async () => {
  await import("./phase.js");
  await import("./phase-models.js");
  const path = globalThis.CracktroDynamics.run("harmonic", {
    dt: .025, steps: 200, interventions: [{ step: 1, state: [-1, 0] }],
  });
  const { crossings } = O.section(path, { direction: 0 });
  assert.equal(crossings.length, 2);
  near(crossings[0].t, .025 + Math.PI / 2, 1e-6);
  near(crossings[1].t, .025 + 3 * Math.PI / 2, 1e-6);
  assert.deepEqual(O.delay(path).samples[0].y, [-1, 1]);
});

test("sample-lag, peak returns and delay coordinates retain the direction of time", () => {
  const trace = observations([[0], [2], [0], [3], [1]]);
  const d = O.delay(trace, { dimension: 3, lag: 2 });
  assert.deepEqual(d.samples, [{ t: 4, x: [1], y: [1, 0, 0] }]);
  assert.deepEqual(O.returnMap(trace, { peaks: true }).points, [[2, 3]]);
  assert.deepEqual(O.returnMap(trace, { lag: 2 }).points, [[0, 0], [2, 3], [0, 1]]);
  assert.throws(() => O.delay(trace, { lag: 5 }), /samples length/);
});

test("period detection returns the fundamental sampled repeat and abstains on flat or drifting data", () => {
  const wave = observations(Array.from({ length: 64 }, (_, i) => [2 + Math.sin(i * Math.PI / 4)]), "cos", .25);
  const { match } = O.period(wave);
  near(match.period, 2);
  assert.equal(match.cycles, 8);
  assert.equal(match.pairs, 56);
  assert.equal(O.period(wave, { minCycles: 9 }).match, null);
  assert.equal(O.period(observations(Array(8).fill([1]))).match, null);
  assert.equal(O.period(observations(Array.from({ length: 100 }, (_, i) => [i]))).match, null);
});

test("spectral power and autocorrelation identify an off-DC sinusoid; Nyquist is not doubled", () => {
  const wave = observations(Array.from({ length: 64 }, (_, i) => [2 + Math.sin(i * Math.PI / 4)]), "cos", .25);
  const { points } = O.spectrum(wave, { window: "rectangular" });
  near(points[8].frequency, 0.5);
  near(points[8].power, .5);
  near(points.reduce((s, p) => s + p.power, 0), .5);
  near(O.autocorrelation(wave).points[8].correlation, 1 - 8 / 64);
  const alternating = observations([[1], [-1], [1], [-1]]);
  near(O.spectrum(alternating, { window: "rectangular" }).points.at(-1).power, 1);
  assert.throws(() => O.autocorrelation(observations([[1], [1]])), /nonzero variance/);
});

test("recurrence rate counts unordered pairs outside the temporal exclusion band", () => {
  const trace = observations([[0], [1], [0], [1]]);
  const m = O.recurrence(trace, { radius: .01, theiler: 1 });
  near(m.rate, 2 / 3);
  assert.equal(m.pairs, 3);
  assert.deepEqual(m.values, [0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0]);
  assert.throws(() => O.recurrence({ samples: Array(1025) }, { radius: .01 }), /1024/);
});

test("finite-time growth recovers exponential separation; coincident observations have no log rate", () => {
  const a = observations([[0], [0], [0]]);
  const b = observations([[1], [2], [4]]);
  near(O.divergence(a, b).rate, Math.LN2);
  b.samples.at(-1).y[0] = 0;
  assert.equal(O.divergence(a, b).rate, null);
  assert.equal(O.divergence(a, b, { space: "state", threshold: 3 }).firstPassage, 2);
  assert.equal(O.divergence(a, a).rate, null);
});

test("ensemble horizons retain runs that never leave tolerance, even with identical starts", () => {
  const a = observations([[0], [0], [0]], "reference");
  const traces = [1, 2, 3].map(step => observations([[0], [step], [2 * step]], `p${step}`));
  const result = O.ensembleDivergence(a, traces, { threshold: 3, independent: true });
  assert.equal(result.horizon, 2);
  assert.equal(result.horizons.records[0].censored, true);
  assert.equal(result.spread.points.at(-1).mean, 4);
  assert.equal(O.ensembleDivergence(a, traces, { threshold: 6 }).horizon, null);
});

test("early nearest-neighbor growth on a chaotic logistic orbit approaches log 2; periodic ties are not evidence", () => {
  let x = .2124;
  const orbit = observations(Array.from({ length: 1024 }, () => [x = 4 * x * (1 - x)]));
  const result = O.lyapunov(orbit);
  near(result.slope, Math.LN2, 0.04);
  assert.ok(result.points.every(p => p.n > 950));
  const periodic = observations(Array.from({ length: 64 }, (_, i) => [i % 2]));
  assert.throws(() => O.lyapunov(periodic), /insufficient/);
});
