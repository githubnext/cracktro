// Data-only plane curves and Euclidean constructions. See visualizations/math.md.
/** @import * as MathLayout from "./viz-math.js" */
(() => {
  "use strict";

  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const contours = typeof module === "object" && module.exports ? require("./viz-contours.js") : vizModules.contours;
  const { linear } = typeof module === "object" && module.exports ? require("./viz-plot.js") : vizModules.plot;
  const unary = { neg: x => -x, abs: Math.abs, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos,
    tan: Math.tan, exp: Math.exp, log: Math.log };
  const binary = { "+": (x, y) => x + y, "-": (x, y) => x - y, "*": (x, y) => x * y,
    "/": (x, y) => x / y, pow: Math.pow };

  function expression(input, variables, progress) {
    let nodes = 0;
    function read(node, vars, depth) {
      if (++nodes > 64 || depth > 16) throw new RangeError("Expression exceeds 64 nodes or depth 16");
      if (Number.isFinite(node)) return () => node;
      if (node === "progress") return () => progress;
      if (node === vars[0]) return x => x;
      if (node === "y" && vars === "xy") return (_, y) => y;
      if (!Array.isArray(node) || typeof node[0] !== "string")
        throw new TypeError(`Expected a finite number, variable (${vars}, progress) or expression tuple`);
      const op = node[0];
      if (node.length === 2 && Object.hasOwn(unary, op)) {
        const arg = read(node[1], vars, depth + 1);
        return (x, y) => {
          const a = arg(x, y);
          return Number.isFinite(a) ? unary[op](a) : NaN;
        };
      }
      if (node.length === 3 && op === "compose") {
        const outer = read(node[1], "x", depth + 1), inner = read(node[2], vars, depth + 1);
        return (x, y) => {
          const a = inner(x, y);
          return Number.isFinite(a) ? outer(a) : NaN;
        };
      }
      if (node.length === 3 && Object.hasOwn(binary, op)) {
        const left = read(node[1], vars, depth + 1), right = read(node[2], vars, depth + 1);
        return (x, y) => {
          const a = left(x, y), b = right(x, y);
          return Number.isFinite(a) && Number.isFinite(b) ? binary[op](a, b) : NaN;
        };
      }
      throw new TypeError("Unknown expression operator or wrong arity");
    }
    return read(input, variables, 1);
  }

  /** @returns {CracktroViz.Point} */
  function point(p, name) {
    if (!Array.isArray(p) || p.length !== 2) throw new TypeError(`${name} must be a pair`);
    return [V.finite(p[0], name), V.finite(p[1], name)];
  }
  /** @returns {[CracktroViz.Point, CracktroViz.Point]} */
  function pair(p, name) {
    if (!Array.isArray(p) || p.length !== 2) throw new TypeError(`${name} requires two rows`);
    return [point(p[0], name), point(p[1], name)];
  }
  /** @returns {CracktroViz.Point} */
  function interval(p, name) {
    const [a, b] = point(p, name);
    if (!(b > a && Number.isFinite(b - a))) throw new RangeError(`${name} must have positive finite span`);
    return [a, b];
  }
  function text(value, name) {
    if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} must be nonempty text`);
    return value;
  }
  /** @returns {CracktroViz.Point} */
  function mix(a, b, t) {
    return [(1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]];
  }
  /** @param {MathLayout.Plot} plot */
  function affine({ matrix = [[1, 0], [0, 1]], translate = [0, 0] }, progress) {
    const [u, v] = pair(matrix, "matrix");
    const [a, b] = mix([1, 0], u, progress), [c, d] = mix([0, 1], v, progress);
    const [dx, dy] = point(translate, "translate");
    return ([x, y], vector = false) => point([
      a * x + b * y + (vector ? 0 : progress * dx),
      c * x + d * y + (vector ? 0 : progress * dy),
    ], "transformed coordinates");
  }
  function intersection([a, b], [c, d]) {
    const delta = (p, q) => [p[0] - q[0], p[1] - q[1]];
    const cross = (p, q) => p[0] * q[1] - p[1] * q[0];
    const u = delta(b, a), v = delta(d, c), w = delta(c, a);
    const det = V.finite(cross(u, v), "intersection determinant");
    if (Math.abs(det) <= 1e-12 * Math.hypot(...u) * Math.hypot(...v))
      throw new RangeError("Intersection requires nonzero, nonparallel segments");
    for (const p of [a, b]) if ([c, d].some(q => p[0] === q[0] && p[1] === q[1])) return p;
    const s = cross(w, v) / det, t = cross(w, u) / det;
    if (!(s >= 0 && s <= 1 && t >= 0 && t <= 1)) throw new RangeError("Segments do not intersect");
    return mix(a, b, s);
  }

  // Clip each open segment or closed fill against the four viewBox edges.
  function clip(points, size, closed = false) {
    for (let i = 0; i < 2; i++) for (const edge of [0, size[i]]) {
      const inside = p => edge === 0 ? p[i] >= 0 : p[i] <= edge;
      let prev = closed ? points.at(-1) : null;
      const out = [];
      for (const p of points) {
        if (prev && inside(prev) !== inside(p)) {
          const t = (edge - prev[i]) / V.finite(p[i] - prev[i], "clip span");
          const hit = mix(prev, p, t);
          hit[i] = edge;
          // During the y pass, rounding must not push an already clipped x past the edge.
          if (i === 1) hit[0] = Math.max(0, Math.min(size[0], hit[0]));
          out.push(hit);
        }
        if (inside(p)) out.push(p);
        prev = p;
      }
      points = out;
    }
    return points;
  }

  function sample([start, end], evaluate, tolerance, maxDepth) {
    const runs = [];
    let samples = 0, gaps = 0, run;
    function at(t) {
      samples++;
      return evaluate(t);
    }
    // Even after bisection every quarter sample can land on a zero of a periodic curve.
    const offset = Math.SQRT2 - 1;
    function visit(a, A, m, M, b, B, depth) {
      const l = a + (m - a) / 2, r = m + (b - m) / 2;
      const L = at(l), R = at(r);
      function fits(p, t) {
        if (!p) return false;
        const [x, y] = mix(A, B, t);
        return Math.hypot(p[0] - x, p[1] - y) <= tolerance;
      }
      if (A && B && fits(L, .25) && fits(M, .5) && fits(R, .75) && fits(at(a + (b - a) * offset), offset)) {
        if (!run) runs.push(run = [A]);
        run.push(B);
      } else if (depth < maxDepth && m > a && m < b && (A || L || M || R || B)) {
        visit(a, A, l, L, m, M, depth + 1);
        visit(m, M, r, R, b, B, depth + 1);
      } else {
        // Never bridge a pole or a still-unresolved jump at the depth limit.
        run = null;
        gaps++;
      }
    }
    let a = start, A = at(a);
    for (let i = 1; i <= 16; i++) {
      const b = i === 16 ? end : start + (end - start) * (i / 16);
      const m = a + (b - a) / 2, B = at(b);
      visit(a, A, m, at(m), b, B, 0);
      a = b;
      A = B;
    }
    return { runs, samples, gaps };
  }

  function derivative(f, x, span) {
    if (!Number.isFinite(f(x))) return NaN;
    const h = Math.max(Number.EPSILON * Math.abs(x), Math.cbrt(Number.EPSILON) * Math.min(span, 1));
    const left = x - h, right = x + h;
    return (f(right) - f(left)) / (right - left);
  }
  function integral(f, [a, b]) {
    // Composite Simpson estimate, independent of the viewBox and chord tolerance.
    const h = (b - a) / 256;
    let sum = f(a) / 768 + f(b) / 768;
    for (let i = 1; i < 256; i++) sum += f(a + i * h) * ((i % 2 ? 4 : 2) / 768);
    return V.finite(sum * (b - a), "integral");
  }

  /** @param {MathLayout.Config} config @returns {MathLayout.Scene} */
  function layout(config) {
    const { width, height } = V.size(config), size = [width, height];
    const { plots, axes = true, progress = 1, tolerance = .5, maxDepth = 8 } = config;
    if (!Array.isArray(plots) || !plots.length || plots.length > 16) throw new RangeError("Expected 1-16 plots");
    if (typeof axes !== "boolean") throw new TypeError("axes must be boolean");
    if (V.finite(progress, "progress") < 0 || progress > 1) throw new RangeError("progress must be in [0, 1]");
    if (V.finite(tolerance, "tolerance") <= 0) throw new RangeError("tolerance must be positive");
    V.integer(maxDepth, "maxDepth", 0, 8);
    const xDomain = interval(config.xDomain === undefined ? [-4, 4] : config.xDomain, "xDomain");
    const half = (xDomain[1] - xDomain[0]) * (height / width) / 2;
    const yDomain = interval(config.yDomain === undefined ? [-half, half] : config.yDomain, "yDomain");
    const X = linear(xDomain, [0, width]).position, Y = linear(yDomain, [height, 0]).position;
    /** @returns {CracktroViz.Point} */
    const screen = ([x, y]) => [X(x), Y(y)];
    /** @type {CracktroViz.Mark[]} */
    const marks = [];
    const labels = [], ids = new Set();
    const axis = { stroke: "currentColor", opacity: .35, strokeWidth: 1 };
    if (axes && yDomain[0] <= 0 && yDomain[1] >= 0)
      marks.push({ ...axis, kind: "line", id: V.id("axis", "x"), label: "x axis", x1: 0, y1: Y(0), x2: width, y2: Y(0) });
    if (axes && xDomain[0] <= 0 && xDomain[1] >= 0)
      marks.push({ ...axis, kind: "line", id: V.id("axis", "y"), label: "y axis", x1: X(0), y1: 0, x2: X(0), y2: height });

    /** @param {MathLayout.Plot} plot @returns {MathLayout.Result} */
    function draw(plot, index) {
      const { kind } = plot;
      const id = text(plot.id, "plot id");
      text(kind, "plot kind");
      if (ids.has(id)) throw new RangeError("Duplicate plot id");
      ids.add(id);
      const label = plot.label === undefined ? `${kind}: ${id}` : text(plot.label, "plot label");
      labels.push(label);
      const color = ["currentColor", "#1597c5", "#e58928", "#20a47c"][index % 4];
      const transform = affine(plot, progress);
      const project = p => screen(transform(p));
      function mark(role, n, shape) {
        if (marks.length >= 4096) throw new RangeError("Math scene exceeds 4096 marks");
        marks.push({ id: V.id("plot", id, role, n), group: id, label, stroke: color, strokeWidth: 2.5,
          fill: "none", ...shape });
      }
      function dot([x, y]) {
        if (x >= 0 && x <= width && y >= 0 && y <= height)
          mark("point", 0, { kind: "circle", x, y, r: 4, fill: color });
      }
      /** @param {number | string} [n] */
      function line(a, b, n = 0) {
        const [u, v] = clip([a, b], size);
        if (u && v) mark("line", n, { kind: "line", x1: u[0], y1: u[1], x2: v[0], y2: v[1] });
      }
      function fill(role, vertices, opacity) {
        const points = clip(vertices, size, true);
        if (points.length >= 3) mark(role, 0, { kind: "polygon", points, stroke: "none", fill: color, opacity });
      }
      if (kind === "vector") {
        const from = transform(point(plot.from === undefined ? [0, 0] : plot.from, "from"));
        const value = transform(point(plot.value, "value"), true);
        const to = point([from[0] + value[0], from[1] + value[1]], "vector tip");
        const a = screen(from), b = screen(to);
        const dx = b[0] - a[0], dy = b[1] - a[1], length = V.finite(Math.hypot(dx, dy), "vector length");
        if (!length) dot(a);
        else {
          line(a, b);
          const k = Math.min(.35, 12 / length), x = dx * k, y = dy * k;
          fill("head", [b, [b[0] - x - y / 2, b[1] - y + x / 2], [b[0] - x + y / 2, b[1] - y - x / 2]], 1);
        }
        return { id, kind, from, value, to };
      }
      if (kind === "segment" || kind === "midpoint") {
        const from = transform(point(plot.a, "a")), to = transform(point(plot.b, "b"));
        line(screen(from), screen(to));
        if (kind === "segment") return { id, kind, from, to };
        const mid = mix(from, to, .5);
        dot(screen(mid));
        return { id, kind, point: mid };
      }
      if (kind === "intersection") {
        const first = pair(plot.first, "first"), second = pair(plot.second, "second");
        const p = transform(intersection(first, second));
        line(project(first[0]), project(first[1]));
        line(project(second[0]), project(second[1]), 1);
        dot(screen(p));
        return { id, kind, point: p };
      }
      if (kind === "implicit") {
        const { resolution = 64, level = 0 } = plot;
        const n = V.integer(resolution, "resolution", 2, 128);
        const f = expression(plot.f, "xy", progress);
        const x = linear([0, n], xDomain).position, y = linear([0, n], yDomain).position;
        const values = Array.from({ length: n + 1 }, (_, j) =>
          Array.from({ length: n + 1 }, (_, i) => f(x(i), y(j))));
        const lines = contours.segments(values, V.finite(level, "level"));
        const grid = ([i, j]) => project([x(i), y(j)]);
        for (const [a, b] of lines)
          line(grid(a), grid(b), V.id(n, ...contours.address(a), ...contours.address(b)));
        return { id, kind, samples: (n + 1) ** 2, segments: lines.length };
      }

      /** @type {CracktroViz.Point} */
      let domain;
      let curve, f;
      if (kind === "circle") {
        const [x, y] = point(plot.center, "center"), r = V.finite(plot.radius, "radius");
        if (r <= 0) throw new RangeError("radius must be positive");
        domain = [0, 2 * Math.PI];
        curve = t => [x + r * Math.cos(t), y + r * Math.sin(t)];
      } else if (kind === "parametric") {
        domain = interval(plot.domain, "domain");
        const x = expression(plot.x, "t", progress), y = expression(plot.y, "t", progress);
        curve = t => [x(t), y(t)];
      } else if (kind === "function" || kind === "derivative" || kind === "integral") {
        domain = interval(plot.domain === undefined ? xDomain : plot.domain, "domain");
        f = expression(plot.f, "x", progress);
        curve = x => [x, kind === "derivative" ? derivative(f, x, domain[1] - domain[0]) : f(x)];
      } else throw new TypeError("Unknown math plot kind");

      const { runs, samples, gaps } = sample(domain, t => {
        const p = curve(t);
        return p.every(Number.isFinite) ? project(p) : null;
      }, tolerance, maxDepth);
      if (kind === "integral") {
        if (gaps) throw new RangeError("Integral crosses an undefined or unresolved interval");
        fill("area", [project([domain[0], 0]), ...runs[0], project([domain[1], 0])], .22);
      }
      for (const [i, run] of runs.entries()) {
        let path, part = 0;
        for (let j = 1; j < run.length; j++) {
          const [a, b] = clip([run[j - 1], run[j]], size);
          if (!a || !b) continue;
          if (path?.at(-1) !== a) {
            path = [a];
            mark(`curve:${i}`, part++, { kind: "polyline", points: path });
          }
          path.push(b);
        }
      }
      if (kind === "integral") return { id, kind, samples, gaps, value: integral(f, domain) };
      if (kind === "derivative" && plot.at !== undefined) {
        const at = V.finite(plot.at, "at");
        if (at < domain[0] || at > domain[1]) throw new RangeError("at must be in the derivative domain");
        const value = V.finite(derivative(f, at, domain[1] - domain[0]), "derivative estimate");
        dot(project([at, value]));
        return { id, kind, samples, gaps, estimate: { at, value } };
      }
      return { id, kind, samples, gaps };
    }
    const results = Array.from(plots, draw);
    const summary = config.summary === undefined ? `Math plot: ${labels.join("; ")}` : text(config.summary, "summary");
    return { width, height, xDomain, yDomain, summary, marks, results };
  }

  if (typeof module === "object" && module.exports) module.exports = { layout };
  else vizModules.math = { layout };
})();
