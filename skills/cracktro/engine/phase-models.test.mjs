import assert from "node:assert/strict";
import { test } from "node:test";
import "./phase-models.js";

const { models } = globalThis.CracktroDynamics;
const defaults = model => Object.fromEntries(Object.entries(model.parameters).map(([k, p]) => [k, p.value]));
const close = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected}, got ${actual}`);

test("reference equations run standalone, without mutating state or parameters, at every declared rest point", () => {
  for (const [id, model] of Object.entries(models)) {
    const p = defaults(model);
    const map = model.kind === "discrete";
    const step = map ? model.next : model.rate;
    const cases = [p];
    for (const [key, thresholds] of Object.entries(model.critical ?? {})) {
      for (const value of thresholds) cases.push({ ...p, [key]: value });
    }
    for (const params of cases) {
      Object.freeze(params);
      const initial = Object.freeze([...model.initial]);
      const output = step(0, initial, params);
      assert.equal(output.length, model.variables.length, id);
      assert.ok(output.every(Number.isFinite), id);
      for (const state of model.equilibria?.(params) ?? []) {
        const result = step(0, Object.freeze(state), params);
        state.forEach((value, i) => close(result[i], map ? value : 0));
      }
    }
  }
});

test("continuous growth slows at capacity; the logistic map iterates rather than adding a rate", () => {
  const { exponential, logistic, logisticMap } = models;
  assert.deepEqual(exponential.rate(0, [3], { r: -2 }), [-6]);
  assert.deepEqual(logistic.rate(0, [12], { r: 0.5, K: 8 }), [-3]);
  const p = { r: 4 };
  const peak = logisticMap.next(0, [0.5], p);
  assert.deepEqual(peak, [1]);
  assert.deepEqual(logisticMap.next(1, peak, p), [0]);
  assert.deepEqual(logisticMap.equilibria({ r: 0.5 }), [[0]]);
});

test("linear oscillators conserve or dissipate specific energy; the pendulum uses the full sine", () => {
  const omega = 2, gamma = 0.3;
  const energySlope = ([dx, dv]) => 3 * omega ** 2 * dx + 4 * dv;
  close(energySlope(models.harmonic.rate(0, [3, 4], { omega })), 0);
  close(energySlope(models.damped.rate(0, [3, 4], { omega, gamma })), -gamma * 16);
  close(models.pendulum.rate(0, [Math.PI / 2, 0], { length: 2, g: 10, gamma })[1], -5);
});

test("predator/prey flow preserves its first integral; competing populations may lack a coexistence point", () => {
  const { lotkaVolterra, competition } = models;
  const [x, y] = [3, 2];
  const p = { alpha: 2, beta: 0.5, delta: 3, gamma: 4 };
  const [dx, dy] = lotkaVolterra.rate(0, [x, y], p);
  close((p.delta - p.gamma / x) * dx + (p.beta - p.alpha / y) * dy, 0);
  const q = defaults(competition);
  assert.equal(competition.equilibria(q).length, 4);
  assert.equal(competition.equilibria({ ...q, a: 1.1 }).length, 3);
  assert.equal(competition.equilibria({ ...q, a: 1, b: 1 }).length, 3);
});

test("nonlinear damping changes sign; periodic forcing reverses after half a drive period", () => {
  const { vanDerPol, duffing } = models;
  const mu = 2;
  assert.ok(vanDerPol.rate(0, [0, 1], { mu })[1] > 0);
  assert.ok(vanDerPol.rate(0, [2, 1], { mu })[1] < -2);
  const p = defaults(duffing);
  close(duffing.rate(0, [0, 0], p)[1], p.gamma);
  close(duffing.rate(Math.PI / p.omega, [0, 0], p)[1], -p.gamma);
});

test("three-dimensional flows preserve axis ordering and branch counts", () => {
  const { lorenz, rossler } = models;
  assert.deepEqual(lorenz.rate(0, [1, 2, 3], defaults(lorenz)), [10, 23, -6]);
  assert.equal(lorenz.equilibria({ ...defaults(lorenz), rho: 1 }).length, 1);
  assert.equal(lorenz.equilibria(defaults(lorenz)).length, 3);
  assert.deepEqual(rossler.rate(0, [1, 2, 3], { a: 0.5, b: 1, c: 4 }), [-5, 2, -8]);
  assert.equal(rossler.equilibria({ a: 1, b: 1, c: 1 }).length, 0);
  assert.equal(rossler.equilibria({ a: 1, b: 1, c: 2 }).length, 1);
});

test("gradient flows descend their declared potentials and change branch count at the folds", () => {
  const { saddleNode, pitchfork, cusp } = models;
  for (const model of [saddleNode, pitchfork, cusp]) {
    const p = defaults(model);
    const x = 0.7, eps = 1e-5;
    const slope = (model.potential(0, [x + eps], p) - model.potential(0, [x - eps], p)) / (2 * eps);
    close(model.rate(0, [x], p)[0], -slope, 1e-8);
  }
  for (const [model, counts] of [[saddleNode, [0, 1, 2]], [pitchfork, [1, 1, 3]]])
    assert.deepEqual([-1, 0, 1].map(mu => model.equilibria({ mu }).length), counts);
  const fold = 2 / (3 * Math.sqrt(3));
  for (const sign of [-1, 1]) {
    for (const [bias, count] of [[0.2, 3], [fold, 2], [0.5, 1]]) {
      const h = sign * bias;
      const roots = cusp.equilibria({ h });
      assert.equal(roots.length, count);
      for (const state of roots) close(cusp.rate(0, state, { h })[0], 0);
    }
  }
});

test("the supercritical Hopf flow points toward the predicted rotating circle", () => {
  const p = { mu: 4, omega: 2 };
  assert.ok(models.hopf.rate(0, [1, 0], p)[0] > 0);
  assert.deepEqual(models.hopf.rate(0, [2, 0], p), [0, 4]);
  assert.ok(models.hopf.rate(0, [3, 0], p)[0] < 0);
});

test("queue, feedback and turnover examples distinguish service, compounding and replenishment", () => {
  const { queue, reinforcing, balancing, resource } = models;
  assert.deepEqual(queue.next(0, [2], { arrivals: 1, capacity: 4 }), [0]);
  assert.deepEqual(queue.next(0, [2], { arrivals: 4, capacity: 1 }), [5]);
  assert.deepEqual(reinforcing.next(0, [8], { gain: 0.5 }), [12]);
  assert.deepEqual(balancing.rate(0, [14], { goal: 10, tau: 2 }), [-2]);
  assert.deepEqual(resource.equilibria({ r: 1, K: 8, harvest: 2 }), [[4]]);
  assert.deepEqual(resource.equilibria({ r: 1, K: 8, harvest: 3 }), []);
});

test("synthetic review respects participation boundaries and loses its finite equilibrium at overload", () => {
  const { review } = models;
  const p = defaults(review);
  const [empty, recovery] = review.rate(0, [0, 0], p);
  assert.equal(empty, p.arrivals);
  assert.ok(recovery > 0);
  const [drain, fatigue] = review.rate(0, [p.scale, 1], p);
  assert.ok(drain < 0 && fatigue < 0);
  const capacity = p.capacity * p.recruit / (p.recruit + p.fatigue);
  assert.deepEqual(review.equilibria({ ...p, arrivals: capacity }), []);
  assert.deepEqual(review.equilibria({ ...p, arrivals: 0 }), [[0, 1]]);
});
