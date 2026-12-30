import assert from "node:assert/strict";
import { test } from "node:test";
import plot from "./viz-plot.js";
import viz from "./viz.js";

const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);
const closeAll = (a, b, tolerance) => {
  assert.equal(a.length, b.length);
  a.forEach((v, i) => close(v, b[i], tolerance));
};
const pulse = (m, center, width = 2) => Array.from({ length: m }, (_, t) => Math.exp(-(((t - center) / width) ** 2)));
const wave = (m, phase, period = 16) => Array.from({ length: m }, (_, t) => Math.sin(2 * Math.PI * (t + phase) / period));
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
// Direct O(m^2) evaluation of R_l(a, b) = sum_t a[t] b[t - l].
function direct(a, b, normalization) {
  const m = a.length, na = Math.sqrt(dot(a, a)), nb = Math.sqrt(dot(b, b));
  return Array.from({ length: 2 * m - 1 }, (_, i) => {
    const lag = i - (m - 1);
    let r = 0;
    for (let t = 0; t < m; t++) if (t - lag >= 0 && t - lag < m) r += a[t] * b[t - lag];
    return normalization === "none" ? r : normalization === "biased" ? r / m
      : normalization === "unbiased" ? r / (m - Math.abs(lag)) : r / (na * nb);
  });
}
function check(scene) {
  viz.validate(scene);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene);
}

test("zscore standardizes, honors ddof, flags constants and rejects missing values", () => {
  const xs = [2, 4, 4, 4, 5, 5, 7, 9];
  const sample = plot.zscore(xs), population = plot.zscore(xs, { ddof: 0 });
  close(sample.mean, 5);
  close(population.sd, 2);
  close(sample.sd, Math.sqrt(32 / 7));
  assert.equal(sample.constant, false);
  close(sample.values.reduce((a, b) => a + b, 0), 0);
  close(sample.values.reduce((a, b) => a + b * b, 0), 7);
  assert.deepEqual(plot.zscore([3, 3, 3]), { values: [0, 0, 0], mean: 3, sd: 0, constant: true });
  assert.equal(plot.zscore([1, 1 + 1e-13, 1]).constant, true);
  for (const bad of [[1, null, 3], [1, undefined, 3], [1, NaN, 3], [1, Infinity, 3], [1, "2", 3]])
    assert.throws(() => plot.zscore(bad), /finite number/);
  assert.throws(() => plot.zscore([1]), RangeError);
  assert.throws(() => plot.zscore(Array(16385).fill(1)), RangeError);
  assert.throws(() => plot.zscore(xs, { ddof: 2 }), /ddof/);
});

test("FFT cross-correlation matches the direct formula for every normalization", () => {
  const a = [0.3, -1.2, 2.5, 0.7, -0.4, 1.9, -2.2, 0.1, 0.8], b = [1.1, 0.2, -0.9, 1.7, 2.3, -1.4, 0.6, -0.5, 0.05];
  for (const normalization of ["coefficient", "biased", "unbiased", "none"]) {
    const result = plot.crossCorrelation(a, b, { normalization });
    assert.deepEqual(result.lags, Array.from({ length: 17 }, (_, i) => i - 8));
    closeAll(result.values, direct(a, b, normalization), 1e-10);
    const best = Math.max(...result.values);
    close(result.maxCorrelation, best);
    close(result.values[result.bestLag + 8], best);
    assert.equal(result.constant, false);
  }
  const unnormalized = plot.crossCorrelation(a, b, { normalization: "coefficient" });
  assert.ok(unnormalized.values.every(v => Math.abs(v) <= 1));
  close(unnormalized.sbd, 1 - unnormalized.maxCorrelation);
  const large = Array.from({ length: 300 }, (_, i) => Math.sin(i / 7) + Math.cos(i * i / 50));
  closeAll(plot.crossCorrelation(large, large.slice().reverse(), { normalization: "none" }).values,
    direct(large, large.slice().reverse(), "none"), 1e-8);
});

test("lag convention: shifting the candidate by bestLag aligns it onto the reference", () => {
  const a = pulse(40, 12), shift = 7;
  const b = Array.from({ length: 40 }, (_, t) => a[t - shift] ?? 0);
  assert.equal(b[12 + shift], a[12]);
  const cc = plot.crossCorrelation(a, b);
  assert.equal(cc.bestLag, -shift);
  close(cc.sbd, 0, 1e-12);
  const aligned = plot.alignSeries(a, b, { normalize: false });
  assert.equal(aligned.lag, -shift);
  closeAll(aligned.aligned.slice(0, 33), a.slice(0, 33), 1e-12);
  assert.ok(aligned.pairs.every(([ref, cand]) => cand - ref === shift));
  assert.equal(aligned.pairs.length, 40 - shift);
  assert.deepEqual(plot.alignSeries(b, a, { normalize: false }).lag, shift);
});

test("equal maxima choose the smallest shift, then the negative lag", () => {
  const tie = plot.crossCorrelation([0, 1, 0], [1, 0, 1]);
  assert.equal(tie.bestLag, -1);
  assert.equal(plot.crossCorrelation([1, 0, 0, 1], [1, 0, 0, 0]).bestLag, 0);
  close(tie.maxCorrelation, 1 / Math.SQRT2);
});

test("unequal lengths fail unless a policy pads or resamples", () => {
  const short = [1, 2, 3, 2], long = [0, 1, 2, 3, 2, 1];
  assert.throws(() => plot.crossCorrelation(short, long), RangeError);
  assert.throws(() => plot.alignSeries(short, long), RangeError);
  assert.throws(() => plot.crossCorrelation(short, long, { lengthPolicy: "stretch" }), /lengthPolicy/);
  const padded = plot.crossCorrelation(short, long, { lengthPolicy: "pad", normalization: "none" });
  assert.equal(padded.lags.length, 11);
  closeAll(padded.values, direct([...short, 0, 0], long, "none"), 1e-10);
  const resampled = plot.crossCorrelation(short, long, { lengthPolicy: "resample", normalization: "none" });
  // Linear resampling stretches the 4-point series so both endpoints land on the 6-point grid.
  closeAll(resampled.values, direct([1, 1.6, 2.2, 2.8, 2.6, 2], long, "none"), 1e-9);
  assert.equal(resampled.lags.length, 11);
  assert.throws(() => plot.crossCorrelation(Array(4097).fill(1), Array(4097).fill(1)), RangeError);
  for (const bad of [[1, NaN], [null, 1], [1, undefined]])
    assert.throws(() => plot.crossCorrelation(bad, [1, 2]), TypeError);
});

test("constant and zero-norm series follow the explicit SBD policy", () => {
  const both = plot.crossCorrelation([0, 0, 0], [0, 0, 0]);
  assert.deepEqual(both.values, [0, 0, 1, 0, 0]);
  assert.deepEqual([both.bestLag, both.maxCorrelation, both.sbd, both.constant], [0, 1, 0, true]);
  const one = plot.crossCorrelation([0, 0, 0], [1, 2, 3]);
  assert.deepEqual(one.values, [0, 0, 0, 0, 0]);
  assert.deepEqual([one.bestLag, one.maxCorrelation, one.sbd, one.constant], [0, 0, 1, true]);
  assert.equal(plot.alignSeries([4, 4, 4], [1, 2, 3]).distance, 1);
  assert.equal(plot.alignSeries([4, 4, 4], [7, 7, 7]).distance, 0);
});

test("SBD is shift, offset and scale invariant where Euclidean distance is not", () => {
  const x = [0.4, 1.3, 2.9, 1.2, -0.7, -1.9, -0.3, 0.9, 2.1, 0.6, -0.8, -1.1];
  for (const [c, b] of [[3, 5], [0.25, -2], [100, 0]]) {
    const scaled = x.map(v => c * v + b);
    close(plot.alignSeries(x, scaled).distance, 0, 1e-12);
  }
  const a = pulse(48, 14, 2), b = pulse(48, 30, 2);
  const sbd = plot.alignSeries(a, b), euclidean = plot.alignSeries(a, b, { method: "euclidean" });
  assert.ok(sbd.distance < 0.1, `${sbd.distance}`);
  assert.ok(euclidean.distance > 5, `${euclidean.distance}`);
  assert.equal(euclidean.lag, 0);
  assert.deepEqual(euclidean.pairs.slice(0, 2), [[0, 0], [1, 1]]);
  assert.equal(sbd.lag, -16);
  assert.ok(sbd.distance >= 0 && sbd.distance <= 2);
});

test("DTW warps locally while SBD only shifts globally", () => {
  const ref = [...pulse(60, 12, 1.5).map((v, t) => v + pulse(60, 36, 1.5)[t])];
  const warped = [...pulse(60, 12, 1.5).map((v, t) => v + pulse(60, 46, 1.5)[t])];
  const sbd = plot.alignSeries(ref, warped), dtw = plot.alignSeries(ref, warped, { method: "dtw" });
  assert.equal(new Set(sbd.pairs.map(([i, j]) => j - i)).size, 1);
  assert.ok(new Set(dtw.pairs.map(([i, j]) => j - i)).size > 3);
  const residual = plot.alignSeries(ref, warped, { method: "euclidean" });
  const shiftResidual = Math.hypot(...sbd.reference.map((v, i) => v - sbd.aligned[i]));
  assert.ok(dtw.distance < shiftResidual / 2, `${dtw.distance} vs ${shiftResidual}`);
  assert.ok(dtw.distance < residual.distance / 4);
  // DTW paths are monotone, start and end at the corners, and cover every reference index.
  assert.deepEqual(dtw.pairs[0], [0, 0]);
  assert.deepEqual(dtw.pairs.at(-1), [59, 59]);
  assert.ok(dtw.pairs.every(([i, j], k) => !k || (i - dtw.pairs[k - 1][0] <= 1 && j - dtw.pairs[k - 1][1] <= 1 &&
    i >= dtw.pairs[k - 1][0] && j >= dtw.pairs[k - 1][1])));
  assert.equal(dtw.aligned.length, 60);
  // A zero-width band is the lockstep Euclidean distance; the exact DP agrees with brute force.
  close(plot.alignSeries(ref, warped, { method: "dtw", window: 0 }).distance, residual.distance, 1e-12);
  const small = plot.alignSeries([0, 1, 2, 1], [0, 0, 1, 2], { method: "dtw", normalize: false, includeMatrix: true });
  assert.equal(small.distance, 1);
  assert.deepEqual(small.costMatrix[3][3], 1);
  assert.deepEqual(small.pairs, [[0, 0], [0, 1], [1, 2], [2, 3], [3, 3]]);
  const banded = plot.alignSeries([0, 1, 2, 1], [0, 0, 1, 2], { method: "dtw", normalize: false, window: 1, includeMatrix: true });
  assert.equal(banded.costMatrix[0][3], null);
  assert.throws(() => plot.alignSeries(ref, warped, { method: "dtw", window: 60 }), RangeError);
  assert.throws(() => plot.alignSeries(ref, warped, { window: 3 }), /dtw/);
  assert.throws(() => plot.alignSeries(Array(513).fill(1).map((_, i) => i), Array(513).fill(1).map((_, i) => -i), { method: "dtw" }), /512/);
  assert.throws(() => plot.alignSeries(Array.from({ length: 129 }, (_, i) => i % 7), Array.from({ length: 129 }, (_, i) => i % 5), { method: "dtw", includeMatrix: true }), /costMatrix/);
});

test("shapeCentroid recovers the pulse where the arithmetic mean flattens it", () => {
  const centers = [8, 14, 20, 26, 32, 38];
  const members = centers.map((c, i) => pulse(48, c, 2).map((v, t) => v + 0.01 * Math.sin(i * 3 + t)));
  const summary = plot.shapeCentroid(members, { reference: members[2] });
  assert.equal(summary.degenerate, false);
  assert.equal(summary.referenceUsed, true);
  const truth = plot.zscore(pulse(48, 20, 2)).values;
  const similarity = dot(summary.centroid, truth) / Math.sqrt(dot(summary.centroid, summary.centroid) * dot(truth, truth));
  assert.ok(similarity > 0.95, `${similarity}`);
  assert.ok(Math.max(...summary.centroid) > 3);
  assert.ok(Math.max(...summary.arithmeticMean) < Math.max(...summary.centroid) / 2);
  assert.deepEqual(summary.lags.slice(0, 3), [12, 6, 0]);
  assert.equal(summary.residuals.length, 6);
  assert.equal(summary.spread.sd.length, 48);
  summary.spread.sd.forEach((sd, t) => {
    close(summary.spread.low[t], summary.alignedMean[t] - sd);
    close(summary.spread.high[t], summary.alignedMean[t] + sd);
  });
  // Naive averaging of the unaligned members spreads the pulse, so aligned members vary much less.
  const naive = plot.shapeCentroid(members);
  assert.equal(naive.referenceUsed, false);
  assert.ok(Math.max(...summary.spread.sd) < Math.max(...naive.spread.sd) + 1);
  assert.deepEqual(plot.shapeCentroid(members, { reference: members[2] }).centroid, summary.centroid);
});

test("shapeCentroid is the dominant eigenvector of Q'SQ with a deterministic sign", () => {
  for (const count of [3, 20]) {
    const members = Array.from({ length: count }, (_, i) => Array.from({ length: 10 }, (_, t) =>
      Math.sin(t * 0.9 + i * 0.3) + 0.4 * Math.cos(t * 1.7 * (1 + i % 3)) + 0.02 * ((i * 7 + t * 3) % 5)));
    const summary = plot.shapeCentroid(members);
    const centered = summary.aligned.map(xs => xs.map(v => v - xs.reduce((a, b) => a + b, 0) / xs.length));
    const apply = v => centered.reduce((acc, y) => acc.map((a, t) => a + dot(y, v) * y[t]), Array(10).fill(0));
    const unit = summary.centroid.map(v => v / Math.sqrt(dot(summary.centroid, summary.centroid)));
    const image = apply(unit), rayleigh = dot(unit, image);
    closeAll(image, unit.map(v => v * rayleigh), 1e-7);
    close(rayleigh, summary.eigenvalue, 1e-7);
    let power = Array.from({ length: 10 }, (_, t) => 1 + t % 3), top = 0;
    for (let i = 0; i < 2000; i++) {
      const next = apply(power), size = Math.sqrt(dot(next, next));
      power = next.map(v => v / size);
      top = size;
    }
    close(top, summary.eigenvalue, 1e-6);
    // Negating every member leaves the centroid unchanged only up to sign; the orientation rule fixes it.
    const flipped = plot.shapeCentroid(members.map(xs => xs.map(v => -v)));
    assert.ok(dot(summary.normalized[0], summary.centroid) >= 0);
    assert.ok(dot(flipped.normalized[0], flipped.centroid) >= 0);
  }
  const symmetric = plot.shapeCentroid([[0, 1, -1, 0], [0, -1, 1, 0]]);
  const first = symmetric.centroid.find(v => Math.abs(v) > 1e-12);
  assert.ok(first > 0);
});

test("degenerate clusters and constant members are explicit", () => {
  const constant = plot.shapeCentroid([[2, 2, 2, 2], [5, 5, 5, 5]]);
  assert.equal(constant.degenerate, true);
  assert.deepEqual(constant.centroid, [0, 0, 0, 0]);
  assert.equal(constant.eigenvalue, 0);
  const mixed = plot.shapeCentroid([[1, 2, 3, 2], [4, 4, 4, 4], [1, 2, 3, 2]], { reference: [1, 2, 3, 2] });
  assert.equal(mixed.degenerate, false);
  assert.deepEqual(mixed.normalized[1], [0, 0, 0, 0]);
  assert.equal(plot.shapeCentroid([[1, 2, 4, 3]]).degenerate, false);
  assert.throws(() => plot.shapeCentroid([[1, 2, 3], [1, 2]]), /equal lengths/);
  assert.throws(() => plot.shapeCentroid([]), RangeError);
  assert.throws(() => plot.shapeCentroid([[1, NaN, 3]]), TypeError);
  assert.throws(() => plot.shapeCentroid([Array(257).fill(1)]), RangeError);
});

function families() {
  const rows = [];
  for (let i = 0; i < 6; i++) rows.push({ id: `pulse${i}`, group: "pulse", values: pulse(40, 8 + 4 * i).map((v, t) => v + 0.01 * Math.sin(i + t)) });
  for (let i = 0; i < 6; i++) rows.push({ id: `wave${i}`, group: "wave", values: wave(40, 3 * i).map((v, t) => v + 0.01 * Math.cos(i * t)) });
  return rows;
}

test("kShape separates shifted shape families deterministically and records inspectable history", () => {
  const rows = families();
  const result = plot.kShape(rows, { k: 2 });
  assert.deepEqual(plot.kShape(rows, { k: 2 }), result);
  assert.equal(result.converged, true);
  assert.equal(result.clusters.length, 2);
  const pulses = new Set(rows.filter(r => r.group === "pulse").map(r => result.assignments[r.id]));
  const waves = new Set(rows.filter(r => r.group === "wave").map(r => result.assignments[r.id]));
  assert.equal(pulses.size, 1);
  assert.equal(waves.size, 1);
  assert.notDeepEqual([...pulses], [...waves]);
  assert.equal(result.history[0].kind, "initial");
  assert.equal(result.history.at(-1).kind, "convergence");
  assert.equal(result.history.at(-1).changed, 0);
  assert.equal(result.milestones.totalSteps, result.history.length);
  assert.equal(result.iterations, result.history.length - 1);
  close(result.objective, Object.values(result.distances).reduce((a, b) => a + b, 0));
  assert.ok(result.objective < 1, `${result.objective}`);
  for (const row of rows) {
    const alignment = result.alignments[row.id];
    assert.equal(alignment.cluster, result.assignments[row.id]);
    closeAll(alignment.residual, alignment.aligned.map((v, t) => v - result.clusters[alignment.cluster].centroid[t]));
  }
  assert.deepEqual(result.constant, []);
  assert.notDeepEqual(plot.kShape(rows, { k: 2, seed: 7 }).history[0].assignments, undefined);
});

test("kShape keeps clusters non-empty, flags constant rows and rejects invalid input", () => {
  // Exact duplicates tie everywhere: ties keep the current cluster, so seeding yields k non-empty, converged clusters.
  const same = Array.from({ length: 4 }, (_, i) => ({ id: `s${i}`, values: wave(12, 0) }));
  const result = plot.kShape(same, { k: 3 });
  assert.equal(result.converged, true);
  assert.ok(result.clusters.every(c => c.size >= 1));
  assert.equal(result.clusters.reduce((sum, c) => sum + c.size, 0), 4);
  assert.deepEqual(result.reassignedEmpty, []);
  const every = plot.kShape(same, { k: 4 });
  assert.deepEqual(every.clusters.map(c => c.size), [1, 1, 1, 1]);
  assert.equal(every.objective, 0);
  const withConstant = plot.kShape([...families().slice(0, 4), { id: "flat", values: Array(40).fill(3) }], { k: 2 });
  assert.deepEqual(withConstant.constant, ["flat"]);
  assert.deepEqual(withConstant.normalized.flat, Array(40).fill(0));
  const lengths = [{ id: "a", values: [1, 3, 2, 4] }, { id: "b", values: [1, 3, 2, 4, 3, 5] }];
  assert.throws(() => plot.kShape(lengths, { k: 1 }), /unequal/);
  assert.equal(plot.kShape(lengths, { k: 1, lengthPolicy: "pad" }).length, 6);
  assert.equal(plot.kShape(lengths, { k: 2, lengthPolicy: "resample" }).clusters.length, 2);
  assert.throws(() => plot.kShape(families(), { k: 0 }), RangeError);
  assert.throws(() => plot.kShape(families(), { k: 17 }), RangeError);
  assert.throws(() => plot.kShape([{ id: "a", values: [1, NaN, 2] }], { k: 1 }), TypeError);
  assert.throws(() => plot.kShape([{ id: "a", values: [1, 2] }, { id: "a", values: [1, 2] }], { k: 1 }), /unique/);
  assert.throws(() => plot.kShape(families(), { k: 2, maxIterations: 0 }), RangeError);
  assert.equal(plot.kShape(families(), { k: 2, maxIterations: 1 }).iterations, 1);
});

test("kShape flags SBD outliers with a quartile fence", () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ id: `n${i}`, values: wave(32, i % 3, 16).map((v, t) => v + 0.02 * Math.sin(i * t)) }));
  rows.push({ id: "odd", values: wave(32, 0, 5) });
  const result = plot.kShape(rows, { k: 1 });
  assert.deepEqual(result.outliers.map(o => o.id), ["odd"]);
  assert.ok(result.outliers[0].distance > result.outliers[0].fence);
});

test("series view renders stable, portable small multiples with optional alignment", () => {
  const rows = families().map(({ id, values, group }) => ({ id, values, group }));
  for (const align of ["none", "zscore", "sbd"]) {
    const scene = plot.layout({ view: "series", series: rows, align, columns: 2, width: 640, height: 480 });
    check(scene);
    assert.deepEqual(scene.marks.filter(m => m.id.startsWith("series:")).map(m => m.id), rows.map(r => `series:${r.id}`));
    assert.ok(scene.marks.some(m => m.id === 'group:"pulse"'));
    assert.equal(scene.marks.filter(m => m.id.startsWith("centroid:")).length, align === "sbd" ? 2 : 0);
    assert.match(scene.summary, /12 series in 2 panels/);
    assert.deepEqual(plot.layout({ view: "series", series: rows, align, columns: 2, width: 640, height: 480 }), scene);
  }
  const overlay = plot.layout({ view: "series", series: [
    { id: "a", values: [1, 2, 3] }, { id: "b", values: [3, 2, 1], role: "centroid" }, { id: "c", values: [0, 5, 0], role: "outlier" },
  ] });
  check(overlay);
  assert.deepEqual(overlay.marks.filter(m => m.id.startsWith("series:")).map(m => m.group), ["member", "centroid", "outlier"]);
  assert.throws(() => plot.layout({ view: "series", series: [{ id: "a", values: [1, 2] }, { id: "a", values: [1, 2] }] }), /unique/);
  assert.throws(() => plot.layout({ view: "series", series: [{ id: "a", values: [1, 2], group: "x" }, { id: "b", values: [1, 2] }] }), /group/);
  assert.throws(() => plot.layout({ view: "series", series: [{ id: "a", values: [1, NaN] }] }), TypeError);
  assert.throws(() => plot.layout({ view: "series", series: [{ id: "a", values: [1, 2] }], align: "dtw" }), /align/);
  assert.throws(() => plot.layout({ view: "series", series: [{ id: "a", values: [1, 2] }], domain: [5, 6] }), /cover/);
  assert.throws(() => plot.layout({ view: "series", align: "sbd", series: [{ id: "a", values: [1, 2, 3] }, { id: "b", values: [1, 2] }] }), /equal lengths/);
});
