/// <reference path="./phase.d.ts" />
// Fixed output times, independent of the presentation clock and adaptive substeps.
import Sim from "./sim.js";

(() => {
  "use strict";
  const D = /** @type {typeof globalThis & { CracktroDynamics?: Partial<CracktroPhase.API> }} */ (globalThis).CracktroDynamics ??= {};
  const base = import.meta.url;
  function check(ok, message) {
    if (!ok) throw new RangeError(`CracktroDynamics: ${message}`);
  }
  function count(n, max, name, min = 1) {
    check(Number.isInteger(n) && n >= min && n <= max, `${name} must be ${min}..${max}`);
    return n;
  }
  function positive(n, name) {
    check(Number.isFinite(n) && n > 0, `${name} must be positive and finite`);
    return n;
  }
  // Allow round-off between a fractional seek and the step clock (e.g. .3 vs 3 * .1).
  function reached(samples, i, t) {
    const next = samples[i].t;
    return next <= t || (t > samples[i - 1].t && next - t <= 4 * Number.EPSILON * (t - samples[0].t));
  }
  function vector(x, size, name) {
    check(Array.isArray(x) && x.length === size && x.every(Number.isFinite) && Object.keys(x).length === size,
      `${name} must have ${size} finite components`);
    return x;
  }
  function domain(value, spec, name) {
    check(Number.isFinite(value) && (!spec.domain || (value >= spec.domain[0] && value <= spec.domain[1])),
      `${name} outside its domain or non-finite`);
    return value;
  }
  function model(source) {
    if (typeof source === "string") {
      check(D.models && Object.hasOwn(D.models, source), `unknown model: ${source}`);
      source = D.models[source];
    }
    check(source && (source.kind === "continuous" ? typeof source.rate === "function" :
      source.kind === "discrete" && typeof source.next === "function"), "expected a reviewed equation or map, not observations");
    const names = source.variables.map(v => v.name);
    count(names.length, 32, "dimension");
    check(new Set(names).size === names.length && names.every(n => /^[A-Za-z]\w*$/.test(n)), "invalid or duplicate state names");
    check(source.provenance && Array.isArray(source.assumptions), "supply provenance and assumptions");
    return source;
  }
  function parameters(m, overrides = {}) {
    const p = {};
    for (const key of Object.keys(overrides)) check(Object.hasOwn(m.parameters, key), `unknown parameter ${key}`);
    for (const [name, spec] of Object.entries(m.parameters)) {
      check(/^[A-Za-z]\w*$/.test(name), "invalid parameter name");
      p[name] = domain(Object.hasOwn(overrides, name) ? overrides[name] : spec.value, spec, name);
    }
    return p;
  }
  function state(m, x, limit) {
    vector(x, m.variables.length, "state");
    m.variables.forEach((v, i) => {
      domain(x[i], v, v.name);
      check(Math.abs(x[i]) <= limit, `${v.name} diverged beyond ${limit}`);
    });
    return x;
  }
  const add = (x, k, h) => x.map((a, i) => a + h * k[i]);
  function rk4(f, t, x, h) {
    const a = f(t, x), b = f(t + h / 2, add(x, a, h / 2));
    const c = f(t + h / 2, add(x, b, h / 2)), d = f(t + h, add(x, c, h));
    return x.map((v, i) => v + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
  }
  function integrate(f, t, x, dt, method, control) {
    if (method !== "adaptive") {
      const solve = method === "rk4" ? rk4 : (g, time, at, h) => add(at, g(time, at), h);
      const full = solve(f, t, x, dt);
      if (control.verifyStep) {
        const half = solve(f, t, x, dt / 2);
        const fine = solve(f, t + dt / 2, half, dt / 2);
        check(full.every((v, i) => Math.abs(v - fine[i]) <= control.atol + control.rtol * Math.max(Math.abs(v), Math.abs(fine[i]))),
          "unstable or under-resolved step: reduce dt or use adaptive integration");
      }
      return full;
    }
    // RK4 step doubling. The two-half-step local error is approximately (fine - coarse)/15.
    const end = t + dt;
    let h = dt;
    while (t < end) {
      h = Math.min(h, end - t);
      check(t + h > t && ++control.attempts <= control.budget, "adaptive step underflow or budget exhausted");
      const coarse = rk4(f, t, x, h);
      const fine = rk4(f, t + h / 2, rk4(f, t, x, h / 2), h / 2);
      let ratio = 0, error = 0;
      for (let i = 0; i < x.length; i++) {
        const e = Math.abs(fine[i] - coarse[i]) / 15;
        error = Math.max(error, e);
        ratio = Math.max(ratio, e / (control.atol + control.rtol * Math.max(Math.abs(x[i]), Math.abs(fine[i]))));
      }
      check(Number.isFinite(ratio), "non-finite integration error");
      if (ratio <= 1) {
        x = fine.map((v, i) => v + (v - coarse[i]) / 15);
        t += h;
        control.error = Math.max(control.error, error);
      }
      h *= Math.min(4, Math.max(.1, .9 * ratio ** -.2));
    }
    return x;
  }

  function run(source, options = {}) {
    return solve(source, options);
  }
  function solve(source, options, parent, offset) {
    const m = model(source), discrete = m.kind === "discrete";
    const { id = typeof source === "string" ? source : "trace", start = 0, steps = 200, dt = m.dt,
      method = discrete ? "map" : "rk4", seed = 0, limit = 1e12, atol = 1e-8, rtol = 1e-6, budget = 200000,
      axes = m.variables.slice(0, 3).map(v => v.name), interventions = [] } = options;
    count(steps, 100000, "steps", 0);
    count(seed, 0xffffffff, "seed", 0);
    count(budget, 1000000, "budget");
    positive(dt, "dt"); positive(limit, "limit"); positive(atol, "atol"); positive(rtol, "rtol");
    check(Number.isFinite(start) && Number.isFinite(start + steps * dt), "invalid time domain");
    check(discrete ? method === "map" && dt === 1 : ["euler", "rk4", "adaptive"].includes(method), "invalid integration method or map interval");
    check(discrete || !m.stochastic, "random increments require a discrete transition");
    const random = Sim.prng(seed);
    let p = parameters(m, options.parameters), x = state(m, options.initial ?? m.initial, limit).slice();
    count(axes.length, 3, "projection dimension");
    const project = axes.map(name => {
      const i = m.variables.findIndex(v => v.name === name);
      if (i >= 0) return () => x[i];
      check(m.observables && Object.hasOwn(m.observables, name), `unknown observable ${name}`);
      return t => m.observables[name].read(t, x, p);
    });
    count(interventions.length, 1024, "interventions", 0);
    const events = new Map();
    for (const event of interventions) {
      count(event.step, steps, "intervention step", 0);
      check(!events.has(event.step) && (event.state || event.parameters), "combine changes at the same step");
      events.set(event.step, event);
    }
    const samples = [], control = { attempts: 0, budget, atol, rtol, error: 0, verifyStep: options.verifyStep };
    const f = (t, at) => vector(m.rate(t, state(m, at, limit), p), x.length, "derivative");
    for (let i = 0; i <= steps; i++) {
      // Reuse the exact clock of a matched counterfactual, including round-off.
      const t = parent?.samples[offset + i]?.t ?? start + i * dt;
      if (i) {
        const previous = samples[i - 1].t;
        check(t > previous, "time resolution lost");
        control.error = 0;
        x = state(m, discrete ? m.next(previous, x, p, random) :
          integrate(f, previous, x, t - previous, method, control), limit);
      }
      const event = events.get(i);
      if (event) {
        if (event.parameters) p = parameters(m, { ...p, ...event.parameters });
        if (event.state) x = state(m, event.state, limit).slice();
      }
      const y = vector(project.map(read => read(t)), axes.length, "projection");
      samples.push({ t, x, y, parameters: p, ...(event && { event }), ...(discrete && { rng: random.state }),
        ...(method === "adaptive" && { error: control.error }) });
    }
    return { id, kind: m.kind, variables: m.variables, axes, samples, seed, method, dt,
      controls: { limit, atol, rtol, budget, verifyStep: control.verifyStep },
      stochastic: !!m.stochastic, provenance: m.provenance, assumptions: m.assumptions,
      evidence: discrete ? "recurrence" : "numerical", attempts: control.attempts };
  }

  function branch(source, trace, step, changes = {}) {
    count(step, trace.samples.length - 1, "branch step", 0);
    const at = trace.samples[step];
    const next = solve(source, { ...trace.controls, dt: trace.dt, method: trace.method, axes: trace.axes,
      steps: trace.samples.length - step - 1, id: `${trace.id}-branch`, ...changes,
      start: at.t, initial: changes.initial ?? at.x, parameters: { ...at.parameters, ...changes.parameters },
      seed: changes.seed ?? at.rng ?? trace.seed }, (changes.dt ?? trace.dt) === trace.dt ? trace : undefined, step);
    return { ...next, parent: trace.id, branchStep: step };
  }

  // A separate worker per request makes cancellation immediate even inside a stiff solve.
  /** @param {CracktroPhase.JobOptions} [options] */
  function compute(job, options = {}) {
    const { signal, progress } = options;
    return new Promise((resolve, reject) => {
      signal?.throwIfAborted();
      const worker = new Worker(new URL("phase-worker.js", base), { type: "module" });
      function finish(fn, value) {
        worker.terminate();
        signal?.removeEventListener("abort", abort);
        fn(value);
      }
      const abort = () => finish(reject, signal.reason);
      signal?.addEventListener("abort", abort, { once: true });
      worker.onerror = e => finish(reject, new Error(e.message));
      worker.onmessageerror = () => finish(reject, new Error("Unreadable dynamics result"));
      worker.onmessage = ({ data }) => {
        if (data.error) finish(reject, new Error(data.error));
        else if ("progress" in data) {
          try { progress?.(data.progress, data.preview); }
          catch (error) { finish(reject, error); }
        } else finish(resolve, data.result);
      };
      try { worker.postMessage(job); }
      catch (error) { finish(reject, error); }
    });
  }
  /** @param {CracktroPhase.Options} [options] */
  function simulator(name, options = {}) {
    const { parameters = {}, initial, method, dt, seed = 0 } = options;
    check(typeof name === "string", "simulator requires a registered model name");
    model(name);
    return { model: base ? new URL("phase-sim.js", base).href : "phase-sim.js", seed,
      config: { name, initial, method, dt, parameters: Object.entries(parameters).map(([name, value]) => ({ name, value })) } };
  }
  const numeric = { check, positive, count, vector, model, parameters, state, reached };
  if (!globalThis.document) numeric.rk4 = rk4;
  Object.assign(D, { run, branch, compute, simulator, numeric });
})();
