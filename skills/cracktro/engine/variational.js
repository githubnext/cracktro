/// <reference path="./runtime.d.ts" />
// Stochastic variational inference with a mean-field Gaussian family; see sim/variational.md.
// Score-function estimator and control variates follow Ranganath, Gerrish and Blei (2014), Alg. 1 and §3.2.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const LIMITS = { dimension: 8, rows: 512, components: 8, samples: 1024, draws: 64, steps: 100000, grid: 128 };
  const ESTIMATORS = ["score", "score-cv", "reparam"];
  const LOG_SD = [-10, 5];
  const HALF_LOG_2PI = 0.5 * Math.log(2 * Math.PI);
  const invalid = message => { throw new CracktroSim.SimError(CracktroSim.Code.INVALID_ARGUMENT, message); };
  const finite = (x, name) => {
    if (!Number.isFinite(x)) invalid(`${name} must be finite`);
    return x;
  };
  const vector = (values, d, name) => {
    if (values.length !== d) invalid(`${name} needs ${d} values`);
    return values.map((x, i) => finite(x, `${name}[${i}]`));
  };
  const logSumExp = xs => {
    const top = Math.max(...xs);
    return top === -Infinity ? top : top + Math.log(xs.reduce((sum, x) => sum + Math.exp(x - top), 0));
  };
  const sigmoid = x => x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
  const log1pExp = x => x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x));

  function cholesky(a) {
    const n = a.length, l = a.map(() => new Array(n).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let sum = a[i][j];
      for (let k = 0; k < j; k++) sum -= l[i][k] * l[j][k];
      if (i === j) {
        if (!(sum > 1e-12)) invalid("cov must be symmetric positive definite");
        l[i][i] = Math.sqrt(sum);
      } else l[i][j] = sum / l[j][j];
    }
    return l;
  }
  function inverse(l) {
    const n = l.length, inv = l.map(() => new Array(n).fill(0));
    for (let c = 0; c < n; c++) {
      const y = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        let sum = Number(i === c);
        for (let k = 0; k < i; k++) sum -= l[i][k] * y[k];
        y[i] = sum / l[i][i];
      }
      for (let i = n - 1; i >= 0; i--) {
        let sum = y[i];
        for (let k = i + 1; k < n; k++) sum -= l[k][i] * inv[k][c];
        inv[i][c] = sum / l[i][i];
      }
    }
    return inv;
  }

  // Each target returns log p(z) (normalized when the target is) and its gradient. Targets are data, never code.
  function target(config) {
    const { target: kind } = config;
    if (kind === "gaussian") {
      const d = config.mean.length;
      if (d < 1 || d > LIMITS.dimension) invalid(`gaussian mean needs 1 to ${LIMITS.dimension} values`);
      const mean = vector(config.mean, d, "mean");
      if (config.cov.length !== d) invalid(`cov needs ${d} rows`);
      const cov = config.cov.map((row, i) => vector(row.values, d, `cov[${i}]`));
      if (cov.some((row, i) => row.some((x, j) => Math.abs(x - cov[j][i]) > 1e-9 * (1 + Math.abs(x)))))
        invalid("cov must be symmetric");
      const l = cholesky(cov), precision = inverse(l);
      const constant = -d * HALF_LOG_2PI - l.reduce((sum, row, i) => sum + Math.log(row[i]), 0);
      return {
        d, normalized: true,
        logp(z, grad) {
          const r = z.map((x, i) => x - mean[i]);
          let quad = 0;
          for (let i = 0; i < d; i++) {
            let row = 0;
            for (let j = 0; j < d; j++) row += precision[i][j] * r[j];
            quad += r[i] * row;
            if (grad) grad[i] = -row;
          }
          return constant - quad / 2;
        },
        // Mean-field Gaussian minimizing KL(q || p): match the mean, sd = 1 / sqrt(precision diagonal).
        optimum: { mean, sd: precision.map((row, i) => 1 / Math.sqrt(row[i])) },
      };
    }
    if (kind === "mixture") {
      const k = config.components.length;
      if (k < 1 || k > LIMITS.components) invalid(`mixture needs 1 to ${LIMITS.components} components`);
      const d = config.components[0].mean.length;
      if (d < 1 || d > LIMITS.dimension) invalid(`mixture means need 1 to ${LIMITS.dimension} values`);
      const parts = config.components.map((c, i) => {
        if (!(c.weight > 0) || !Number.isFinite(c.weight)) invalid(`components[${i}].weight must be positive`);
        const sd = vector(c.sd, d, `components[${i}].sd`);
        if (sd.some(x => x <= 0)) invalid(`components[${i}].sd must be positive`);
        return { weight: c.weight, mean: vector(c.mean, d, `components[${i}].mean`), sd };
      });
      const total = parts.reduce((sum, c) => sum + c.weight, 0);
      for (const c of parts) c.log = Math.log(c.weight / total) - d * HALF_LOG_2PI - c.sd.reduce((s, x) => s + Math.log(x), 0);
      return {
        d, normalized: true,
        logp(z, grad) {
          const terms = parts.map(c => c.log - z.reduce((s, x, i) => s + ((x - c.mean[i]) / c.sd[i]) ** 2, 0) / 2);
          const lp = logSumExp(terms);
          if (grad) {
            grad.fill(0);
            parts.forEach((c, j) => {
              const r = Math.exp(terms[j] - lp);
              for (let i = 0; i < d; i++) grad[i] -= r * (z[i] - c.mean[i]) / c.sd[i] ** 2;
            });
          }
          return lp;
        },
      };
    }
    if (kind === "logistic") {
      const n = config.x.length;
      if (n < 1 || n > LIMITS.rows || config.y.length !== n) invalid(`logistic needs 1 to ${LIMITS.rows} rows of x and matching y`);
      const d = config.x[0].values.length;
      if (d < 1 || d > LIMITS.dimension) invalid(`logistic rows need 1 to ${LIMITS.dimension} predictors`);
      const x = config.x.map((row, i) => vector(row.values, d, `x[${i}]`));
      const y = config.y.map((v, i) => (v === 0 || v === 1) ? v : invalid(`y[${i}] must be 0 or 1`));
      const priorSd = config.priorSd ?? 1;
      if (!(priorSd >= 1e-3 && priorSd <= 1e3)) invalid("priorSd must be in [0.001, 1000]");
      const prior = -d * (HALF_LOG_2PI + Math.log(priorSd));
      return {
        d, normalized: false,
        logp(z, grad) {
          let lp = prior;
          if (grad) for (let i = 0; i < d; i++) grad[i] = -z[i] / priorSd ** 2;
          for (let i = 0; i < d; i++) lp -= z[i] ** 2 / (2 * priorSd ** 2);
          for (let r = 0; r < n; r++) {
            let eta = 0;
            for (let i = 0; i < d; i++) eta += x[r][i] * z[i];
            lp += y[r] * eta - log1pExp(eta);
            if (grad) {
              const residual = y[r] - sigmoid(eta);
              for (let i = 0; i < d; i++) grad[i] += residual * x[r][i];
            }
          }
          return lp;
        },
      };
    }
    return invalid('target must be "gaussian", "mixture" or "logistic"');
  }

  function init(config) {
    const model = target(config);
    const { d } = model;
    const estimators = config.estimators.length ? config.estimators : ["score"];
    if (estimators.length > ESTIMATORS.length || new Set(estimators).size !== estimators.length ||
        !estimators.every(e => ESTIMATORS.includes(e)))
      invalid(`estimators must be distinct values from: ${ESTIMATORS.join(", ")}`);
    const samples = config.samples ?? 16;
    if (!Number.isInteger(samples) || samples < 1 || samples > LIMITS.samples) invalid(`samples must be 1 to ${LIMITS.samples}`);
    if (estimators.includes("score-cv") && samples < 2) invalid("score-cv estimates its scaling from at least two samples");
    const draws = config.draws ?? 0;
    if (!Number.isInteger(draws) || draws < 0 || draws > Math.min(samples, LIMITS.draws))
      invalid(`draws must be 0 to min(samples, ${LIMITS.draws})`);
    const schedule = config.schedule ?? "adagrad";
    if (!["adagrad", "robbins-monro"].includes(schedule)) invalid('schedule must be "adagrad" or "robbins-monro"');
    const rate = config.rate ?? (schedule === "adagrad" ? 0.1 : 0.05);
    const delay = config.delay ?? 1, forget = config.forget ?? 0.7;
    if (!(rate > 0 && rate <= 10) || !(delay >= 0 && delay <= 1e6) || !(forget > 0.5 && forget <= 1))
      invalid("require rate in (0, 10], delay in [0, 1e6] and forget in (0.5, 1]");
    const maxSteps = config.maxSteps ?? 2000;
    if (!Number.isInteger(maxSteps) || maxSteps < 1 || maxSteps > LIMITS.steps) invalid(`maxSteps must be 1 to ${LIMITS.steps}`);
    const start = config.start;
    const mean = start?.mean.length ? vector(start.mean, d, "start.mean") : new Array(d).fill(0);
    const sd = start?.sd.length ? vector(start.sd, d, "start.sd") : new Array(d).fill(1);
    if (sd.some(x => x <= 0)) invalid("start.sd must be positive");
    const run = estimator => ({
      estimator, mean: [...mean], logSd: sd.map(Math.log), adagrad: new Array(2 * d).fill(0),
      elbo: NaN, average: NaN, variance: NaN, gradient: new Array(2 * d).fill(0), draws: [], diverged: false,
    });
    return { config: { ...config, estimators, samples, draws, schedule, rate, delay, forget, maxSteps },
      model, d, step: 0, runs: estimators.map(run) };
  }

  /** One estimate from S common standard-normal draws. Returns the gradient over [mean..., logSd...]. */
  function estimate(run, eps, model, d) {
    const S = eps.length, P = 2 * d;
    const sd = run.logSd.map(Math.exp);
    const terms = Array.from({ length: S }, () => new Array(P).fill(0));
    const scores = Array.from({ length: S }, () => new Array(P).fill(0));
    const f = new Array(S);
    const grad = new Array(d).fill(0);
    const reparam = run.estimator === "reparam";
    const z = new Array(d);
    for (let s = 0; s < S; s++) {
      let logq = 0;
      for (let i = 0; i < d; i++) {
        z[i] = run.mean[i] + sd[i] * eps[s][i];
        logq -= HALF_LOG_2PI + run.logSd[i] + eps[s][i] ** 2 / 2;
      }
      f[s] = model.logp(z, reparam ? grad : null) - logq;
      for (let i = 0; i < d; i++) {
        if (reparam) {
          // Pathwise derivative of log p plus the closed-form entropy gradient (1 per log sd).
          terms[s][i] = grad[i];
          terms[s][d + i] = grad[i] * sd[i] * eps[s][i] + 1;
        } else {
          scores[s][i] = eps[s][i] / sd[i];
          scores[s][d + i] = eps[s][i] ** 2 - 1;
          terms[s][i] = scores[s][i] * f[s];
          terms[s][d + i] = scores[s][d + i] * f[s];
        }
      }
    }
    if (run.estimator === "score-cv") {
      // a*_j = Cov(f h_j, h_j) / Var(h_j) per component, estimated from the same draws (§3.2).
      for (let j = 0; j < P; j++) {
        let mt = 0, mh = 0;
        for (let s = 0; s < S; s++) { mt += terms[s][j]; mh += scores[s][j]; }
        mt /= S; mh /= S;
        let cov = 0, vh = 0;
        for (let s = 0; s < S; s++) {
          cov += (terms[s][j] - mt) * (scores[s][j] - mh);
          vh += (scores[s][j] - mh) ** 2;
        }
        const a = vh > 0 ? cov / vh : 0;
        for (let s = 0; s < S; s++) terms[s][j] -= a * scores[s][j];
      }
    }
    const gradient = new Array(P).fill(0);
    let variance = 0;
    for (let j = 0; j < P; j++) {
      let m = 0, m2 = 0;
      for (let s = 0; s < S; s++) {
        const delta = terms[s][j] - m;
        m += delta / (s + 1);
        m2 += delta * (terms[s][j] - m);
      }
      gradient[j] = m;
      if (S > 1) variance += m2 / (S - 1) / S;
    }
    return { gradient, variance: S > 1 ? variance : NaN, elbo: f.reduce((a, b) => a + b, 0) / S };
  }

  /** @returns {false | void} */
  function step(s, ctx) {
    if (s.step >= s.config.maxSteps || s.runs.every(r => r.diverged)) return false;
    const { samples, draws, schedule, rate, delay, forget } = s.config;
    const eps = Array.from({ length: samples }, () =>
      Array.from({ length: s.d }, () => CracktroSim.sample({ kind: "normal", mean: 0, sd: 1 }, ctx.random)));
    s.step++;
    for (const run of s.runs) {
      if (run.diverged) continue;
      const { gradient, variance, elbo } = estimate(run, eps, s.model, s.d);
      if (!gradient.every(Number.isFinite) || !Number.isFinite(elbo)) { run.diverged = true; continue; }
      const rho = (schedule === "robbins-monro") ? rate * (s.step + delay) ** -forget : 0;
      for (let j = 0; j < gradient.length; j++) {
        let move;
        if (schedule === "adagrad") {
          run.adagrad[j] += gradient[j] ** 2;
          move = run.adagrad[j] > 0 ? rate * gradient[j] / Math.sqrt(run.adagrad[j]) : 0;
        } else move = rho * gradient[j];
        if (j < s.d) run.mean[j] += move;
        else run.logSd[j - s.d] = Math.min(LOG_SD[1], Math.max(LOG_SD[0], run.logSd[j - s.d] + move));
      }
      if (!run.mean.every(Number.isFinite)) { run.diverged = true; continue; }
      run.gradient = gradient;
      run.variance = variance;
      run.elbo = elbo;
      run.average = Number.isNaN(run.average) ? elbo : 0.95 * run.average + 0.05 * elbo;
      const sd = run.logSd.map(Math.exp);
      run.draws = eps.slice(0, draws).flatMap(e => e.map((x, i) => run.mean[i] + sd[i] * x));
    }
  }

  function publicState(s) {
    const optimum = s.model.optimum;
    return {
      target: s.config.target, dimension: s.d, normalized: s.model.normalized, samples: s.config.samples,
      ...(optimum ? { optimum } : {}),
      runs: s.runs.map(r => {
        const run = { estimator: r.estimator, mean: r.mean, sd: r.logSd.map(Math.exp), gradient: r.gradient,
          draws: r.draws, diverged: r.diverged };
        // Absent before the first step (and variance with one sample): no estimate yet, not zero.
        for (const key of ["elbo", "average", "variance"]) if (Number.isFinite(r[key])) run[key] = r[key];
        return run;
      }),
    };
  }

  // Rebuilds the closure-backed target after checkpoint restore.
  const clone = s => ({ ...structuredClone({ ...s, model: undefined }), model: target(s.config) });

  CracktroSim.simulator({
    service: "cracktro.sim.v1.Variational", model: "fixed-step",
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      Config: {
        target: [1, "string"], mean: [2, "double", "repeated"], cov: [3, "Row", "repeated"],
        components: [4, "Component", "repeated"], x: [5, "Row", "repeated"], y: [6, "double", "repeated"],
        priorSd: [7, "double", "optional"], estimators: [8, "string", "repeated"], samples: [9, "uint32", "optional"],
        schedule: [10, "string", "optional"], rate: [11, "double", "optional"], delay: [12, "double", "optional"],
        forget: [13, "double", "optional"], start: [14, "Start"], maxSteps: [15, "uint32", "optional"],
        draws: [16, "uint32", "optional"],
      },
      Row: { values: [1, "double", "repeated"] },
      Component: { weight: [1, "double"], mean: [2, "double", "repeated"], sd: [3, "double", "repeated"] },
      Start: { mean: [1, "double", "repeated"], sd: [2, "double", "repeated"] },
      Optimum: { mean: [1, "double", "repeated"], sd: [2, "double", "repeated"] },
      Run: {
        estimator: [1, "string"], mean: [2, "double", "repeated"], sd: [3, "double", "repeated"],
        elbo: [4, "double", "optional"], average: [5, "double", "optional"], variance: [6, "double", "optional"], gradient: [7, "double", "repeated"],
        draws: [8, "double", "repeated"], diverged: [9, "bool"],
      },
      State: {
        target: [1, "string"], dimension: [2, "uint32"], normalized: [3, "bool"], samples: [4, "uint32"],
        optimum: [5, "Optimum"], runs: [6, "Run", "repeated"],
      },
      DensityRequest: {
        axes: [1, "uint32", "repeated"], lower: [2, "double", "repeated"], upper: [3, "double", "repeated"],
        size: [4, "uint32"], at: [5, "double", "repeated"],
      },
      Density: { values: [1, "double", "repeated"], size: [2, "uint32"] },
    },
    config: "Config", state: "State", init, step, publicState,
    publishHz: 20, maxCheckpoints: 8,
    checkpoint: clone, restore: clone,
    commands: {
      // Log target density on a 1D line or 2D grid (row-major, y outer) through `at`; feed CracktroViz field contours.
      Density: {
        request: "DensityRequest", response: "Density", readonly: true,
        handle(s, { axes, lower, upper, size, at }) {
          const k = axes.length;
          if ((k !== 1 && k !== 2) || new Set(axes).size !== k || axes.some(a => a >= s.d))
            invalid(`axes must name 1 or 2 distinct coordinates below ${s.d}`);
          if (lower.length !== k || upper.length !== k || lower.some((x, i) => !(x < upper[i])) ||
              ![...lower, ...upper].every(Number.isFinite))
            invalid("lower and upper need one finite increasing bound per axis");
          if (!Number.isInteger(size) || size < 2 || size > LIMITS.grid) invalid(`size must be 2 to ${LIMITS.grid}`);
          const z = at.length ? vector(at, s.d, "at") : new Array(s.d).fill(0);
          const coord = (i, n) => lower[i] + (upper[i] - lower[i]) * n / (size - 1);
          const values = [];
          for (let row = 0; row < (k === 2 ? size : 1); row++) for (let col = 0; col < size; col++) {
            z[axes[0]] = coord(0, col);
            if (k === 2) z[axes[1]] = coord(1, row);
            values.push(s.model.logp(z, null));
          }
          return { values, size };
        },
      },
    },
  });
})();
