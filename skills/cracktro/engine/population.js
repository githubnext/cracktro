/// <reference path="./runtime.d.ts" />
// Each replication draws a fresh survey from the same finite frame.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const stats = CracktroSim.statistics;
  const invalid = message => { throw new CracktroSim.SimError(CracktroSim.Code.INVALID_ARGUMENT, message); };

  function subset(data, indices) {
    return { columns: data.columns.map(({ name, values, labels }) => values?.length
      ? { name, values: indices.map(i => values[i]) }
      : { name, labels: indices.map(i => labels[i]) }) };
  }

  function weightsFor(weights, size) {
    if (weights.length !== size || weights.some(w => !(w >= 0)) ||
        !Number.isFinite(weights.reduce((a, b) => a + b, 0)) || !weights.some(w => w > 0))
      invalid("expected one nonnegative weight per row with positive finite total");
    return weights;
  }

  // Recompute mass after removal rather than subtracting from a running total:
  // small weights can become significant once a dominant unit is gone.
  function weighted(weights, random) {
    const target = random() * weights.reduce((a, b) => a + b, 0);
    let sum = 0, last = -1;
    for (let i = 0; i < weights.length; i++) {
      if (weights[i] > 0) last = i;
      sum += weights[i];
      if (target < sum) return i;
    }
    return last; // rounded to the upper endpoint
  }

  async function frame({ population, mixture, attributes }, ctx) {
    const { size, data } = population ?? {};
    if (!size || size > 10000) invalid("population size must be 1–10000");
    if (data) {
      if (mixture || attributes.length || stats.validate(data) !== size)
        invalid("imported data must match size and cannot include generators");
      return data;
    }
    const width = (mixture?.data?.columns.length ?? 0) + attributes.length;
    if (!width || width > 32 || width * size > 50000) invalid("expected 1–32 attributes and at most 50000 cells");
    const result = { columns: [] };
    if (mixture) {
      const count = stats.validate(mixture.data);
      if (count > 64) invalid("at most 64 mixture components");
      const weights = weightsFor(mixture.weights, count);
      const rows = Array.from({ length: size }, () => weighted(weights, ctx.random));
      result.columns = subset(mixture.data, rows).columns;
    }
    const numeric = new Map();
    for (const col of result.columns) if (col.values) numeric.set(col.name, col.values);
    let work = 0;
    for (const { name, distribution, expression } of attributes) {
      if (!!distribution === !!expression) invalid(`${name}: supply a distribution or expression`);
      if (distribution) CracktroSim.validateDistribution(distribution);
      if (expression) {
        const pending = [expression];
        for (let j = 0; j < pending.length; j++) {
          const args = pending[j].args;
          if (pending.length + args.length > 64) invalid("at most 64 expression nodes");
          pending.push(...args);
        }
      }
      const values = [];
      for (let i = 0; i < size; i++) {
        const x = distribution ? CracktroSim.sample(distribution, ctx.random) :
          stats.expression(expression, ref => numeric.get(ref)?.[i] ?? invalid(`unknown numeric attribute ${ref}`));
        values.push(x);
        if (++work % 256 === 0 && ctx.shouldYield()) await ctx.yield();
      }
      result.columns.push({ name, values });
      numeric.set(name, values);
    }
    stats.validate(result);
    return result;
  }

  function summarize(values, indices) {
    const m = { mean: 0, m2: 0 };
    indices.forEach((i, j) => stats.update(m, values[i], j + 1));
    return m;
  }

  async function init(config, ctx) {
    const { method = "random", count, replacement, outcome, cohort, weight } = config;
    const data = await frame(config, ctx);
    const values = stats.column(data, outcome);
    const size = values.length;
    const rows = Array.from({ length: size }, (_, i) => i);
    if (!["random", "weighted", "biased", "cluster", "stratified"].includes(method))
      invalid("unknown sampling method");
    const labels = data.columns.find(c => c.name === cohort)?.labels;
    if ((cohort !== undefined || method === "cluster" || method === "stratified") && !labels?.length)
      invalid("expected a categorical cohort column");
    const groups = new Map();
    labels?.forEach((label, i) => {
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(i);
    });
    if (groups.size > 128) invalid("at most 128 cohorts");
    const unequal = method === "weighted" || method === "biased";
    if (unequal !== (weight !== undefined)) invalid("weight is required only for weighted or biased sampling");
    const weights = unequal ? weightsFor(stats.column(data, weight), size) : undefined;
    const clusters = [...groups.values()];
    const available = method === "cluster" ? clusters.length : weights ? weights.filter(w => w > 0).length : size;
    if (!count || count > 10000 || (!replacement && count > available))
      invalid("invalid draw count for eligible units");
    if (weights && size * count > 1000000) invalid("weighted work exceeds 1000000 row visits per pass");
    const maxRows = method !== "cluster" ? count : replacement
      ? count * Math.max(...clusters.map(g => g.length)) : size;
    if (maxRows > 10000 || maxRows * data.columns.length > 50000) invalid("sample too large");
    const { mean, m2 } = summarize(values, rows);
    return {
      data, rows, clusters, groups, labels, weights, values, method, count, replacement,
      populationMean: mean, populationVariance: m2 / size,
      draws: 0, averageError: 0, sample: { indices: [], data: { columns: [] } },
    };
  }

  function select(pool, n, replacement, random) {
    const bag = replacement ? pool : pool.slice();
    const selected = [];
    for (let j = 0; j < n; j++) {
      const k = Math.floor(random() * bag.length);
      selected.push(bag[k]);
      if (!replacement) {
        bag[k] = bag[bag.length - 1];
        bag.pop();
      }
    }
    return selected;
  }

  function step(s, { random }) {
    const { method, count, replacement, clusters, rows, values } = s;
    let indices;
    if (s.weights) {
      const weights = s.weights.slice();
      indices = [];
      for (let j = 0; j < count; j++) {
        const i = weighted(weights, random);
        indices.push(i);
        if (!replacement) weights[i] = 0;
      }
    } else if (method === "cluster") {
      indices = select(clusters, count, replacement, random).flat();
    } else if (method === "stratified") {
      // Random-start systematic rounding gives exact total and proportional expected quotas.
      let carry = Math.floor(random() * rows.length);
      indices = [];
      for (const group of clusters) {
        carry += count * group.length;
        indices.push(...select(group, Math.floor(carry / rows.length), replacement, random));
        carry %= rows.length;
      }
    } else {
      indices = select(rows, count, replacement, random);
    }
    const { mean, m2 } = summarize(values, indices);
    s.sample = { indices, data: subset(s.data, indices) };
    s.sampleMean = mean;
    s.sampleVariance = indices.length > 1 ? m2 / (indices.length - 1) : undefined;
    s.error = mean - s.populationMean;
    s.averageError += (s.error - s.averageError) / ++s.draws;
  }

  function publicState(s) {
    const { draws, sample, populationMean, populationVariance, sampleMean, sampleVariance, error, averageError } = s;
    const counts = new Map();
    if (s.labels) for (const i of sample.indices) {
      const label = s.labels[i];
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const cohorts = [...s.groups].map(([label, group]) => ({
      label, populationCount: group.length, sampleCount: counts.get(label) ?? 0,
    }));
    const size = s.rows.length;
    const distance = draws && cohorts.length ? cohorts.reduce((sum, g) =>
      sum + Math.abs(g.populationCount / size - g.sampleCount / sample.indices.length), 0) / 2 : undefined;
    return {
      size, draws, sample, populationMean, populationVariance, sampleMean, sampleVariance, error, cohorts, distance,
      bias: draws ? { name: "Mean signed error", estimate: averageError } : undefined,
    };
  }

  CracktroSim.simulator({
    service: "cracktro.sim.v1.PopulationSurvey", model: "monte-carlo",
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      ...stats.types,
      Config: {
        population: [1, "Population"], mixture: [2, "Mixture"], attributes: [3, "Attribute", "repeated"],
        outcome: [4, "string"], cohort: [5, "string", "optional"], count: [6, "uint32"],
        method: [7, "string", "optional"], replacement: [8, "bool"], weight: [9, "string", "optional"],
      },
      Mixture: { data: [1, "Dataset"], weights: [2, "double", "repeated"] },
      Attribute: { name: [1, "string"], distribution: [2, "Distribution"], expression: [3, "Expression"] },
      State: {
        size: [1, "uint32"], draws: [2, "double"], sample: [3, "Sample"], populationMean: [4, "double"],
        populationVariance: [5, "double"], sampleMean: [6, "double", "optional"], sampleVariance: [7, "double", "optional"],
        error: [8, "double", "optional"], bias: [9, "StatisticalResult"], cohorts: [10, "Cohort", "repeated"],
        distance: [11, "double", "optional"],
      },
      Cohort: { label: [1, "string"], populationCount: [2, "uint32"], sampleCount: [3, "uint32"] },
    },
    config: "Config", state: "State", init, step, publicState,
    // Only scalars and the sample reference change; the frame and past samples are immutable.
    publishHz: 10, maxCheckpoints: 4, checkpoint: s => ({ ...s }), restore: s => ({ ...s }),
  });
})();
