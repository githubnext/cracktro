/// <reference path="./runtime.d.ts" />
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const { statistics } = CracktroSim;
  const { invalid } = statistics;
  const limits = statistics.catalog.bayes.limits;

  // I_x(a,b) = P(Binomial(a+b-1,x) >= a). Scale all masses by the modal
  // mass and walk outwards so neither factorials nor tiny starting tails are needed.
  function betaQuantile(a, b, p) {
    const n = a + b - 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 52; i++) {
      const x = (lo + hi) / 2, mode = Math.floor((n + 1) * x);
      let total = 1, tail = Number(mode >= a);
      for (let k = mode, mass = 1; k > 0 && mass > 1e-20; k--) {
        mass *= k * (1 - x) / ((n - k + 1) * x);
        total += mass;
        if (k > a) tail += mass;
      }
      for (let k = mode, mass = 1; k < n && mass > 1e-20; k++) {
        mass *= (n - k) * x / ((k + 1) * (1 - x));
        total += mass;
        if (k >= a - 1) tail += mass;
      }
      if (tail < p * total) lo = x; else hi = x;
    }
    return (lo + hi) / 2;
  }

  function init(config) {
    const { family, data, column, truth, count, level = 0.95, ...params } = config;
    if (!(level >= 0.5 && level <= 0.999)) invalid("level must be in [0.5, 0.999]");
    const binary = x => x === 0 || x === 1;
    const bounded = x => Math.abs(x) <= 1e6;
    const scale = x => x >= 1e-4 && x <= 1e6;
    let valid;
    /** @type {CracktroDeck.Sim.Distribution} */
    let source;
    if (family === "beta") {
      if (Object.keys(params).length !== 2 || ![params.alpha, params.beta].every(x => Number.isInteger(x) && x >= 1 && x <= limits.betaShape))
        invalid(`beta requires integer alpha and beta in [1, ${limits.betaShape}]`);
      valid = binary;
      source = { kind: "bernoulli", p: truth };
    } else if (family === "normal") {
      if (Object.keys(params).length !== 3 || !bounded(params.mean) || !scale(params.sd) || !scale(params.noise))
        invalid("normal requires |mean| <= 1e6 and sd and noise in [0.0001, 1e6]");
      valid = bounded;
      source = { kind: "normal", mean: truth, sd: params.noise };
    } else if (family === "binary") {
      const { baseRate, sensitivity, falsePositive } = params;
      if (Object.keys(params).length !== 3 || ![baseRate, sensitivity, falsePositive].every(x => x > 0 && x < 1))
        invalid("binary requires baseRate, sensitivity and falsePositive in (0, 1)");
      valid = binary;
      source = { kind: "bernoulli", p: truth ? sensitivity : falsePositive };
    } else invalid("unknown Bayesian family");

    let values;
    if (data) {
      if (truth !== undefined || count !== undefined) invalid("choose either data or generated observations");
      statistics.validate(data);
      values = statistics.column(data, column);
      if (!values.every(valid)) invalid("observations outside the model domain");
    } else {
      if (column !== undefined || !(count >= 1 && count <= limits.observations) ||
          !(family === "beta" ? truth >= 0 && truth <= 1 : valid(truth)))
        invalid(`generation requires a valid truth and count in [1, ${limits.observations}]`);
      CracktroSim.validateDistribution(source);
    }
    const s = { family, params, level, values, source, count: values?.length ?? count,
      observations: 0, successes: 0, moments: { mean: 0, m2: 0 } };
    return { ...s, prior: infer(s).posterior };
  }

  /** @returns {false | void} */
  function step(s, ctx) {
    if (s.observations === s.count) return false;
    const x = s.values ? s.values[s.observations] : CracktroSim.sample(s.source, ctx.random);
    s.last = x;
    s.observations++;
    if (s.family === "normal") statistics.update(s.moments, x, s.observations);
    else s.successes += x;
  }

  function infer({ family, params, observations: n, successes, moments, level }) {
    const q = (1 - level) / 2;
    const bernoulli = p => ({
      name: "Bernoulli", estimate: p, sd: Math.sqrt(p * (1 - p)),
      low: Number(p > 1 - q), high: Number(p > q),
    });
    if (family === "binary") {
      const { baseRate, sensitivity, falsePositive } = params;
      const log = p => successes * Math.log(p) + (n - successes) * Math.log1p(-p);
      const logTrue = log(sensitivity), logFalse = log(falsePositive);
      // Recompute from counts, not a rounded (possibly saturated) posterior.
      const odds = Math.log(baseRate) - Math.log1p(-baseRate) + (logTrue - logFalse);
      const ratio = Math.exp(-Math.abs(odds));
      const p = n === 0 ? baseRate : (odds < 0 ? ratio : 1) / (1 + ratio);
      return { likelihood: { successes, logTrue, logFalse }, posterior: bernoulli(p),
        predictive: bernoulli(p * sensitivity + (1 - p) * falsePositive) };
    }
    if (family === "beta") {
      const alpha = params.alpha + successes, beta = params.beta + n - successes;
      const p = alpha / (alpha + beta);
      return { likelihood: { successes }, predictive: bernoulli(p),
        posterior: { name: "Beta", alpha, beta, estimate: p, sd: Math.sqrt(p * (1 - p) / (alpha + beta + 1)),
          low: betaQuantile(alpha, beta, q), high: 1 - betaQuantile(beta, alpha, q) } };
    }
    const { mean, sd, noise } = params;
    const z = statistics.normalQuantile(1 - q);
    const precision = 1 / sd ** 2, weight = n / noise ** 2;
    const estimate = n ? (precision * mean + weight * moments.mean) / (precision + weight) : mean;
    const normal = sd => ({ name: "Normal", estimate, sd, low: estimate - z * sd, high: estimate + z * sd });
    const spread = 1 / Math.sqrt(precision + weight);
    return { likelihood: n ? { mean: moments.mean, sd: noise / Math.sqrt(n) } : {},
      posterior: normal(spread), predictive: normal(Math.hypot(spread, noise)) };
  }

  statistics.register("bayes", {
    service: "cracktro.sim.v1.Bayes", model: "fixed-step",
    summarize: state => ({
      estimates: ["prior", "posterior", "predictive"].map(name => {
        const { estimate, low, high } = state[name];
        return { name, estimate, low, high,
          interval: { kind: name === "predictive" ? "predictive" : "credible", level: state.level, low, high } };
      }),
      diagnostics: [`Observations: ${state.observations}`, `Interval level: ${state.level}`],
    }),
    types: {
      Config: {
        family: [1, "string"], data: [2, "Dataset"], column: [3, "string", "optional"],
        truth: [4, "double", "optional"], count: [5, "uint32", "optional"], level: [6, "double", "optional"],
        alpha: [7, "double", "optional"], beta: [8, "double", "optional"],
        baseRate: [9, "double", "optional"], sensitivity: [10, "double", "optional"],
        falsePositive: [11, "double", "optional"], mean: [12, "double", "optional"],
        sd: [13, "double", "optional"], noise: [14, "double", "optional"],
      },
      BayesDistribution: {
        ...statistics.types.StatisticalResult, sd: [6, "double"],
        alpha: [7, "double", "optional"], beta: [8, "double", "optional"],
      },
      Likelihood: {
        successes: [1, "uint32", "optional"], mean: [2, "double", "optional"], sd: [3, "double", "optional"],
        logTrue: [4, "double", "optional"], logFalse: [5, "double", "optional"],
      },
      State: {
        family: [1, "string"], observations: [2, "uint32"], last: [3, "double", "optional"], level: [4, "double"],
        prior: [5, "BayesDistribution"], posterior: [6, "BayesDistribution"],
        predictive: [7, "BayesDistribution"], likelihood: [8, "Likelihood"],
      },
    },
    config: "Config", state: "State", init, step,
    publicState: s => ({ family: s.family, observations: s.observations, last: s.last, level: s.level,
      prior: s.prior, ...infer(s) }),
    publishHz: 20, maxCheckpoints: 8,
    checkpoint: s => ({ ...s, moments: { ...s.moments } }),
    restore: s => ({ ...s, moments: { ...s.moments } }),
  });
})();
