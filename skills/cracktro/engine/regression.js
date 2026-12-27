/// <reference path="./runtime.d.ts" />
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const { statistics } = CracktroSim;
  const { invalid } = statistics;
  const limits = statistics.catalog.regression.limits;
  const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
  const sigmoid = x => x < 0 ? Math.exp(x) / (1 + Math.exp(x)) : 1 / (1 + Math.exp(-x));
  function finite(x) {
    if (!Number.isFinite(x)) invalid("non-finite regression result; rescale the data");
    return x;
  }

  /** @param {CracktroDeck.Sim.RegressionConfig & {data: CracktroDeck.Sim.Dataset}} config */
  function init({ data, predictors, response, family = "linear", ridge = 0, validation = 0, test = 0, partition, predict = [] }) {
    const n = statistics.validate(data);
    if (n > limits.rows || !predictors.length || predictors.length > limits.predictors || new Set(predictors).size !== predictors.length ||
        predictors.includes(response) || predictors.includes("(intercept)"))
      invalid(`expected up to ${limits.rows} rows and 1-${limits.predictors} distinct predictors excluding response and (intercept)`);
    if (partition) {
      if (validation || test) invalid("choose a fixed partition or holdout counts, not both");
      const { train, validation: valid, test: held } = partition;
      if (train.length + valid.length + held.length !== n) invalid("partition must cover every row");
      const indices = [...train, ...valid, ...held];
      if (new Set(indices).size !== n || indices.some(i => i >= n))
        invalid("partition must contain each zero-based row index exactly once");
    }
    if ((partition?.train.length ?? n - validation - test) <= predictors.length + 1)
      invalid("too few training rows for residual degrees of freedom");
    if (!["linear", "logistic"].includes(family) || !(ridge >= 0 && ridge <= 1e6))
      invalid("expected linear or logistic family and ridge in [0, 1000000]");
    if (predict.length && (predict.length !== predictors.length || !predict.every(Number.isFinite)))
      invalid("predict requires one finite value per predictor");
    const y = statistics.column(data, response);
    if (family === "logistic" && y.some(v => v !== 0 && v !== 1)) invalid("logistic response must be binary (0 or 1)");
    const columns = predictors.map(name => statistics.column(data, name));
    return {
      predictors, columns, y, family, ridge, validation, test, partition, predict,
      state: { fits: 0, associations: [], coefficients: [], scores: [], observations: [] },
    };
  }

  // Cholesky on the standardized information matrix. Refuse unstable pivots
  // rather than silently dropping columns or changing the requested penalty.
  function factor(a) {
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j <= i; j++) {
        let v = a[i][j];
        for (let k = 0; k < j; k++) v -= a[i][k] * a[j][k];
        if (i === j && !(v > 1e-10)) invalid("singular design or separation; try ridge");
        a[i][j] = i === j ? Math.sqrt(v) : v / a[j][j];
      }
    }
    return a;
  }

  function forward(l, b) {
    const x = b.slice();
    for (let i = 0; i < x.length; i++) {
      for (let j = 0; j < i; j++) x[i] -= l[i][j] * x[j];
      x[i] /= l[i][i];
    }
    return x;
  }

  function solve(l, b) {
    const x = forward(l, b);
    for (let i = x.length - 1; i >= 0; i--) {
      for (let j = i + 1; j < x.length; j++) x[i] -= l[j][i] * x[j];
      x[i] = finite(x[i] / l[i][i]);
    }
    return x;
  }

  function varianceFactor(l, x) {
    const z = forward(l, x);
    return finite(dot(z, z));
  }

  const { moments } = statistics;

  // Least squares is one Newton step. For logistic regression damp large
  // steps in logit space, including on near-separated training samples.
  async function fit(train, rows, y, logistic, ridge, ctx) {
    let beta = rows[0].map(() => 0);
    for (let iteration = 0; iteration < 64; iteration++) {
      const gradient = beta.map((v, j) => j ? -ridge * v : 0);
      const info = beta.map((_, j) => beta.map((_, k) => j && j === k ? ridge : 0));
      for (const i of train) {
        const x = rows[i], eta = dot(x, beta);
        const residual = logistic ? (y[i] ? sigmoid(-eta) : -sigmoid(eta)) : y[i];
        const weight = logistic ? sigmoid(eta) * sigmoid(-eta) : 1;
        for (let j = 0; j < x.length; j++) {
          gradient[j] += x[j] * residual;
          for (let k = 0; k <= j; k++) info[j][k] += x[j] * weight * x[k];
        }
      }
      const l = factor(info), delta = solve(l, gradient);
      if (!logistic) return { beta: delta, l };
      const maxChange = Math.max(...train.map(i => Math.abs(dot(rows[i], delta))));
      if (maxChange < 1e-9) return { beta, l };
      const scale = 1 / Math.max(1, maxChange);
      beta = beta.map((b, j) => b + scale * delta[j]);
      if (ctx.shouldYield()) await ctx.yield();
    }
    invalid("logistic fit did not converge; check separation or try ridge");
  }

  async function step(s, ctx) {
    const { y, columns, predictors, ridge, predict } = s;
    const logistic = s.family === "logistic";
    // Keep the permutation if a deadline interrupts the solve before publication.
    const groups = s.pending ??= s.partition ?? statistics.partition(y.length, s.validation, s.test, ctx.random);
    const { train } = groups, n = train.length;
    const target = moments(y, train);
    if (!(target.m2 > 0)) invalid("constant training response; check the split");
    const stats = columns.map(values => moments(values, train));
    const sd = stats.map(m => Math.sqrt(m.m2 / n));
    if (sd.some(x => !(x > 0))) invalid("constant training predictor; check the split");
    const associations = columns.map((values, j) => {
      const cross = train.reduce((sum, i) => sum + (values[i] - stats[j].mean) * (y[i] - target.mean), 0);
      return { name: predictors[j], covariance: finite(cross / (n - 1)),
        correlation: finite(cross / Math.sqrt(stats[j].m2) / Math.sqrt(target.m2)) };
    });
    const design = values => [1, ...values.map((v, j) => finite((v - stats[j].mean) / sd[j]))];
    const rows = y.map((_, i) => design(columns.map(values => values[i])));
    if (ctx.shouldYield()) await ctx.yield();
    const centered = logistic ? y : y.map(v => v - target.mean);
    const { beta, l } = await fit(train, rows, centered, logistic, ridge, ctx);
    if (!logistic) beta[0] += target.mean;
    const slopes = sd.map((scale, j) => finite(beta[j + 1] / scale));
    const intercept = finite(beta[0] - dot(slopes, stats.map(m => m.mean)));
    const coefficients = [{ name: "(intercept)", estimate: intercept },
      ...slopes.map((estimate, j) => ({ name: predictors[j], estimate }))];
    const scores = [];
    /** @type {CracktroDeck.Sim.RegressionObservation[]} */
    const observations = [];
    let mse;
    for (const [name, indices] of Object.entries(groups)) {
      if (!indices.length) continue;
      let sse = 0, loss = 0;
      for (const index of indices) {
        const eta = finite(dot(rows[index], beta)), fitted = logistic ? sigmoid(eta) : eta;
        const residual = y[index] - fitted;
        sse += residual ** 2;
        if (logistic) loss += Math.max(0, eta) - y[index] * eta + Math.log1p(Math.exp(-Math.abs(eta)));
        observations.push({ index, split: name, fitted, residual });
      }
      const count = indices.length;
      const score = { name, count, rmse: finite(Math.sqrt(sse / count)) };
      if (logistic) score.logLoss = finite(loss / count);
      else {
        const total = moments(y, indices).m2;
        if (total > 0) score.r2 = finite(1 - sse / total);
      }
      scores.push(score);
      if (name === "train") mse = sse / (n - beta.length);
    }
    if (!logistic && !ridge) {
      for (const obs of observations.slice(0, n)) {
        const h = obs.leverage = varianceFactor(l, rows[obs.index]);
        if (h >= 1 - 1e-12 || mse <= (32 * Number.EPSILON) ** 2 * target.m2) continue;
        obs.standardized = finite(obs.residual / Math.sqrt(mse * (1 - h)));
        obs.cook = finite(obs.standardized ** 2 * h / (beta.length * (1 - h)));
      }
    }
    /** @type {Omit<CracktroDeck.Sim.RegressionState, "report">} */
    const state = { fits: s.state.fits + 1, associations, coefficients, scores, observations,
      standardized: { means: stats.map(m => m.mean), scales: sd, beta } };
    if (predict.length) {
      const x = design(predict), eta = finite(dot(x, beta));
      const link = logistic ? sigmoid : finite;
      const prediction = { name: logistic ? "probability" : "response", estimate: link(eta) };
      if (!ridge) {
        const h = varianceFactor(l, x);
        const width = finite(statistics.normalQuantile(0.975) * Math.sqrt(logistic ? h : mse * (1 + h)));
        prediction.low = link(eta - width);
        prediction.high = link(eta + width);
      }
      state.prediction = prediction;
    }
    s.state = state;
    s.pending = null;
  }

  statistics.register("regression", {
    service: "cracktro.sim.v1.Regression", model: "fixed-step",
    summarize: (state, { family = "linear" }) => ({
      model: state.fits ? { family, coefficients: state.coefficients, prediction: state.prediction } : undefined,
      estimates: state.prediction ? [...state.coefficients, state.prediction] : state.coefficients,
      diagnostics: state.scores.map(s => `${s.name}: n=${s.count}, RMSE=${s.rmse}`),
      warnings: state.scores.length === 1 ? ["Training error alone does not measure held-out performance."] : [],
    }),
    types: {
      Config: {
        data: [1, "Dataset"], predictors: [2, "string", "repeated"], response: [3, "string"],
        family: [4, "string", "optional"], ridge: [5, "double", "optional"], validation: [6, "uint32"],
        test: [7, "uint32"], predict: [8, "double", "repeated"], partition: [9, "Partition"],
      },
      State: {
        fits: [1, "double"], associations: [2, "Association", "repeated"], coefficients: [3, "StatisticalResult", "repeated"],
        scores: [4, "Score", "repeated"], observations: [5, "RegressionObservation", "repeated"], prediction: [6, "StatisticalResult"],
        standardized: [7, "StandardizedFit"],
      },
      StandardizedFit: { means: [1, "double", "repeated"], scales: [2, "double", "repeated"], beta: [3, "double", "repeated"] },
      Association: { name: [1, "string"], covariance: [2, "double"], correlation: [3, "double"] },
      Score: {
        name: [1, "string"], count: [2, "uint32"], rmse: [3, "double"],
        r2: [4, "double", "optional"], logLoss: [5, "double", "optional"],
      },
      RegressionObservation: {
        index: [1, "uint32"], split: [2, "string"], fitted: [3, "double"], residual: [4, "double"],
        leverage: [5, "double", "optional"], standardized: [6, "double", "optional"], cook: [7, "double", "optional"],
      },
    },
    config: "Config", state: "State", init, step, publicState: s => s.state,
    checkpointEvery: 8, maxCheckpoints: 4, checkpoint: s => structuredClone(s), restore: data => structuredClone(data),
  });
})();
