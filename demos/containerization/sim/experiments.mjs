const MAX_SAMPLES = 512;
const MAX_RESAMPLES = 10000;
const MAX_SCENARIOS = 128;

function assertFiniteValues(values, name, maxLength = MAX_SAMPLES) {
  if (!Array.isArray(values) || values.length < 1 || values.length > maxLength ||
      values.some(value => !Number.isFinite(value))) {
    throw new RangeError(`${name} must contain 1-${maxLength} finite values`);
  }
}

function quantile(sorted, probability) {
  const index = (sorted.length - 1) * probability;
  const lower = Math.floor(index);
  const fraction = index - lower;
  return sorted[lower] + (sorted[Math.min(lower + 1, sorted.length - 1)] - sorted[lower]) * fraction;
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return quantile(sorted, 0.5);
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function summarizeDistribution(values) {
  assertFiniteValues(values, "values");
  const sorted = [...values].sort((a, b) => a - b);
  return {
    n: values.length,
    min: sorted[0],
    q1: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    q3: quantile(sorted, 0.75),
    max: sorted.at(-1),
    mean: mean(values),
  };
}

export function bootstrapMeanInterval(values, { confidence = 0.95, resamples = 2000, seed = 41 } = {}) {
  assertFiniteValues(values, "values");
  if (!Number.isFinite(confidence) || confidence <= 0 || confidence >= 1 ||
      !Number.isInteger(resamples) || resamples < 100 || resamples > MAX_RESAMPLES ||
      !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError("invalid bootstrap confidence, resample count, or seed");
  }
  const random = seededRandom(seed);
  const estimates = Array.from({ length: resamples }, () => {
    let total = 0;
    for (let i = 0; i < values.length; i++) {
      total += values[Math.floor(random() * values.length)];
    }
    return total / values.length;
  }).sort((a, b) => a - b);
  const tail = (1 - confidence) / 2;
  return {
    confidence,
    lower: quantile(estimates, tail),
    upper: quantile(estimates, 1 - tail),
    resamples,
    seed,
  };
}

export function summarizePairedRuns(runs, metric, direction, options = {}) {
  if (!Array.isArray(runs) || runs.length < 2 || runs.length > MAX_SAMPLES ||
      typeof metric !== "string" || !metric ||
      !["higher", "lower"].includes(direction)) {
    throw new RangeError("paired runs need 2-512 trials, a metric, and a direction");
  }
  const seeds = new Set();
  const differences = runs.map(run => {
    if (!Number.isInteger(run.seed) || run.seed < 0 || run.seed > 0xffffffff || seeds.has(run.seed)) {
      throw new RangeError("paired runs need unique unsigned seeds");
    }
    seeds.add(run.seed);
    const breakbulk = run.breakbulk?.[metric];
    const container = run.container?.[metric];
    if (!Number.isFinite(breakbulk) || !Number.isFinite(container)) {
      throw new RangeError(`paired runs are missing finite ${metric} values`);
    }
    return direction === "higher" ? container - breakbulk : breakbulk - container;
  });
  return {
    metric,
    direction,
    n: runs.length,
    differences,
    meanImprovement: mean(differences),
    medianImprovement: median(differences),
    positiveShare: differences.filter(value => value > 0).length / differences.length,
    interval: bootstrapMeanInterval(differences, options),
  };
}

export function terminalSensitivityDesign({
  cranes = [1, 2, 4],
  berths = [1, 2],
  yardCapacities = [10, 30],
  railShares = [0, 0.5],
} = {}) {
  const axes = [
    ["cranes", cranes, value => Number.isInteger(value) && value >= 1 && value <= 8],
    ["berths", berths, value => Number.isInteger(value) && value >= 1 && value <= 8],
    ["yardCapacity", yardCapacities, value => Number.isInteger(value) && value >= 1 && value <= 200],
    ["railShare", railShares, value => Number.isFinite(value) && value >= 0 && value <= 1],
  ];
  let count = 1;
  for (const [name, values, valid] of axes) {
    if (!Array.isArray(values) || values.length === 0 || values.some(value => !valid(value)) ||
        new Set(values).size !== values.length) {
      throw new RangeError(`${name} axis must contain unique in-range values`);
    }
    count *= values.length;
  }
  if (count > MAX_SCENARIOS) throw new RangeError(`sensitivity design exceeds ${MAX_SCENARIOS} scenarios`);
  return axes.reduce((rows, [name, values]) =>
    rows.flatMap(row => values.map(value => ({ ...row, [name]: value }))), [{}]);
}

export function paretoFrontier(rows, objectives) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > MAX_SAMPLES ||
      !Array.isArray(objectives) || objectives.length < 2) {
    throw new RangeError("Pareto analysis needs 1-512 rows and at least two objectives");
  }
  const ids = new Set();
  for (const row of rows) {
    if (typeof row.id !== "string" || !row.id || ids.has(row.id)) {
      throw new RangeError("Pareto rows need unique string ids");
    }
    ids.add(row.id);
  }
  for (const objective of objectives) {
    if (typeof objective.key !== "string" || !["higher", "lower"].includes(objective.direction) ||
        rows.some(row => !Number.isFinite(row[objective.key]))) {
      throw new RangeError("Pareto objectives need finite values and a higher/lower direction");
    }
  }
  const betterOrEqual = (a, b, objective) => objective.direction === "higher"
    ? a[objective.key] >= b[objective.key] : a[objective.key] <= b[objective.key];
  const strictlyBetter = (a, b, objective) => objective.direction === "higher"
    ? a[objective.key] > b[objective.key] : a[objective.key] < b[objective.key];
  return rows.filter(candidate => !rows.some(other =>
    other !== candidate &&
    objectives.every(objective => betterOrEqual(other, candidate, objective)) &&
    objectives.some(objective => strictlyBetter(other, candidate, objective))));
}
