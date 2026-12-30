import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bootstrapMeanInterval,
  paretoFrontier,
  summarizeDistribution,
  summarizePairedRuns,
  terminalSensitivityDesign,
} from "../sim/experiments.mjs";

test("paired summaries preserve common-seed comparisons and deterministic uncertainty", () => {
  const runs = [
    { seed: 11, breakbulk: { throughput: 8, laborHours: 40 }, container: { throughput: 12, laborHours: 30 } },
    { seed: 12, breakbulk: { throughput: 9, laborHours: 38 }, container: { throughput: 11, laborHours: 32 } },
    { seed: 13, breakbulk: { throughput: 7, laborHours: 45 }, container: { throughput: 10, laborHours: 35 } },
  ];
  const throughput = summarizePairedRuns(runs, "throughput", "higher", { seed: 29, resamples: 500 });
  const labor = summarizePairedRuns(runs, "laborHours", "lower", { seed: 29, resamples: 500 });
  assert.equal(throughput.n, 3);
  assert.deepEqual(throughput.differences, [4, 2, 3]);
  assert.equal(throughput.meanImprovement, 3);
  assert.deepEqual(throughput.interval, summarizePairedRuns(runs, "throughput", "higher",
    { seed: 29, resamples: 500 }).interval);
  assert.deepEqual(labor.differences, [10, 6, 10]);
  assert.equal(labor.positiveShare, 1);
});

test("distribution summaries and bootstrap intervals validate and preserve their inputs", () => {
  const values = [8, 2, 4, 6];
  assert.deepEqual(summarizeDistribution(values), {
    n: 4, min: 2, q1: 3.5, median: 5, q3: 6.5, max: 8, mean: 5,
  });
  const interval = bootstrapMeanInterval(values, { seed: 7, resamples: 400 });
  assert.ok(interval.lower <= 5 && interval.upper >= 5);
  assert.deepEqual(values, [8, 2, 4, 6]);
  assert.throws(() => bootstrapMeanInterval([1, Number.NaN]), /finite values/);
  assert.throws(() => bootstrapMeanInterval([1, 2], { resamples: 99 }), /bootstrap/);
});

test("paired analysis rejects mismatched or invalid seed-level results", () => {
  assert.throws(() => summarizePairedRuns([{ seed: 1, breakbulk: { x: 1 }, container: { x: 2 } }],
    "x", "higher"), /2-512/);
  assert.throws(() => summarizePairedRuns([
    { seed: 1, breakbulk: { x: 1 }, container: { x: 2 } },
    { seed: 1, breakbulk: { x: 2 }, container: { x: 3 } },
  ], "x", "higher"), /unique/);
  assert.throws(() => summarizePairedRuns([
    { seed: 1, breakbulk: { x: 1 }, container: { x: 2 } },
    { seed: 2, breakbulk: { x: 2 }, container: {} },
  ], "x", "higher"), /missing finite/);
});

test("sensitivity designs are unique, bounded and validated", () => {
  const scenarios = terminalSensitivityDesign();
  assert.equal(scenarios.length, 24);
  assert.equal(new Set(scenarios.map(row => JSON.stringify(row))).size, scenarios.length);
  assert.throws(() => terminalSensitivityDesign({ cranes: [0] }), /cranes axis/);
  assert.throws(() => terminalSensitivityDesign({
    cranes: Array.from({ length: 8 }, (_, i) => i + 1),
    berths: Array.from({ length: 8 }, (_, i) => i + 1),
    yardCapacities: [1, 2, 3],
  }), /exceeds/);
});

test("Pareto filtering keeps only non-dominated throughput, labor and backlog tradeoffs", () => {
  const rows = [
    { id: "balanced", throughput: 20, laborHours: 40, backlog: 4 },
    { id: "fast", throughput: 24, laborHours: 55, backlog: 7 },
    { id: "lean", throughput: 18, laborHours: 30, backlog: 2 },
    { id: "dominated", throughput: 17, laborHours: 42, backlog: 5 },
  ];
  const frontier = paretoFrontier(rows, [
    { key: "throughput", direction: "higher" },
    { key: "laborHours", direction: "lower" },
    { key: "backlog", direction: "lower" },
  ]);
  assert.deepEqual(frontier.map(row => row.id), ["balanced", "fast", "lean"]);
  assert.throws(() => paretoFrontier(rows, [{ key: "throughput", direction: "sideways" }]), /objectives/);
});
