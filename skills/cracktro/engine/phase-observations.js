/// <reference path="./phase.d.ts" />
// Numerical summaries of published data. No simulator/model is run by this layer.
(() => {
  "use strict";
  const D = /** @type {typeof globalThis & { CracktroDynamics?: Record<string, unknown> }} */ (globalThis).CracktroDynamics ??= {};
  const MAX_SAMPLES = 65536, MAX_DIM = 32, MAX_RUNS = 1024;

  function check(ok, message) {
    if (!ok) throw new RangeError(`CracktroDynamics: ${message}`);
  }
  function finite(x, what = "result") {
    check(Number.isFinite(x), `${what} must be finite`);
    return x;
  }
  function integer(n, lo, hi, what) {
    check(Number.isInteger(n) && n >= lo && n <= hi, `${what} must be an integer in [${lo}, ${hi}]`);
    return n;
  }
  function list(xs, lo, hi, what) {
    check(Array.isArray(xs), `${what} must be an array`);
    return integer(xs.length, lo, hi, `${what} length`);
  }
  function text(s, what) {
    check(typeof s === "string" && s.length <= 512 && s.trim(), `${what} requires 1–512 characters`);
    return s;
  }
  function interval(pair, what) {
    list(pair, 2, 2, what);
    check(finite(pair[1], what) > finite(pair[0], what) && Number.isFinite(pair[1] - pair[0]),
      `${what} must increase over a finite range`);
    return [...pair];
  }
  function validate(samples, min = 1) {
    list(samples, min, MAX_SAMPLES, "samples");
    const dim = list(samples[0]?.y, 1, MAX_DIM, "observable");
    let last;
    for (const s of samples) {
      finite(s?.t, "sample time");
      check(last === undefined || (s.t > last && Number.isFinite(s.t - last)),
        "sample times must strictly increase; split replays and repeated positions");
      last = s.t;
      list(s.y, dim, dim, "observable");
      for (const v of s.y) finite(v, "observable");
    }
    return dim;
  }
  function uniform(samples) {
    const dt = samples[1].t - samples[0].t;
    for (let i = 2; i < samples.length; i++)
      check(Math.abs((samples[i].t - samples[i - 1].t) / dt - 1) <= 1e-7,
        "uniform sampling required; check for missed frames");
    return dt;
  }
  function scalar(trace, axis, min, regular = false) {
    const { samples } = trace;
    integer(axis, 0, validate(samples, min) - 1, "observable axis");
    if (regular) uniform(samples);
    return samples.map(s => s.y[axis]);
  }

  function reader(path) {
    const parts = text(path, "field path").split(".");
    check(parts.length <= 16 && parts.every(p => p && !["__proto__", "prototype", "constructor"].includes(p)),
      "invalid state field path");
    return snapshot => {
      let x = snapshot.state;
      for (const p of parts) {
        check(x && typeof x === "object" && Object.hasOwn(x, p), `missing field ${path}`);
        x = Object.getOwnPropertyDescriptor(x, p).value;
      }
      return finite(x, path);
    };
  }

  /** @template S
   * @param {readonly CracktroPhase.ObservationFrame<S>[]} snapshots
   * @param {CracktroPhase.ObservationOptions<S>} options
   */
  function fromSnapshots(snapshots, { id, fields, time = "step", project, seed, stochastic,
    provenance = "CracktroSim public snapshots", assumptions = [] }) {
    list(snapshots, 1, MAX_SAMPLES, "snapshots");
    list(fields, 1, MAX_DIM, "fields");
    list(assumptions, 0, 64, "assumptions");
    text(id, "trace id");
    text(provenance, "provenance");
    for (const s of assumptions) text(s, "assumption");
    const variables = Array.from(fields, ({ name, unit, domain }) => ({
      name: text(name, "name"), unit: text(unit, "unit"),
      ...(domain && { domain: interval(domain, "domain") }),
    }));
    check(new Set(variables.map(v => v.name)).size === variables.length, "field names must be unique");
    const reads = fields.map(f => typeof f.read === "function" ? f.read : reader(f.path ?? f.name));
    const clock = time === "step" || time === "time" ? s => s.position?.[time] : reader(time.path);
    if (project !== undefined && typeof project !== "function") {
      list(project, 1, MAX_DIM, "projection");
      for (const i of project) integer(i, 0, fields.length - 1, "projection index");
    }
    const { instanceId, runId } = snapshots[0];
    let dropped = 0, coalesced = 0;
    const samples = Array.from(snapshots, s => {
      check(s?.instanceId === instanceId && s?.runId === runId, "do not mix simulator instances or runs");
      check(s.state && !s.error && s.status !== "FAILED", "expected a successful snapshot");
      dropped += integer(s.dropped ?? 0, 0, 0xffffffff, "dropped");
      coalesced += integer(s.coalesced ?? 0, 0, 0xffffffff, "coalesced");
      const x = reads.map((read, i) => {
        const v = finite(read(s), fields[i].name), { domain } = variables[i];
        check(!domain || (v >= domain[0] && v <= domain[1]), `${fields[i].name} outside its domain`);
        return v;
      });
      const y = typeof project === "function" ? project([...x]) : project ? project.map(i => x[i]) : x;
      list(y, 1, MAX_DIM, "projection");
      return { t: clock(s), x, y: [...y] };
    });
    validate(samples);
    if (seed !== undefined) integer(seed, 0, 0xffffffff, "seed");
    if (stochastic !== undefined) check(typeof stochastic === "boolean", "stochastic must be boolean");
    const source = { clock: typeof time === "string" ? `position.${time}` : `state.${time.path}`,
      dropped, coalesced, ...(instanceId !== undefined && { instanceId: text(instanceId, "instanceId") }),
      ...(runId !== undefined && { runId: text(runId, "runId") }) };
    const axes = typeof project === "function" ? samples[0].y.map((_, i) => `y${i}`)
      : project ? project.map(i => variables[i].name) : variables.map(v => v.name);
    return { id, kind: "observed", evidence: "observed", variables, axes, samples, source, provenance,
      assumptions: [...assumptions, "Published observations only; hidden state and between-frame behavior are unknown.",
        ...(dropped || coalesced ? ["Some simulator snapshots were dropped or coalesced."] : [])],
      ...(seed !== undefined && { seed }), ...(stochastic !== undefined && { stochastic }) };
  }

  function monteCarlo(snapshots, { id, experiment, unit }) {
    list(snapshots, 1, MAX_SAMPLES, "snapshots");
    const seed = snapshots[0].state?.report?.seed;
    const uncertainty = [];
    let last = 0;
    const trace = fromSnapshots(snapshots, {
      id, time: { path: "samples" }, seed, stochastic: true,
      provenance: "CracktroSim.monteCarlo cumulative sample means",
      assumptions: ["Pointwise 95% normal intervals for the mean; successive batches share earlier trials."],
      fields: [{ name: experiment, unit, read({ state }) {
        const { samples, results, report } = state;
        check(report?.engine === "monteCarlo" && report.seed === seed, "expected one Monte Carlo run");
        integer(samples, last + 1, Number.MAX_SAFE_INTEGER, "completed trials");
        last = samples;
        list(results, 1, 8, "experiments");
        const r = results.find(r => r.name === experiment);
        check(r, "unknown Monte Carlo experiment");
        const interval = samples < 2 ? null : {
          stderr: finite(r.stderr), low: finite(r.ciLow), high: finite(r.ciHigh),
        };
        if (interval) check(interval.stderr >= 0 && interval.low <= r.mean && interval.high >= r.mean,
          "invalid Monte Carlo uncertainty");
        uncertainty.push({ t: samples, interval });
        return r.mean;
      } }],
    });
    return { ...trace, uncertainty };
  }

  function runs(traces, min = 1) {
    list(traces, min, MAX_RUNS, "traces");
    const ids = new Set(), sources = new Set();
    let n = 0, dim;
    for (const trace of traces) {
      const id = text(trace.id, "trace id");
      check(!ids.has(id), "distinct trace ids required");
      ids.add(id);
      const { instanceId, runId } = trace.source ?? {};
      const source = runId ? JSON.stringify([text(instanceId ?? "unknown", "instanceId"), text(runId, "runId")]) : trace.samples;
      check(!sources.has(source), "do not count the same run twice");
      sources.add(source);
      n += trace.samples.length;
      check(n <= MAX_SAMPLES, `at most ${MAX_SAMPLES} samples in total`);
      const d = validate(trace.samples);
      check(!dim || dim === d, "observable dimensions must match");
      dim = d;
    }
    return dim;
  }

  function summary(values, independent) {
    const n = values.length;
    let mean = 0, sum = 0;
    for (let i = 0; i < n; i++) {
      const delta = values[i] - mean;
      mean += delta / (i + 1);
      sum += delta * (values[i] - mean);
    }
    const variance = n > 1 ? finite(sum / (n - 1), "variance") : null;
    const stderr = independent && n > 1 ? Math.sqrt(variance / n) : null;
    const ci95 = stderr === null ? null : [finite(mean - 1.96 * stderr), finite(mean + 1.96 * stderr)];
    return { mean, variance, stderr, ci95 };
  }

  function aligned(traces, read, reduce) {
    const byTime = new Map();
    for (const trace of traces) {
      for (const { t, y } of trace.samples) {
        if (!byTime.has(t)) byTime.set(t, []);
        byTime.get(t).push(read(y));
      }
    }
    return Array.from(byTime, ([t, values]) => ({ t, n: values.length, ...reduce(values) })).sort((a, b) => a.t - b.t);
  }

  function ensemble(traces, { axis = 0, quantiles = [0.05, 0.5, 0.95], independent = false } = {}) {
    integer(axis, 0, runs(traces) - 1, "observable axis");
    list(quantiles, 1, 16, "quantiles");
    for (const p of quantiles) check(finite(p) >= 0 && p <= 1, "quantiles must be probabilities");
    check(typeof independent === "boolean", "independent must be boolean");
    const points = aligned(traces, y => y[axis], values => {
      const n = values.length;
      values.sort((a, b) => a - b);
      return { ...summary(values, independent), quantiles: quantiles.map(p => values[Math.max(0, Math.ceil(p * n) - 1)]) };
    });
    return { axis, quantiles: [...quantiles], points, runs: traces.length, independent,
      assumptions: ["Equal weight per run at matching times only. Missing observations are not imputed.",
        independent ? "Pointwise normal mean intervals assume independent runs and sufficient support."
          : "Empirical spread only; independence not assumed."] };
  }

  function planar(axes, dim) {
    list(axes, 2, 2, "grid axes");
    for (const a of axes) integer(a, 0, dim - 1, "grid axis");
    check(axes[0] !== axes[1], "distinct grid axes required");
  }

  function confidenceRegion(traces, { axes = [0, 1], independent = false } = {}) {
    planar(axes, runs(traces));
    check(typeof independent === "boolean", "independent must be boolean");
    const [i, j] = axes;
    const points = aligned(traces, y => y, values => {
      const n = values.length;
      const x = summary(values.map(y => y[i]), false), y = summary(values.map(y => y[j]), false);
      const center = [x.mean, y.mean];
      if (n === 1) return { center, covariance: null, ellipse: null };
      const a = x.variance, b = y.variance;
      const c = finite(values.reduce((s, v) => s + (v[i] - x.mean) * (v[j] - y.mean), 0) / (n - 1));
      const covariance = [[a, c], [c, b]];
      const mid = (a + b) / 2, half = Math.hypot((a - b) / 2, c);
      let ellipse = null;
      if (independent && n >= 3 && mid > half) {
        // Hotelling T² region for p=2. The F(2,n-2) quantile has a closed form.
        const q = (n - 1) / n * Math.expm1(-2 * Math.log(.05) / (n - 2));
        ellipse = { radii: [finite(Math.sqrt(q * (mid + half))), finite(Math.sqrt(q * (mid - half)))],
          angle: Math.atan2(2 * c, a - b) / 2 };
      }
      return { center, covariance, ellipse };
    });
    return { axes: [...axes], points, independent,
      assumptions: ["Pointwise 95% confidence ellipse for the mean under independent bivariate normal sampling; not a prediction region."] };
  }

  function grid({ domain, bins = [16, 16], axes = [0, 1] }, dim) {
    list(domain, 2, 2, "grid domain");
    list(bins, 2, 2, "grid bins");
    planar(axes, dim);
    for (const n of bins) integer(n, 1, 128, "bins");
    const bounds = domain.map(d => interval(d, "grid domain"));
    const [width, height] = bins;
    function index(y) {
      let i = 0;
      for (let a = 0; a < 2; a++) {
        const [lo, hi] = bounds[a], v = y[axes[a]];
        if (v < lo || v > hi) return -1;
        const bin = Math.min(bins[a] - 1, Math.floor((v - lo) / (hi - lo) * bins[a]));
        i += a ? bin * width : bin;
      }
      return i;
    }
    const center = i => bounds.map(([lo, hi], a) =>
      lo + (hi - lo) * (((a ? Math.floor(i / width) : i % width) + 0.5) / bins[a]));
    return { index, center, info: { width, height, domain: bounds, axes: [...axes] } };
  }

  function occupancy(traces, options) {
    const { index, info } = grid(options, runs(traces));
    const counts = Array(info.width * info.height).fill(0);
    let total = 0, outside = 0;
    for (const trace of traces) {
      for (const { y } of trace.samples) {
        const i = index(y);
        if (i < 0) outside++;
        else counts[i]++;
        total++;
      }
    }
    const values = counts.map(c => c / total);
    const area = info.domain.reduce((product, [lo, hi]) => product * (hi - lo), 1) / counts.length;
    check(finite(area) > 0, "cell area underflow");
    const density = values.map(p => finite(p / area));
    return { ...info, total, outside, counts, values, density, range: [0, Math.max(...values) || 1],
      assumptions: ["Fraction of all samples, including out-of-domain samples in the denominator; not residence time."] };
  }

  function pairs(samples, lag, visit) {
    let lastEvent = 0, skipped = 0;
    for (let i = 1; i < samples.length; i++) {
      if (samples[i].event) lastEvent = i;
      if (i < lag) continue;
      if (i - lag < lastEvent) { skipped++; continue; }
      visit(samples[i - lag], samples[i]);
    }
    return skipped;
  }

  function transitionCounts(traces, index, { lag = 1, independent = false }) {
    integer(lag, 1, MAX_SAMPLES - 1, "lag");
    check(typeof independent === "boolean", "independent must be boolean");
    const rows = new Map();
    let skipped = 0;
    for (const { samples } of traces) {
      const visits = new Map();
      skipped += pairs(samples, lag, (a, b) => {
        const from = index(a.y), to = index(b.y);
        if (!visits.has(from)) visits.set(from, { n: 0, targets: new Map() });
        const v = visits.get(from);
        v.n++;
        v.targets.set(to, (v.targets.get(to) ?? 0) + 1);
      });
      for (const [from, visit] of visits) {
        if (!rows.has(from)) rows.set(from, { count: 0, runs: 0, targets: new Map() });
        const row = rows.get(from);
        row.count += visit.n;
        row.runs++;
        for (const [to, n] of visit.targets) {
          if (!row.targets.has(to)) row.targets.set(to, { count: 0, sum: 0, squares: 0 });
          const edge = row.targets.get(to);
          edge.count += n;
          edge.sum += n / visit.n;
          edge.squares += (n / visit.n) ** 2;
        }
      }
    }
    const transitions = Array.from(rows, ([from, { count, runs, targets }]) => ({
      from, count, runs, edges: Array.from(targets, ([to, edge]) => {
        // Non-occurrences contribute zeros for each run that visited this origin.
        const mean = edge.sum / runs;
        const stderr = independent && runs > 1
          ? Math.sqrt(Math.max(0, edge.squares - edge.sum * mean) / (runs - 1) / runs) : null;
        return { to, count: edge.count, frequency: edge.count / count, mean, stderr };
      }),
    }));
    return { transitions, skipped, lag, independent,
      assumptions: ["Observed transitions only, not a Markov law. Frequency pools pairs; mean and SE weight visiting runs equally."] };
  }

  function transitions(traces, options) {
    const { index, info } = grid(options, runs(traces));
    return { ...info, ...transitionCounts(traces, index, options) };
  }

  function regimes(traces, { axis = 0, cuts, ...options }) {
    integer(axis, 0, runs(traces) - 1, "observable axis");
    list(cuts, 1, 31, "regime cuts");
    for (let i = 0; i < cuts.length; i++)
      check(finite(cuts[i]) > (i ? cuts[i - 1] : -Infinity), "regime cuts must strictly increase");
    function index(y) {
      let k = 0;
      while (k < cuts.length && y[axis] >= cuts[k]) k++;
      return k;
    }
    return { axis, cuts: [...cuts], ...transitionCounts(traces, index, options) };
  }

  function drift(traces, options) {
    const { index, center, info } = grid(options, runs(traces, 2));
    const { lag = 1, minRuns = 2, independent = false } = options;
    integer(minRuns, 2, MAX_RUNS, "minRuns");
    integer(lag, 1, MAX_SAMPLES - 1, "lag");
    check(typeof independent === "boolean", "independent must be boolean");
    const groups = Array.from({ length: info.width * info.height }, () => []);
    let outside = 0, skipped = 0;
    for (const { samples } of traces) {
      const run = new Map();
      skipped += pairs(samples, lag, (a, b) => {
        const j = index(a.y);
        if (j < 0) { outside++; return; }
        if (!run.has(j)) run.set(j, { n: 0, v: [0, 0] });
        const r = run.get(j);
        r.n++;
        info.axes.forEach((axis, k) => {
          const rate = finite((b.y[axis] - a.y[axis]) / finite(b.t - a.t), "rate");
          r.v[k] = finite(r.v[k] + (rate - r.v[k]) / r.n);
        });
      });
      for (const [j, runMean] of run) groups[j].push(runMean);
    }
    const cells = groups.map((group, i) => {
      const count = group.reduce((n, r) => n + r.n, 0);
      const components = group.length < minRuns ? null : [0, 1].map(k => summary(group.map(r => r.v[k]), independent));
      return { center: center(i), count, runs: group.length, components };
    });
    const vectors = cells.filter(c => c.components).map(c => ({ at: c.center, delta: c.components.map(v => v.mean) }));
    return { ...info, cells, vectors, outside, skipped, lag, minRuns, independent,
      assumptions: ["Empirical finite-lag rates, not a governing field. Equal weight per visiting run; unsupported cells masked.",
        "Within-run transitions may be correlated. Vary bin size and lag to check sensitivity."] };
  }

  function passage(traces, { axis = 0, start = undefined, dwell = 1, independent = false }, reached) {
    integer(axis, 0, runs(traces) - 1, "observable axis");
    integer(dwell, 1, MAX_SAMPLES, "dwell");
    if (start !== undefined) finite(start, "start");
    check(typeof independent === "boolean", "independent must be boolean");
    const records = traces.map(({ samples, id }) => {
      const origin = start ?? samples[0].t;
      const first = samples.findIndex(s => s.t === origin);
      check(first >= 0, "start must be a sampled time in every run");
      let streak = 0;
      for (let i = first; i < samples.length; i++) {
        const s = samples[i];
        if (s.event) streak = 0;
        streak = reached(s.y[axis]) ? streak + 1 : 0;
        if (streak === dwell) return { id, t: s.t, duration: finite(s.t - origin), censored: false };
      }
      return { id, t: null, duration: finite(samples.at(-1).t - origin), censored: true };
    });
    // Kaplan–Meier: observations censored at an event time are still at risk at that time.
    const sorted = [...records].sort((a, b) => a.duration - b.duration);
    const curve = [];
    let survival = 1, greenwood = 0, median = null;
    for (let i = 0; i < sorted.length;) {
      const { duration } = sorted[i], atRisk = sorted.length - i;
      let events = 0, censored = 0;
      while (i < sorted.length && sorted[i].duration === duration) {
        if (sorted[i++].censored) censored++;
        else events++;
      }
      survival *= (atRisk - events) / atRisk;
      if (survival <= .5 && median === null) median = duration;
      if (events < atRisk) greenwood += events / atRisk / (atRisk - events);
      const stderr = independent && survival < 1 && survival > 0 ? survival * Math.sqrt(greenwood) : null;
      curve.push({ duration, atRisk, events, censored, survival, stderr });
    }
    return { records, curve, median, axis, dwell, independent,
      assumptions: ["First sampled confirmation, not interpolated. Unreached runs are right-censored.",
        "Kaplan–Meier estimates assume noninformative censoring; Greenwood errors require independent runs."] };
  }

  function firstPassage(traces, { threshold, direction = 1, ...options }) {
    finite(threshold, "threshold");
    check(direction === 1 || direction === -1, "direction must be 1 or -1");
    return { threshold, direction, ...passage(traces, options, x => direction * x >= direction * threshold) };
  }

  function recovery(traces, { target, tolerance, start, ...options }) {
    finite(target, "target");
    finite(start, "recovery start");
    check(finite(tolerance) >= 0, "tolerance must be nonnegative");
    return { target, tolerance, start, ...passage(traces, { ...options, start }, x => Math.abs(x - target) <= tolerance) };
  }

  function delay(trace, { axis = 0, lag = 1, dimension = 2 } = {}) {
    integer(lag, 1, MAX_SAMPLES - 1, "lag");
    integer(dimension, 2, MAX_DIM, "dimension");
    const offset = (dimension - 1) * lag;
    const series = scalar(trace, axis, offset + 1, true);
    const axes = Array.from({ length: dimension }, (_, j) => `${trace.axes?.[axis] ?? `y${axis}`}[n-${j * lag}]`);
    const samples = trace.samples.slice(offset).map((s, i) => ({
      ...s, y: axes.map((_, j) => series[i + offset - j * lag]),
    }));
    return { ...trace, id: `${trace.id}:delay`, axes, samples,
      assumptions: [...trace.assumptions, `Delay coordinates: lag ${lag} samples. A reconstruction, not verified state.`] };
  }

  function section(trace, { axis = 0, level = 0, direction = 1 } = {}) {
    const { samples } = trace;
    const values = scalar(trace, axis, 2);
    finite(level, "section level");
    integer(direction, -1, 1, "direction");
    check(trace.kind !== "discrete", "a discrete map has no between-sample crossings; use returnMap");
    const crossings = [], periods = [];
    let segment = 0;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i];
      if (b.event) { segment++; continue; }
      const u = values[i - 1], v = values[i];
      const sign = u < level && v >= level ? 1 : u > level && v <= level ? -1 : 0;
      if (!sign || (direction && sign !== direction)) continue;
      const f = finite((level - u) / finite(v - u));
      const t = finite(a.t + f * (b.t - a.t));
      const y = a.y.map((x, k) => k === axis ? level : finite((1 - f) * x + f * b.y[k]));
      if (crossings.at(-1)?.segment === segment) periods.push(finite(t - crossings.at(-1).t));
      crossings.push({ t, y, direction: sign, before: i - 1, segment });
    }
    return { axis, level, direction, crossings, periods,
      assumptions: ["Linear interpolation; intervention endpoints skipped. Coarse steps may miss crossings or hide jumps."] };
  }

  function returnMap(trace, { axis = 0, lag = 1, peaks = false, section: plane = undefined } = {}) {
    integer(lag, 1, MAX_SAMPLES - 1, "lag");
    const values = scalar(trace, axis, 2);
    check(!(peaks && plane), "choose peaks or a section, not both");
    /** @type {{t: number; y: number[]; segment: number}[]} */
    const events = plane ? section(trace, plane).crossings : [];
    if (!plane) {
      let segment = 0;
      trace.samples.forEach((s, i) => {
        if (s.event) segment++;
        if (!peaks || (!s.event && !trace.samples[i + 1]?.event && values[i] > values[i - 1] && values[i] > values[i + 1]))
          events.push({ t: s.t, y: s.y, segment });
      });
    }
    const points = [], times = [];
    for (let i = lag; i < events.length; i++) {
      const a = events[i - lag], b = events[i];
      if (a.segment !== b.segment) continue;
      points.push([a.y[axis], b.y[axis]]);
      times.push([a.t, b.t]);
    }
    return { axis, lag, points, times, events: events.length,
      assumptions: [plane ? "Section returns use linearly interpolated crossings."
        : peaks ? "Peaks are strict maxima at sampled times." : "Lag counts samples, not elapsed time."] };
  }

  function period(trace, { axis = 0, minCycles = 3, maxLag = undefined, tolerance = .15 } = {}) {
    const y = scalar(trace, axis, 6, true), n = y.length;
    const dt = trace.samples[1].t - trace.samples[0].t;
    integer(minCycles, 2, Math.floor(n / 2), "minCycles");
    const limit = Math.min(Math.floor(n / minCycles), 1024, Math.floor(16777216 / n));
    maxLag = integer(maxLag ?? limit, 2, limit, "maxLag");
    check(finite(tolerance) >= 0 && tolerance < 1, "period tolerance must be in [0,1)");
    const { variance } = summary(y, false);
    const score = lag => {
      let sum = 0;
      for (let i = lag; i < n; i++) sum += (y[i] - y[i - lag]) ** 2;
      return finite(Math.sqrt(sum / (n - lag) / variance));
    };
    let match = null;
    if (variance > 0) {
      let prev = score(1), error = score(2);
      for (let lag = 2; lag <= maxLag; lag++) {
        const next = score(lag + 1);
        if (error < prev && error <= next && error <= tolerance) {
          match = { lag, period: finite(lag * dt), error, pairs: n - lag, cycles: Math.floor(n / lag) };
          break;
        }
        prev = error;
        error = next;
      }
    }
    return { axis, dt, maxLag, tolerance, minCycles, match,
      assumptions: ["First sufficiently small local minimum of lagged RMS error / sample SD. A candidate, not proof of periodicity."] };
  }

  function centered(trace, axis, min) {
    const values = scalar(trace, axis, min);
    const dt = uniform(trace.samples);
    const { mean } = summary(values, false);
    return { y: values.map(v => v - mean), dt, mean };
  }

  function autocorrelation(trace, { axis = 0, maxLag = Math.min(64, trace.samples.length - 1) } = {}) {
    const { y, dt, mean } = centered(trace, axis, 2);
    integer(maxLag, 1, Math.min(1024, y.length - 1), "maxLag");
    check(maxLag * y.length <= 16777216, "reduce lag count or series length");
    const norm = finite(y.reduce((s, v) => s + v * v, 0));
    check(norm > 0, "autocorrelation requires nonzero variance");
    const points = Array.from({ length: maxLag + 1 }, (_, lag) => {
      let sum = 0;
      for (let i = lag; i < y.length; i++) sum += y[i] * y[i - lag];
      return { lag, time: finite(lag * dt), n: y.length - lag, correlation: finite(sum / norm) };
    });
    return { axis, dt, mean, points, assumptions: ["Centered autocovariance normalized at lag zero (biased estimate)."] };
  }

  function spectrum(trace, { axis = 0, window = "hann" } = {}) {
    check(trace.samples.length <= 4096, "spectrum supports at most 4096 samples");
    check(window === "hann" || window === "rectangular", "expected hann or rectangular window");
    const { y, dt, mean } = centered(trace, axis, 4);
    const n = y.length, step = 2 * Math.PI / n;
    let energy = 0;
    for (let i = 0; i < n; i++) {
      const w = window === "hann" ? 0.5 - 0.5 * Math.cos(step * i) : 1;
      energy += w * w;
      y[i] *= w;
    }
    // One-sided power per DFT bin: DC and (when present) Nyquist have no mirror.
    const points = Array.from({ length: Math.floor(n / 2) + 1 }, (_, k) => {
      let re = 0, im = 0;
      for (let i = 0; i < n; i++) {
        re += y[i] * Math.cos(step * i * k);
        im -= y[i] * Math.sin(step * i * k);
      }
      const weight = k === 0 || 2 * k === n ? 1 : 2;
      return { frequency: finite(k / n / dt), power: finite(weight * (re * re + im * im) / (n * energy)) };
    });
    return { axis, dt, mean, window, points,
      assumptions: ["Mean removed before windowing. Finite records and aliasing limit spectral resolution."] };
  }

  function distance(a, b) {
    let d = 0;
    for (let i = 0; i < a.length; i++) d = Math.hypot(d, a[i] - b[i]);
    return finite(d, "distance");
  }

  function recurrence(trace, { radius, theiler = 0 }) {
    const { samples } = trace, n = samples.length;
    check(n <= 1024, "recurrence supports at most 1024 samples");
    validate(samples, 2);
    check(finite(radius, "radius") > 0, "radius must be positive");
    integer(theiler, 0, n - 2, "theiler");
    const values = Array(n * n).fill(0);
    let pairs = 0, hits = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + theiler + 1; j < n; j++) {
        pairs++;
        if (distance(samples[i].y, samples[j].y) <= radius) {
          values[i * n + j] = values[j * n + i] = 1;
          hits++;
        }
      }
    }
    return { width: n, height: n, values, range: [0, 1], radius, theiler, hits, pairs, rate: hits / pairs,
      assumptions: ["Euclidean distances in observable units. Diagonal and temporal exclusion band omitted."] };
  }

  function fit(xs, ys) {
    const { mean: x } = summary(xs, false), { mean: y } = summary(ys, false);
    let xx = 0, xy = 0, yy = 0;
    for (let i = 0; i < xs.length; i++) {
      xx += (xs[i] - x) ** 2;
      xy += (xs[i] - x) * (ys[i] - y);
      yy += (ys[i] - y) ** 2;
    }
    const slope = finite(xy / xx, "fit slope");
    return { slope, intercept: finite(y - slope * x), r2: yy > 0 ? Math.min(1, finite(slope * xy / yy)) : null };
  }

  function divergence(trace, other, { space = "observable", threshold = undefined } = {}) {
    const a = trace.samples, b = other.samples;
    check(space === "state" || space === "observable", "expected state or observable space");
    if (threshold !== undefined) check(finite(threshold) > 0, "threshold must be positive");
    const projected = space === "observable";
    const d = validate(a, 2), e = validate(b, 2);
    check((!projected || d === e) && a.length === b.length, "two aligned traces required");
    const dim = projected ? d : list(a[0].x, 1, MAX_DIM, "state");
    function coordinates(s) {
      if (projected) return s.y;
      list(s.x, dim, dim, "state");
      for (const x of s.x) finite(x, "state");
      return s.x;
    }
    const d0 = distance(coordinates(a[0]), coordinates(b[0]));
    const points = a.map((s, i) => {
      check(s.t === b[i].t, "sample times must match");
      const separation = distance(coordinates(s), coordinates(b[i]));
      const logGrowth = d0 > 0 && separation > 0 ? Math.log(separation) - Math.log(d0) : null;
      const rate = i > 0 && logGrowth !== null ? finite(logGrowth / finite(s.t - a[0].t)) : null;
      return { t: s.t, distance: separation, logGrowth, rate };
    });
    const firstPassage = threshold === undefined ? null : points.find(p => p.distance >= threshold)?.t ?? null;
    return { points, space, initial: d0, rate: points.at(-1).rate, firstPassage,
      assumptions: ["Finite-time separation, not proof of chaos. Noise, coordinate units and projection affect growth."] };
  }

  function ensembleDivergence(reference, traces, { space = "observable", threshold, quantiles, independent = false }) {
    check(finite(threshold, "threshold") > 0, "threshold must be positive");
    runs(traces);
    const distances = traces.map(trace => {
      const { points } = divergence(reference, trace, { space });
      return { id: trace.id, samples: points.map(({ t, distance }) => ({ t, y: [distance] })) };
    });
    const spread = ensemble(distances, { quantiles, independent });
    const horizons = firstPassage(distances, { threshold, independent });
    return { space, spread, horizons, horizon: horizons.median,
      assumptions: ["Median time to lose a specified distance tolerance from a fixed reference, not a universal forecast limit."] };
  }

  function lyapunov(trace, { horizon = 6, theiler = 10, start = 0, minPairs = 8 } = {}) {
    const { samples } = trace, n = samples.length;
    const dim = validate(samples, 3), dt = uniform(samples);
    check(n * n * dim <= 16777216, "reduce samples or dimension for nearest-neighbor analysis");
    integer(horizon, 1, Math.min(128, n - 2), "horizon");
    integer(theiler, 0, n - horizon - 2, "theiler");
    integer(start, 0, horizon - 1, "fit start");
    integer(minPairs, 2, n - horizon, "minPairs");
    const log = Array(horizon + 1).fill(0), counts = Array(horizon + 1).fill(0);
    // Rosenstein-style nearest temporally separated neighbor with a full future for both anchors.
    for (let i = 0; i < n - horizon; i++) {
      let best = Infinity, neighbor = -1;
      for (let j = 0; j < n - horizon; j++) {
        if (Math.abs(i - j) <= theiler) continue;
        const d = distance(samples[i].y, samples[j].y);
        if (d < best) { neighbor = j; best = d; }
      }
      if (neighbor < 0 || best === 0) continue;
      for (let k = 0; k <= horizon; k++) {
        const d = distance(samples[i + k].y, samples[neighbor + k].y);
        if (d > 0) { log[k] += Math.log(d); counts[k]++; }
      }
    }
    const points = log.map((total, k) => ({
      time: finite(k * dt), n: counts[k], meanLogDistance: counts[k] ? total / counts[k] : null,
    }));
    const region = points.slice(start);
    check(region.every(p => p.n >= minPairs && p.n === counts[0]), "insufficient noncoincident neighbor pairs for fit");
    const line = fit(region.map(p => p.time), region.map(p => p.meanLogDistance));
    return { ...line, points, dt, start, horizon, theiler,
      assumptions: ["Exploratory nearest-neighbor log separation slope, not proof of chaos or an asymptotic exponent.",
        "Assumes regular sampling, comparable units and a resolved deterministic state. Check window, noise and saturation."] };
  }

  D.observations = { fromSnapshots, monteCarlo, ensemble, confidenceRegion, occupancy, transitions,
    regimes, drift, firstPassage, recovery, delay, section, returnMap, period, autocorrelation, spectrum, recurrence,
    divergence, ensembleDivergence, lyapunov };
})();
