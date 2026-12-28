// Geometry stays in model coordinates. No classification from pixels or from an observed drift.
import sim from "./sim.js";
import "./phase.js";

(() => {
  "use strict";
  const D = /** @type {CracktroPhase.API & { numeric: Record<string, Function> }} */ (CracktroDynamics);
  const { check, count, positive, model, parameters, vector, state, reached } = D.numeric;
  const norm = x => Math.hypot(...x);
  const difference = (a, b) => a.map((v, i) => v - b[i]);
  const distance = (a, b) => norm(difference(a, b));
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const finite = v => { check(Number.isFinite(v), "non-finite numerical result"); return v; };
  function axis([a, b], n) {
    count(n, 4096, "grid points", 2);
    positive(b - a, "grid span");
    return Array.from({ length: n }, (_, i) => i === n - 1 ? b : a + (b - a) * i / (n - 1));
  }
  function grid(bounds, size = 16) {
    check(bounds.length === 2, "expected planar bounds");
    count(size, 256, "grid size", 2);
    const xs = axis(bounds[0], size);
    return axis(bounds[1], size).flatMap(y => xs.map(x => [x, y]));
  }
  function refine(f, bounds, tolerance = .01, depth = 8) {
    positive(tolerance, "sampling tolerance");
    count(depth, 12, "depth", 0);
    const [a, b] = axis(bounds, 2), out = [[a, finite(f(a))]];
    function split(x, y, n) {
      const [first, value] = out.at(-1), mid = first + (x - first) / 2;
      const actual = finite(f(mid));
      if (n && Math.abs(actual - (value + y) / 2) > tolerance) {
        split(mid, actual, n - 1);
        split(x, y, n - 1);
      } else out.push([x, y]);
    }
    split(b, finite(f(b)), depth);
    return out;
  }
  function derivative(f, x, h = 1e-5) {
    positive(h, "difference step");
    return finite((finite(f(x + h)) - finite(f(x - h))) / (2 * h));
  }
  function jacobian(f, x, h = 1e-5, variables = []) {
    count(x.length, 32, "dimension");
    positive(h, "difference step");
    const rows = x.map(() => []);
    for (let j = 0; j < x.length; j++) {
      const at = d => vector(f(x.map((v, k) => k === j ? v + d : v)), x.length, "function");
      const [lo, hi] = variables[j]?.domain ?? [-Infinity, Infinity];
      if (x[j] - h >= lo && x[j] + h <= hi) {
        const a = at(-h), b = at(h);
        rows.forEach((row, i) => row.push(finite((b[i] - a[i]) / (2 * h))));
      } else {
        // Keep second-order accuracy at a boundary, especially near a neutral multiplier.
        const step = x[j] - h < lo ? h : -h;
        check(x[j] + step >= lo && x[j] + step <= hi, "difference step exceeds domain");
        const a = at(0), b = at(step / 2), c = at(step);
        rows.forEach((row, i) => row.push(finite((4 * (b[i] - a[i]) - (c[i] - a[i])) / step)));
      }
    }
    return rows;
  }
  function root(f, bounds, tolerance = 1e-9) {
    positive(tolerance, "root tolerance");
    let [a, b] = axis(bounds, 2);
    const fa = finite(f(a)), fb = finite(f(b));
    if (Math.abs(fa) <= tolerance) return a;
    if (Math.abs(fb) <= tolerance) return b;
    check(Math.sign(fa) !== Math.sign(fb), "root not bracketed");
    for (let i = 0; i < 80; i++) {
      const x = a + (b - a) / 2, y = finite(f(x));
      if (Math.abs(y) <= tolerance) return x;
      if (Math.sign(y) === Math.sign(fa)) a = x;
      else b = x;
    }
    throw new RangeError("Root residual did not converge");
  }
  function eigen(matrix) {
    const n = count(matrix.length, 2, "matrix order");
    for (const row of matrix) vector(row, n, "Jacobian row");
    if (n === 1) return [{ re: matrix[0][0], im: 0 }];
    const [[a, b], [c, d]] = matrix;
    const center = finite((a + d) / 2), r = finite(((a - d) / 2) ** 2 + b * c);
    return [-1, 1].map(s => ({ re: finite(center + s * Math.sqrt(Math.max(0, r))), im: s * Math.sqrt(Math.max(0, -r)) }));
  }
  function autonomous(m) {
    check(m.autonomous !== false && !m.stochastic, "requires an autonomous deterministic model");
  }
  function fieldAt(m, p, x) {
    return vector(m.kind === "continuous" ? m.rate(0, x, p) : difference(m.next(0, x, p), x), x.length, "field");
  }
  function stability(source, x, options = {}) {
    const m = model(source), p = parameters(m, options.parameters), tol = positive(options.tolerance ?? 1e-6, "tolerance");
    autonomous(m);
    state(m, x, Infinity);
    const residual = norm(fieldAt(m, p, x));
    if (residual > tol || x.length > 2) return { x, residual, type: "unresolved" };
    const matrix = jacobian(at => m.kind === "discrete" ? m.next(0, at, p) : m.rate(0, at, p), x, options.h, m.variables);
    const values = eigen(matrix);
    const rates = values.map(({ re, im }) => m.kind === "continuous" ? re : Math.hypot(re, im) - 1);
    const spiral = Math.abs(values[0].im) > tol;
    const type = rates.some(r => Math.abs(r) <= tol) ? "unresolved" :
      rates.every(r => r < 0) ? spiral ? "stable spiral" : "stable" :
      rates.every(r => r > 0) ? spiral ? "unstable spiral" : "unstable" : "saddle";
    return { x, residual, type, matrix, values };
  }
  function equilibria(source, options = {}) {
    const m = model(source), p = parameters(m, options.parameters);
    autonomous(m);
    const candidates = [...(m.equilibria?.(p) ?? [])];
    const { bounds, tolerance = 1e-6 } = options;
    if (m.variables.length === 1 && bounds) {
      const xs = axis(bounds[0], options.resolution ?? 129), f = x => fieldAt(m, p, state(m, [x], Infinity))[0];
      xs.forEach((x, i) => {
        if (f(x) === 0) candidates.push([x]);
        else if (i && f(xs[i - 1]) * f(x) < 0) candidates.push([root(f, [xs[i - 1], x], tolerance / 10)]);
      });
    }
    const found = [];
    for (const x of candidates) {
      if (bounds && x.some((v, i) => v < bounds[i][0] || v > bounds[i][1])) continue;
      if (!found.some(q => distance(q.x, x) < tolerance * 4)) found.push(stability(m, x, options));
    }
    return found;
  }

  // Triangulate about the bilinear centre to disambiguate saddle cells.
  function contours(points, values, size, level = 0) {
    count(size, 256, "grid size", 2);
    check(points.length === size * size && values.length === points.length, "inconsistent contour grid");
    const segments = [];
    for (let i = 0; i < points.length - size; i++) {
      if ((i + 1) % size === 0) continue;
      const corners = [i, i + 1, i + size + 1, i + size];
      const mid = mix(points[i], points[i + size + 1], .5);
      const mean = corners.reduce((sum, j) => sum + finite(values[j]) / 4, 0);
      corners.forEach((j, k) => {
        const l = corners[(k + 1) % 4], hits = [];
        const triangle = [[points[j], values[j]], [points[l], values[l]], [mid, mean]];
        triangle.forEach(([a, u], t) => {
          const [b, v] = triangle[(t + 1) % 3];
          if ((u < level) !== (v < level)) hits.push(mix(a, b, (level - u) / (v - u)));
        });
        if (hits.length === 2 && distance(...hits) > 0) segments.push(hits);
      });
    }
    return segments;
  }
  function portrait(source, options) {
    const m = model(source), p = parameters(m, options.parameters);
    autonomous(m);
    check(m.variables.length === 2, "a planar field requires two state dimensions; project higher-dimensional trajectories instead");
    const { bounds, size = 16, normalize = true, streamlines = [], steps = 100 } = options;
    const points = grid(bounds, size);
    const vectors = points.map(at => fieldAt(m, p, state(m, at, Infinity)));
    const glyphs = points.map((at, i) => {
      const raw = vectors[i], speed = norm(raw);
      return { at, speed, delta: normalize && speed ? raw.map(v => v / speed) : raw };
    });
    const nullclines = [0, 1].map(i => contours(points, vectors.map(v => v[i]), size));
    count(streamlines.length, 256, "streamlines", 0);
    check(!streamlines.length || m.kind === "continuous", "maps do not define streamlines");
    batch(streamlines.length, options);
    const paths = streamlines.map((initial, i) => D.run(m, { ...options, steps, initial, id: `stream-${i}` }));
    const flow = m.kind === "continuous" ? { size, bounds, vectors } : undefined;
    return { glyphs, nullclines, paths, equilibria: equilibria(m, options), flow };
  }
  function separatrix(source, point, options = {}) {
    const m = model(source), q = stability(m, point, options);
    check(m.kind === "continuous" && q.type === "saddle", "requires a planar continuous saddle");
    const [[a, b], [c, d]] = q.matrix;
    const lambda = q.values[0].re, v = Math.hypot(b, lambda - a) > Math.hypot(lambda - d, c) ? [b, lambda - a] : [lambda - d, c];
    const r = positive(options.offset ?? 1e-4, "separatrix offset") / norm(v);
    const backward = { ...m, rate: (t, x, p) => m.rate(-t, x, p).map(z => -z) };
    return [-1, 1].map(s => D.run(backward, { ...options, initial: point.map((x, i) => x + s * r * v[i]), id: `stable-${s}` }));
  }
  function crossings(trace, index, level, direction = 0) {
    const out = [];
    count(index, trace.samples[0].y.length - 1, "observable", 0);
    finite(level);
    for (let i = 1; i < trace.samples.length; i++) {
      const a = trace.samples[i - 1], b = trace.samples[i], u = a.y[index], v = b.y[index];
      if (!(u < level && v >= level || u > level && v <= level) || direction && Math.sign(v - u) !== direction) continue;
      const w = trace.kind === "discrete" || b.event?.state ? 1 : (level - u) / (v - u);
      out.push({ i, t: a.t + w * (b.t - a.t), y: mix(a.y, b.y, w), direction: Math.sign(v - u) });
    }
    return out;
  }
  function resample(trace, n) {
    count(n, 100000, "samples", 2);
    const rows = trace.samples, first = rows[0].t, end = rows.at(-1).t;
    let i = 1;
    return axis([first, end], n).map(t => {
      while (i < rows.length - 1 && rows[i].t < t) i++;
      const a = rows[i - 1], b = rows[i];
      if (reached(rows, i, t)) return { t, y: b.y.slice() };
      if (b.event?.state || trace.kind === "discrete") return { t, y: a.y.slice() };
      return { t, y: mix(a.y, b.y, (t - a.t) / (b.t - a.t)) };
    });
  }
  function simplify(trace, tolerance) {
    positive(tolerance, "distance tolerance");
    const rows = trace.samples, out = [rows[0]];
    for (let i = 1; i < rows.length - 1; i++) {
      if (rows[i].event || rows[i + 1].event || distance(rows[i].y, out.at(-1).y) >= tolerance) out.push(rows[i]);
    }
    if (rows.length > 1) out.push(rows.at(-1));
    return out;
  }

  function convergence(trace, targets, { tolerance = .01, dwell = 8 } = {}) {
    positive(tolerance, "convergence tolerance");
    count(dwell, 100000, "dwell", 2);
    count(targets.length, 64, "targets", 0);
    const rows = trace.samples, matches = [];
    targets.forEach((x, index) => {
      vector(x, rows[0].x.length, "target");
      let i = rows.length;
      while (i && distance(rows[i - 1].x, x) <= tolerance) i--;
      if (rows.length - i >= dwell) matches.push({ index, time: rows[i].t - rows[0].t });
    });
    return matches.length === 1 ? matches[0] : { index: -1, time: null };
  }
  function batch(n, options) {
    count(options.steps ?? 200, 100000, "steps");
    check(n * (options.steps ?? 200) <= 1000000, "reduce steps or grid size (one million steps per batch)");
    if (options.method === "adaptive") check(n * (options.budget ?? 200000) <= 2000000, "reduce the adaptive budget per run");
  }
  function basins(source, options, report) {
    const m = model(source), { size = 16, bounds, targets } = options;
    autonomous(m);
    check(m.variables.length === 2, "basins require two state dimensions");
    const points = grid(bounds, size);
    batch(points.length, options);
    const cells = points.map((initial, i) => {
      const run = D.run(m, { ...options, initial });
      const cell = { initial, ...convergence(run, targets, options) };
      if ((i + 1) % size === 0) report?.((i + 1) / points.length);
      return cell;
    });
    const boundaries = [];
    cells.forEach(({ index, initial }, i) => {
      for (const j of [i % size ? i - 1 : -1, i - size]) {
        if (j >= 0 && index >= 0 && cells[j].index >= 0 && index !== cells[j].index) boundaries.push(mix(initial, cells[j].initial, .5));
      }
    });
    return { cells, boundaries, size };
  }
  function sweep(source, options, report) {
    const { parameter, values, second, carry = false, reverse = false, keep = 1, steps = 200, response = 0 } = options;
    const m = model(source), rows = [];
    count(values.length, 4096, "parameter samples");
    count(keep, steps + 1, "retained samples");
    if (second) {
      check(second.parameter !== parameter, "choose two distinct parameters");
      count(second.values.length, 4096, "second axis");
    }
    const columns = reverse ? [...values, ...values.slice().reverse()] : values;
    const total = columns.length * (second?.values.length ?? 1);
    count(total, 65536, "sweep size");
    batch(total, options);
    for (const other of second?.values ?? [undefined]) {
      let initial = options.initial ?? m.initial;
      columns.forEach((value, i) => {
        const p = { ...options.parameters, [parameter]: value };
        if (second) p[second.parameter] = other;
        const trace = D.run(m, { ...options, parameters: p, initial, steps });
        const last = trace.samples.at(-1);
        count(response, last.y.length - 1, "response", 0);
        const fixed = m.stochastic || m.autonomous === false ? [] : equilibria(m, { parameters: p, h: options.h });
        rows.push({ value, other, direction: i < values.length ? 1 : -1, equilibrium: fixed,
          response: trace.samples.slice(-keep).map(s => s.y[response]), final: last.x,
          regime: options.targets ? convergence(trace, options.targets, options).index :
            fixed.length ? convergence(trace, fixed.map(q => q.x), options).index : -1 });
        if (carry) initial = last.x;
        if (rows.length % Math.ceil(total / 32) === 0 || rows.length === total) report?.(rows.length / total, rows.at(-1));
      });
    }
    return { rows, critical: m.critical?.[parameter] ?? [], method: "sampled", width: columns.length, height: total / columns.length };
  }
  // Share bin boundaries between integer CPU counts and additive GPU display.
  function sweepHits({ rows, width, height }, { range, bins }, hit) {
    check(height === 1 && rows.length === width, "density needs a single sweep");
    count(bins, 1024, "response bins", 2);
    const [lo, hi] = axis(range, 2);
    let outside = 0;
    rows.forEach(({ response }, x) => {
      for (const y of response) {
        if (finite(y) < lo || y > hi) { outside++; continue; }
        hit(x, Math.min(bins - 1, Math.floor(bins * ((y - lo) / (hi - lo)))));
      }
    });
    return outside;
  }
  D.numeric.sweepHits = sweepHits;
  // Preserve the sampled axis order, including the separate return leg of a hysteresis loop.
  function sweepGrid({ rows, width, height }, { bins = 128, range, mode = "density" }) {
    count(width, 4096, "columns");
    count(height, 4096, "rows");
    check(width * height === rows.length, "incomplete parameter grid");
    if (mode === "density") {
      count(bins, 1024, "response bins", 2);
      const values = new Uint32Array(width * bins);
      let max = 1;
      const outside = sweepHits({ rows, width, height }, { bins, range }, (x, bin) => {
        max = Math.max(max, ++values[bin * width + x]);
      });
      return { width, height: bins, values, range: [0, max], outside };
    }
    check(mode === "response" || mode === "regime", "expected density, response or regime");
    const values = rows.map(row => mode === "response" ? row.response.at(-1) : row.regime + 1);
    const lo = Math.min(...values), hi = Math.max(...values);
    return { width, height, values, range: range ?? [lo, hi === lo ? lo + 1 : hi] };
  }
  function ensemble(source, options, report) {
    const m = model(source), { starts, draws = {}, seed = 0, runs = starts?.length ?? 16 } = options;
    count(runs, 1024, "ensemble size");
    check(!starts || starts.length === runs, "supply one start per run");
    batch(runs, options);
    const random = sim.prng(count(seed, 0xffffffff, "seed", 0));
    for (const d of Object.values(draws)) sim.validateDistribution(d);
    return Array.from({ length: runs }, (_, i) => {
      const p = { ...options.parameters };
      for (const [name, d] of Object.entries(draws)) p[name] = sim.sample(d, random);
      const trace = D.run(m, { ...options, parameters: p, initial: starts?.[i] ?? options.initial,
        seed: Math.floor(random() * 2 ** 32), id: `${options.id ?? "trial"}-${i}` });
      trace.stochastic ||= Object.keys(draws).length > 0;
      if ((i + 1) % Math.ceil(runs / 32) === 0 || i + 1 === runs) report?.((i + 1) / runs);
      return trace;
    });
  }
  Object.assign(D, { axis, grid, refine, derivative, jacobian, eigen, root, stability, equilibria, contours, portrait,
    separatrix, crossings, resample, simplify, convergence, basins, sweep, sweepGrid, ensemble });
})();
