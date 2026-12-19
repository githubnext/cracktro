/// <reference path="./runtime.d.ts" />
// Resampling means and simulating known-variance z tests. All draws are worker-local.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const stats = CracktroSim.statistics;
  const { invalid, moments } = stats;
  const { limits } = stats.catalog.inference;
  const normal = /** @type {const} */ ({ kind: "normal", mean: 0, sd: 1 });

  function design({ method, data, column, size, effect, a, b }) {
    if (method === "power" || method === "sampling") {
      if (!(size >= 1 && size <= limits.size) || a !== undefined || b !== undefined)
        invalid(`expected size 1 to ${limits.size} and no A/B columns`);
      if (method === "power") {
        if (data || column !== undefined || !Number.isFinite(effect) || !effect || Math.abs(effect) > 100)
          invalid("power requires a nonzero standardized effect of magnitude at most 100 and no data");
        return { shift: effect * Math.sqrt(size), standardizedEffect: effect };
      }
      if (effect !== undefined) invalid("sampling does not take an effect");
      stats.validate(data);
      const values = stats.column(data, column);
      const { m2 } = moments(values);
      return { values, size, theoreticalSE: Math.sqrt(m2 / values.length / size) };
    }
    if (!["independent", "paired"].includes(method) || a === b ||
        [column, size, effect].some(x => x !== undefined))
      invalid("expected sampling, power or a comparison of two distinct columns");
    const n = stats.validate(data);
    if (n < 2) invalid("need at least two observations per arm");
    const left = stats.column(data, a), right = stats.column(data, b);
    // Center before shuffling so a large common offset doesn't obscure a small effect.
    const paired = method === "paired";
    const values = paired ? right.map((x, i) => x - left[i])
      : left.concat(right).map(x => x - left[0]);
    const first = moments(values.slice(0, n));
    const second = paired ? null : moments(values.slice(n));
    const estimate = paired ? first.mean : second.mean - first.mean;
    const df = paired ? n - 1 : 2 * n - 2;
    const sd = Math.sqrt(first.m2 / df + (second?.m2 ?? 0) / df);
    const standardizedEffect = sd ? estimate / sd : undefined;
    if (!Number.isFinite(estimate) || !Number.isFinite(standardizedEffect ?? 0))
      invalid("non-finite effect; rescale observations");
    return { values, size: n, estimate, standardizedEffect };
  }

  function init(config) {
    const { method, batch = 100, alpha = 0.05, comparisons = 1, pilot } = config;
    if (pilot) {
      if (method !== "power" || pilot.engine !== "monteCarlo" || !pilot.step || pilot.algorithm !== "mulberry32" ||
          !stats.catalog.monteCarlo.next.includes("inference"))
        invalid("pilot requires a completed Monte Carlo experiment and method power");
    }
    if (!(alpha >= 0.0001 && alpha <= 0.5 && comparisons >= 1 && comparisons <= limits.comparisons))
      invalid(`require alpha in [0.0001, 0.5] and 1 to ${limits.comparisons} comparisons`);
    const spec = design(config);
    const work = method === "power" ? comparisons : spec.size;
    if (!batch || batch > limits.batch || batch * work > limits.work)
      invalid(`require batch 1 to ${limits.batch} and at most ${limits.work} units per step`);
    const cutoff = alpha / comparisons;
    return {
      method, ...spec, batch, cutoff, work,
      z: stats.normalQuantile(1 - alpha / 2), adjusted: stats.normalQuantile(1 - cutoff / 2),
      totals: { samples: 0, mean: 0, m2: 0, reservoir: new Float64Array(stats.reservoirSize),
        extreme: 0, falsePositive: 0, familyError: 0, adjustedFamilyError: 0, detected: 0 },
    };
  }

  function powerTrial(s, totals, random) {
    // Share the first null draw with the shifted alternative, not with the other tests.
    const first = CracktroSim.sample(normal, random);
    let max = Math.abs(first);
    for (let i = 1; i < s.work; i++) max = Math.max(max, Math.abs(CracktroSim.sample(normal, random)));
    if (Math.abs(first) >= s.adjusted) totals.falsePositive++;
    if (max >= s.z) totals.familyError++;
    if (max >= s.adjusted) totals.adjustedFamilyError++;
    if (Math.abs(first + s.shift) >= s.adjusted) totals.detected++;
  }

  function resample({ method, values, size, estimate }, totals, random) {
    const draw = () => Math.floor(random() * size);
    let sum = 0, nullSum = 0;
    if (method === "independent") {
      const pool = values.slice();
      for (let i = 0; i < size; i++) {
        sum += values[size + draw()] - values[draw()];
        // Partial Fisher-Yates: the remaining half is the other arm.
        const j = i + Math.floor(random() * (pool.length - i));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (let i = 0; i < size; i++) nullSum += pool[size + i] - pool[i];
    } else {
      for (let i = 0; i < size; i++) {
        sum += method === "sampling" ? values[Math.floor(random() * values.length)] : values[draw()];
        if (method === "paired") nullSum += random() < 0.5 ? values[i] : -values[i];
      }
    }
    if (!Number.isFinite(nullSum)) invalid("non-finite permutation sum; rescale observations");
    if (method !== "sampling" && Math.abs(nullSum / size) >= Math.abs(estimate) * (1 - 1e-12))
      totals.extreme++;
    const value = sum / size;
    stats.record(totals, totals.reservoir, stats.slot(totals.samples, random), value, totals.samples);
  }

  async function step(s, ctx) {
    // Resume an interrupted batch at its PRNG position without exposing partial counts.
    const next = s.pending ??= structuredClone(s.totals);
    const trial = s.method === "power" ? powerTrial : resample;
    await stats.replicate(ctx, next, s.totals.samples + s.batch, () => trial(s, next, ctx.random), s.work);
    s.totals = next;
    s.pending = null;
  }

  function publicState({ method, totals, cutoff, estimate, theoreticalSE, standardizedEffect }) {
    const { samples, mean, m2, reservoir, extreme } = totals;
    const state = { samples, cutoff, theoreticalSE, standardizedEffect };
    if (method === "power") {
      if (!samples) return state;
      const power = totals.detected / samples;
      return { ...state, power, falseNegative: 1 - power, falsePositive: totals.falsePositive / samples,
        familyError: totals.familyError / samples, adjustedFamilyError: totals.adjustedFamilyError / samples };
    }
    const sampling = method === "sampling";
    if (!samples && sampling) return state;
    const sorted = reservoir.slice(0, samples).sort();
    const result = {
      name: sampling ? "Sample mean" : "Mean B - A", estimate: sampling ? mean : estimate,
      stderr: samples > 1 ? Math.sqrt(m2 / (samples - 1)) : undefined,
      low: samples ? stats.quantile(sorted, cutoff / 2) : undefined,
      high: samples ? stats.quantile(sorted, 1 - cutoff / 2) : undefined,
    };
    if (sampling || !samples) return { ...state, result };
    const pValue = (extreme + 1) / (samples + 1);
    return { ...state, result, extreme, pValue, reject: pValue <= cutoff };
  }

  stats.register("inference", {
    service: "cracktro.sim.v1.Inference", model: "fixed-step",
    summarize: ({ samples, result, power, cutoff, pValue, reject }) => ({
      estimates: result ? [{
        ...result,
        interval: samples ? { kind: pValue === undefined ? "sampling" : "bootstrap",
          level: 1 - cutoff, low: result.low, high: result.high } : undefined,
        test: pValue === undefined ? undefined : { statistic: result.estimate, pValue, alpha: cutoff, reject },
      }] : power === undefined ? [] : [{ name: "Power", estimate: power }],
      diagnostics: [`${samples} trials`, `Per-test cutoff: ${cutoff}`],
      warnings: pValue !== undefined && 1 / (samples + 1) > cutoff
        ? ["Too few permutations to reach the per-test cutoff."] : [],
    }),
    types: {
      Config: {
        method: [1, "string"], batch: [2, "uint32", "optional"], alpha: [3, "double", "optional"],
        comparisons: [4, "uint32", "optional"], data: [5, "Dataset"], column: [6, "string", "optional"],
        size: [7, "uint32", "optional"], effect: [8, "double", "optional"],
        a: [9, "string", "optional"], b: [10, "string", "optional"], pilot: [11, "StatisticalOrigin"],
      },
      State: {
        samples: [1, "double"], cutoff: [2, "double"], result: [3, "StatisticalResult"],
        theoreticalSE: [4, "double", "optional"], standardizedEffect: [5, "double", "optional"],
        extreme: [6, "double", "optional"], pValue: [7, "double", "optional"], reject: [8, "bool", "optional"],
        falsePositive: [9, "double", "optional"], familyError: [10, "double", "optional"],
        adjustedFamilyError: [11, "double", "optional"], power: [12, "double", "optional"],
        falseNegative: [13, "double", "optional"],
      },
    },
    config: "Config", state: "State", init, step, publicState,
    publishHz: 20, maxCheckpoints: 8,
    checkpoint: s => structuredClone(s), restore: data => structuredClone(data),
  });
})();
