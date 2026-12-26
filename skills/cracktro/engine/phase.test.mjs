import test from "node:test";
import assert from "node:assert/strict";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import { graphDocuments } from "./animation.js";
import { evaluateAt } from "./worker/runtime.js";
import "./phase.js";
import "./phase-models.js";
import "./phase-analysis.js";
import "./phase-playback.js";
import "./phase-render.js";

const D = globalThis.CracktroDynamics;
const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const end = trace => trace.samples.at(-1).x;

test("Euler and RK4 exhibit first and fourth order; adaptive output holds the requested clock", () => {
  const error = (method, steps) => Math.abs(end(D.run("exponential", { method, steps, dt: 2 / steps }))[0] - Math.E);
  close(error("euler", 20) / error("euler", 40), 2, .06);
  close(error("rk4", 20) / error("rk4", 40), 16, .5);
  const trace = D.run("exponential", { method: "adaptive", dt: 2, steps: 2, atol: 1e-11, rtol: 1e-10 });
  assert.deepEqual(trace.samples.map(s => s.t), [0, 2, 4]);
  assert.ok(trace.attempts > 2 && trace.samples[1].error > 0);
  close(end(trace)[0], Math.exp(2), 1e-8);
});

test("one period returns to the initial state; energy stays constant without drag", () => {
  const trace = D.run("harmonic", { dt: Math.PI / 100, steps: 600 });
  for (const { x: [x, v] } of trace.samples) close(x * x + v * v, 1, 1e-8);
  close(end(trace)[0], 1);
  const [a, b] = D.crossings(trace, 0, 0, 1);
  close(b.t - a.t, 2 * Math.PI);
  assert.ok(D.simplify(trace, .1).length < 200);
  close(D.resample(trace, 7)[1].y[0], -1);
  const [jump] = D.crossings(D.run("queue", { steps: 2, interventions: [{ step: 1, state: [30] }] }), 0, 10);
  assert.equal(jump.t, 1);
});

test("known fixed points, linearized spirals and neutral thresholds are not conflated", () => {
  close(D.derivative(Math.sin, 0), 1);
  close(D.root(x => x * x - 2, [1, 2]), Math.SQRT2);
  assert.throws(() => D.root(x => 1 / x, [-1, 1]), /non-finite/);
  assert.equal(D.stability("damped", [0, 0]).type, "stable spiral");
  assert.equal(D.stability("harmonic", [0, 0]).type, "unresolved");
  assert.equal(D.stability("hopf", [0, 0]).type, "unstable spiral");
  assert.equal(D.stability("hopf", [1, 1]).type, "unresolved");
  assert.equal(D.stability("queue", [0], { parameters: { capacity: 4 } }).type, "unresolved");
  assert.equal(D.stability("logisticMap", [0], { parameters: { r: 1 } }).type, "unresolved");
  assert.throws(() => D.equilibria("logisticMap", { bounds: [[-1, 1]] }), /domain/);
  for (const [r, type] of [[2.99, "stable"], [3, "unresolved"], [3.01, "unstable"]])
    assert.equal(D.stability("logisticMap", [1 - 1 / r], { parameters: { r } }).type, type);
  const branches = D.sweep("pitchfork", { parameter: "mu", values: [-1, 0, 1] });
  assert.deepEqual(branches.rows.map(r => r.equilibrium.map(q => q.type)), [
    ["stable"], ["unresolved"], ["stable", "unstable", "stable"],
  ]);
  assert.deepEqual(branches.rows[2].equilibrium.map(q => q.x), [[-1], [0], [1]]);
  assert.deepEqual(branches.critical, [0]);
  assert.equal(D.refine(x => x, [-2, 2]).length, 2);
  assert.ok(D.refine(x => x ** 2, [-2, 2]).length > 8);
});

test("finite-time attraction, non-attracting saddle and support boundaries", () => {
  const options = { bounds: [[0, 1], [0, 1]], steps: 800, parameters: { a: 2, b: 2 } };
  const { cells, boundaries } = D.basins("competition", { ...options, size: 5, targets: [[0, 1], [1, 0]] });
  assert.deepEqual(cells.slice(0, 3).map(c => c.index), [-1, 1, 1]);
  assert.equal(cells.at(-1).time, null);
  assert.ok(cells[5].time > 0);
  assert.equal(boundaries.length, 0, "do not bridge unresolved starts");
  const saddle = [1 / 3, 1 / 3];
  assert.equal(D.stability("competition", saddle, options).type, "saddle");
  for (const path of D.separatrix("competition", saddle, { ...options, steps: 10 })) close(...end(path));
  const { nullclines, glyphs, paths } = D.portrait("damped", {
    bounds: [[-2, 2], [-2, 2]], size: 8, streamlines: [[1, 0]],
  });
  assert.equal(paths.length, 1);
  close(Math.hypot(...glyphs[0].delta), 1);
  for (const segment of nullclines[0]) for (const [, y] of segment) close(y, 0);
  assert.throws(() => D.portrait("lorenz", { bounds: options.bounds }), /planar/);
  assert.throws(() => D.portrait("duffing", { bounds: options.bounds }), /autonomous/);
  assert.throws(() => D.portrait({ kind: "observed", samples: [] }, options), /observations/);
});

test("sweeps retain history only when requested; two-axis responses and Hopf radius", () => {
  const loop = D.sweep("cusp", { parameter: "h", values: [-.6, 0, .6], reverse: true, carry: true, steps: 600 });
  close(loop.rows[1].final[0], -1);
  close(loop.rows[4].final[0], 1);
  const map = D.sweep("logistic", { parameter: "K", values: [2, 3], second: { parameter: "r", values: [1, 2] },
    keep: 2, steps: 800 });
  assert.deepEqual(map.rows.map(row => row.regime), [1, 1, 1, 1]);
  assert.deepEqual(D.sweepGrid(map, { mode: "regime" }).values, [2, 2, 2, 2]);
  const density = D.sweepGrid(loop, { bins: 20, range: [-2, 2] });
  assert.equal(density.values.reduce((a, b) => a + b), loop.rows.length);
  assert.equal(map.rows[0].response.length, 2);
  for (const x of [.1, 1.5]) close(Math.hypot(...end(D.run("hopf", { initial: [x, 0], steps: 1300 }))), 1);
});

test("Lorenz agrees under short refinement and has similar long-run statistics, not identical tails", () => {
  const mean = [];
  for (const dt of [.01, .005]) {
    const { samples } = D.run("lorenz", { dt, steps: 80 / dt, axes: ["z", "x"] });
    const at = samples[1 / dt];
    close(at.y[0], 29.36233, .0001);
    close(at.y[1], -9.37857, .0001);
    assert.deepEqual(at.y, [at.x[2], at.x[0]]);
    const tail = samples.slice(10 / dt);
    mean.push(tail.reduce((s, a) => s + a.y[0], 0) / tail.length);
    assert.ok(tail.some(a => a.x[0] < -10) && tail.some(a => a.x[0] > 10));
  }
  close(mean[0], mean[1], 2);
});

test("replay restores stochastic stream, full state and parameter changes across branches", () => {
  const walk = { ...D.models.reinforcing, stochastic: true, next: (t, [x], p, random) => [x + random() * p.gain] };
  const run = D.run(walk, { seed: 48, steps: 24, interventions: [{ step: 4, parameters: { gain: 2 } }] });
  assert.deepEqual(end(D.branch(walk, run, 10)), end(run));
  assert.notDeepEqual(end(D.branch(walk, run, 10, { parameters: { gain: 1 } })), end(run));
  const ensemble = seed => D.ensemble("review", { seed, runs: 5, draws: { capacity: { kind: "uniform", min: 7, max: 12 } } });
  assert.deepEqual(ensemble(1), ensemble(1));
  assert.notDeepEqual(ensemble(1).map(end), ensemble(2).map(end));
});

test("counterfactuals preserve fractional timestamps and a parameter change does not teleport the state", () => {
  const baseline = D.run("review", { steps: 300, dt: .2, parameters: { capacity: 6 } });
  const suffix = { ...baseline, samples: baseline.samples.slice(100) };
  assert.deepEqual(D.branch("review", baseline, 100).samples, suffix.samples);
  const changed = D.branch("review", baseline, 100, { parameters: { capacity: 12 } });
  assert.ok(D.playback([suffix, changed]));
  close(end(changed)[0], 11.57, .01);
  const driven = D.run("balancing", { steps: 1, dt: 1, interventions: [{ step: 1, parameters: { goal: 0 } }] });
  close(D.resample(driven, 3)[1].y[0], (1 + end(driven)[0]) / 2);
  assert.ok(D.crossings(driven, 0, 2)[0].t < 1);
});

test("branching preserves numerical controls unless explicitly changed", () => {
  const baseline = D.run("harmonic", { method: "adaptive", dt: 1, steps: 10, atol: 1e-13, rtol: 1e-13 });
  const replay = D.branch("harmonic", structuredClone(baseline), 3);
  assert.deepEqual(replay.samples.slice(1), baseline.samples.slice(4));
  assert.throws(() => D.branch("harmonic", baseline, 3, { budget: 1 }), /budget/);
  const bounded = D.run("exponential", { steps: 0, limit: 2 });
  assert.throws(() => D.branch("exponential", bounded, 0, { dt: 2, steps: 1 }), /diverged/);
});

test("fractional seeks, rendering and resampling agree at an intervention, never a frame early", () => {
  const trace = D.run("damped", { dt: .1, steps: 10, interventions: [{ step: 3, state: [12, 0] }] });
  const { graph } = D.playback([trace], { duration: 1000 });
  const before = .3 - 1e-10;
  assert.equal(graph.inputs({ t: before })["--sampleIndex"], 2);
  assert.equal(graph.inputs({ t: .3 })["--intervention"], 1);
  assert.equal(graph.inputs({ t: .3 })["--state-x"], 12);
  assert.equal(D.render.geometry([trace], { progress: before }).paths.length, 1);
  assert.equal(D.render.geometry([trace], { progress: .3 }).paths.at(-1).start, 3);
  const samples = D.resample(trace, 21);
  assert.deepEqual(samples[5].y, trace.samples[2].y);
  assert.deepEqual(samples[6].y, trace.samples[3].y);
});

test("fail loudly for invalid, divergent, poorly resolved and excessive runs", () => {
  assert.throws(() => D.run("logisticMap", { parameters: { r: 4.1 } }), /domain/);
  assert.throws(() => D.run("damped", { parameters: { friction: 2 } }), /unknown parameter/);
  assert.throws(() => D.run("logisticMap", { dt: .1 }), /interval/);
  assert.throws(() => D.run("exponential", { method: "adaptive", dt: 10, budget: 2 }), /budget/);
  assert.throws(() => D.run("exponential", { dt: 2, steps: 30 }), /diverged/);
  assert.throws(() => D.run("harmonic", { dt: 1, method: "euler", verifyStep: true }), /under-resolved/);
  assert.throws(() => D.run({ ...D.models.damped, rate: () => [NaN, 0] }), /finite/);
  assert.throws(() => D.run("hopf", { axes: ["z"] }), /observable/);
  assert.throws(() => D.run("logistic", { start: 1e30 }), /resolution/);
  assert.throws(() => D.ensemble("damped", { runs: 500, steps: 4000 }), /million/);
});

test("CracktroSim reproduces a journaled review intervention and seeks backward", async t => {
  const spec = D.simulator("review", { seed: 22 });
  const sim = CracktroSim.create({ ...spec, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
  t.after(() => sim.close());
  await sim.ready;
  await sim.step(40);
  await sim.commands.SetParameter({ name: "capacity", value: 14 });
  await sim.step(60);
  const snapshot = await stateAt(sim, 100);
  const comparison = D.run("review", { steps: 100, interventions: [{ step: 40, parameters: { capacity: 14 } }] });
  assert.equal(snapshot.time, comparison.samples.at(-1).t);
  assert.deepEqual(snapshot.x, end(comparison));
  await sim.seek({ step: 10 });
  assert.equal((await stateAt(sim, 10)).parameters[1].value, 10);
  await sim.seek({ step: 100 });
  assert.deepEqual(await stateAt(sim, 100), snapshot);
});

test("model metadata reserves signals but only worker results reach the renderer", () => {
  const drawn = [];
  const player = D.playback("damped", { render: ({ sample }) => drawn.push(sample) });
  const pending = player.graph.inputs({ t: 1 });
  assert.equal(pending["--analysisProgress"], 0);
  player.graph.render({ values: pending });
  const trace = D.run("damped", { initial: [2, 0] });
  player.replace([trace]);
  player.graph.render({ values: pending });
  const final = player.graph.inputs({ t: 8 });
  assert.deepEqual(Object.keys(final), Object.keys(pending));
  assert.equal(final["--analysisProgress"], 1);
  player.graph.render({ values: final });
  assert.deepEqual(drawn, [trace.samples.at(-1)]);
});

test("playback samples the selected state on the graph revision, including seek and still", () => {
  const calls = [], controller = () => ({ controlGraph: (...args) => calls.push(args) });
  const traces = [1, 2].map(x => D.run("harmonic", { initial: [x, 0], steps: 100, id: `start-${x}` }));
  const player = D.playback(traces, { duration: 2000, controller });
  const { graph, tracks } = graphDocuments(player.graph);
  const at = t => {
    const signals = player.graph.inputs({ t });
    const frame = evaluateAt(graph, tracks, t, { signals });
    return Object.fromEntries(frame.slots.map(({ prop, slot }) => [prop, frame.values[slot]]));
  };
  player.set({ selected: 1, field: 0, history: 20 });
  close(at(1)["--state-x"], 2 * Math.cos(.5));
  assert.equal(at(1)["--initial-x"], 2);
  assert.equal(at(.2)["--sampleIndex"], 10);
  player.pause(); player.seek(.25); player.play(); player.reset();
  assert.deepEqual(calls, [["pause"], ["seek", 500], ["resume"], ["seek", 0]]);
  assert.equal(player.graph.inputs({ t: 2, capture: true, reduced: true })["--sampleIndex"], 100);
  assert.equal(at(0)["--initial-x"], 1);
  assert.throws(() => player.replace([traces[0], D.run("harmonic", { steps: 10 })]), /align/);
  const recorded = D.playback([{ ...traces[0], kind: "observed", variables: [
    { name: "review capacity", unit: "jobs/day" }, { name: "load", unit: "jobs" },
  ] }]);
  assert.equal(recorded.graph.inputs({ t: 0 })["--state-0"], 1);
});
