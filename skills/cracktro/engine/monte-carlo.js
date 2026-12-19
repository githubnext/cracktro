/// <reference path="./runtime.d.ts" />
// Illustrative scalar experiments. Inputs within a trial are independent; across experiments,
// align inputs by position for paired comparisons. No expression language or user callbacks.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const { statistics } = CracktroSim;
  const { invalid, reservoirSize: RESERVOIR, update, quantile, slot: reservoirSlot } = statistics;

  function init({ batch = 1000, experiments = [], quantiles = [], histogram }) {
    const limits = statistics.catalog.monteCarlo.limits;
    if (!batch || batch > limits.batch) invalid(`batch must be between 1 and ${limits.batch}`);
    if (!experiments.length || experiments.length > limits.experiments) invalid(`declare 1 to ${limits.experiments} experiments`);
    if (quantiles.length > 16 || quantiles.some(p => !(p >= 0 && p <= 1)))
      invalid("supply at most 16 quantile probabilities in [0, 1]");
    if (histogram) {
      const { min, max, bins } = histogram;
      if (!(min < max && Number.isFinite(max - min) && bins >= 1 && bins <= limits.bins))
        invalid(`histogram requires a finite range min < max and 1 to ${limits.bins} bins`);
    }
    const names = new Set();
    const specs = experiments.map(({ name, inputs, operation = "sum", threshold, scale = 1, offset = 0 }) => {
      if (!name.trim() || name.length > 80 || names.has(name))
        invalid("experiment names must be nonempty, unique and at most 80 characters");
      names.add(name);
      if (!inputs.length || inputs.length > limits.inputs) invalid(`${name}: declare 1 to ${limits.inputs} inputs`);
      inputs.forEach(CracktroSim.validateDistribution);
      if (!["sum", "sumSquares", "product", "min", "max"].includes(operation))
        invalid(`${name}: unknown operation`);
      if (![scale, offset, threshold ?? 0].every(Number.isFinite))
        invalid(`${name}: scale, offset and threshold must be finite`);
      return { name, inputs, operation, threshold, scale, offset };
    });
    const results = specs.map(() => ({
      value: { mean: 0, m2: 0 }, delta: { mean: 0, m2: 0 },
      reservoir: new Float64Array(RESERVOIR),
      counts: new Float64Array(histogram ? histogram.bins + 2 : 0),
    }));
    return {
      batch, specs, histogram, quantiles: quantiles.length ? quantiles : [0.5, 0.9, 0.99],
      samples: 0, results, width: Math.max(...specs.map(s => s.inputs.length)),
    };
  }

  function record(result, n, x, baseline, slot, histogram) {
    update(result.value, x, n);
    update(result.delta, x - baseline, n);
    if (slot < RESERVOIR) result.reservoir[slot] = x;
    if (histogram) {
      const { min, max, bins } = histogram;
      // Underflow, then equal-width [left, right) buckets, then overflow (including max).
      const bin = x < min ? 0 : x >= max ? bins + 1 : Math.min(bins, 1 + Math.floor((x - min) / (max - min) * bins));
      result.counts[bin]++;
    }
  }

  async function step(s, ctx) {
    // A deadline can interrupt a step. Keep incomplete work private and resume it on
    // retry so the published sample count and the PRNG stay aligned with the clock.
    const next = s.pending ??= { samples: s.samples, results: structuredClone(s.results) };
    const uniforms = new Float64Array(2 * s.width);
    let cursor;
    const draw = () => uniforms[cursor++];
    await statistics.replicate(ctx, next, s.samples + s.batch, n => {
      // Reserve two uniforms per slot (Box-Muller uses both). Even constant inputs
      // consume their slot, so a change of distribution cannot shift later inputs.
      for (let i = 0; i < uniforms.length; i++) uniforms[i] = ctx.random();
      // Algorithm R: retain the same uniformly sampled rows for every experiment.
      const slot = reservoirSlot(n, ctx.random);
      let baseline;
      for (let j = 0; j < s.specs.length; j++) {
        const { name, inputs, operation, threshold, scale, offset } = s.specs[j];
        let x = 0;
        for (let i = 0; i < inputs.length; i++) {
          cursor = 2 * i;
          const v = CracktroSim.sample(inputs[i], draw);
          if (!Number.isFinite(v)) invalid(`${name}: non-finite draw`);
          switch (operation) {
            case "sum": x += v; break;
            case "sumSquares": x += v * v; break;
            case "product": x = i ? x * v : v; break;
            case "min": x = i ? Math.min(x, v) : v; break;
            case "max": x = i ? Math.max(x, v) : v; break;
          }
        }
        if (!Number.isFinite(x)) invalid(`${name}: non-finite aggregate`);
        if (threshold !== undefined) x = Number(x <= threshold);
        x = offset + scale * x;
        if (j === 0) baseline = x;
        record(next.results[j], n, x, baseline, slot, s.histogram);
      }
    });
    s.samples = next.samples;
    s.results = next.results;
    s.pending = null;
  }

  function publicState({ samples, specs, results, quantiles }) {
    return { samples, results: results.map(({ value, delta, reservoir, counts }, i) => {
      // Nearest ranks are exact through RESERVOIR trials; beyond that, approximate
      // (including endpoints). Sort a copy: publishing must never affect replay.
      const sorted = reservoir.slice(0, samples).sort();
      const variance = samples > 1 ? value.m2 / (samples - 1) : 0;
      const stderr = samples ? Math.sqrt(variance / samples) : 0;
      // Pointwise large-sample normal approximation for the mean, not prediction
      // bounds or a sequential guarantee. Ignore uncertainties until n >= 2.
      return {
        name: specs[i].name, mean: value.mean, variance, stderr,
        ciLow: value.mean - 1.96 * stderr, ciHigh: value.mean + 1.96 * stderr,
        deltaMean: delta.mean, deltaStderr: samples > 1 ? Math.sqrt(delta.m2 / (samples - 1) / samples) : 0,
        quantiles: samples ? quantiles.map(p => quantile(sorted, p)) : [],
        histogram: Array.from(counts),
      };
    }) };
  }

  statistics.register("monteCarlo", {
    service: "cracktro.sim.v1.MonteCarlo", model: "monte-carlo",
    summarize: ({ samples, results }) => ({
      estimates: samples ? results.map(({ name, mean, stderr, ciLow, ciHigh }) => samples > 1
        ? { name, estimate: mean, stderr, low: ciLow, high: ciHigh,
          interval: { kind: "normal-mean", level: 0.95, low: ciLow, high: ciHigh } }
        : { name, estimate: mean }) : [],
      warnings: samples < 2 ? ["Mean uncertainty requires at least two trials."] : [],
      diagnostics: [`${samples} trials`, samples > RESERVOIR
        ? `Quantiles estimated from a reservoir of ${RESERVOIR} trials.`
        : "Exact nearest-rank quantiles."],
    }),
    types: {
      Config: {
        batch: [1, "uint32", "optional"], experiments: [2, "Experiment", "repeated"],
        quantiles: [3, "double", "repeated"], histogram: [4, "Histogram"],
      },
      Experiment: {
        name: [1, "string"], inputs: [2, "Distribution", "repeated"], operation: [3, "string", "optional"],
        threshold: [4, "double", "optional"], scale: [5, "double", "optional"], offset: [6, "double", "optional"],
      },
      Histogram: { min: [1, "double", "optional"], max: [2, "double", "optional"], bins: [3, "uint32"] },
      State: { samples: [1, "double"], results: [2, "Result", "repeated"] },
      Result: {
        name: [1, "string"], mean: [2, "double"], variance: [3, "double"], stderr: [4, "double"],
        ciLow: [5, "double"], ciHigh: [6, "double"], deltaMean: [7, "double"], deltaStderr: [8, "double"],
        quantiles: [9, "double", "repeated"], histogram: [10, "double", "repeated"],
      },
    },
    config: "Config", state: "State", init, step, publicState,
    publishHz: 20, maxCheckpoints: 8,
    checkpoint: s => structuredClone(s), restore: data => structuredClone(data),
  });
})();
