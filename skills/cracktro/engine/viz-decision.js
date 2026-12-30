// Two-objective decisions, sampled responses and one-way sensitivity. See visualizations/decision.md.
/** @import Decision from "./viz-decision.js" */
import V from "./viz.js";
import Plot from "./viz-plot.js";
import Contours from "./viz-contours.js";

const engine = (() => {
  "use strict";
  const ink = "currentColor", blue = "#0072b2", orange = "#e69f00";
  /** @type {Decision.Config["goals"]} */
  const defaultGoals = ["min", "max"];
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const compact = n => String(n).length > 8 ? n.toExponential(2) : String(n);
  const coordinates = ([x, y]) => `(${x}, ${y})`;
  const finite = (value, key) => value === 0 ? 0 : V.finite(value, key);

  function list(items, name, max, min = 1) {
    if (!Array.isArray(items) || items.length < min || items.length > max)
      throw new RangeError(`${name} requires ${min} to ${max} entries`);
    return items;
  }

  function name(value) {
    if (typeof value !== "string" || !value.trim() || value.length > 80)
      throw new TypeError("Expected a nonempty name of at most 80 characters");
    return value;
  }

  function named(items, key, limit, read) {
    const ids = new Set();
    return Array.from(list(items, key, limit), item => {
      const id = name(item?.id);
      if (ids.has(id)) throw new TypeError(`Duplicate ${key} id: ${id}`);
      ids.add(id);
      return { id, ...read(item) };
    });
  }

  /** @returns {CracktroViz.Point} */
  function domain(pair, axis) {
    const [lo, hi] = Array.from(list(pair, axis, 2, 2), v => finite(v, axis));
    if (lo >= hi || !Number.isFinite(hi - lo))
      throw new RangeError(`${axis} must increase with finite span`);
    return [lo, hi];
  }

  /** @returns {CracktroViz.Point} */
  function extent(values) {
    return [Math.min(...values), Math.max(...values)];
  }

  function text(scene, key, label, x, y, anchor = "middle", limit = 32, fontSize = 15 * scene.unit) {
    const chars = Array.from(label);
    scene.marks.push({ kind: "text", id: V.id("text", key), label, x, y, anchor, fill: ink,
      text: chars.length > limit ? chars.slice(0, limit - 3).join("") + "..." : label,
      fontSize });
  }

  function axes(scene, xDomain, yDomain, xLabel, yLabel, legend) {
    const { width: w, height: h, unit } = scene;
    const left = .14 * w, right = .95 * w, bottom = .86 * h, top = .16 * h;
    scene.marks.push({ kind: "polyline", id: V.id("axes"), label: `${xLabel} by ${yLabel}`,
      points: [[left, top], [left, bottom], [right, bottom]], stroke: ink, strokeWidth: unit, fill: "none" });
    text(scene, "x", xLabel, .545 * w, .95 * h, "middle", 22);
    text(scene, "y", yLabel, left, .075 * h, "start", 21);
    text(scene, "key", legend, right, .075 * h, "end", legend.length, Math.min(15, 480 / legend.length) * unit);
    function scale([lo, hi], start, end, horizontal) {
      const project = lo === hi ? () => start + (end - start) / 2 : Plot.linear([lo, hi], [start, end]).position;
      const ticks = lo === hi ? [lo] : [lo, hi];
      ticks.forEach((value, i) => {
        const label = lo !== hi && compact(lo) === compact(hi) ? String(value) : compact(value);
        const size = Math.min(12, 96 / label.length) * unit;
        if (horizontal) text(scene, `x${i}`, label, project(value), .914 * h, "middle", label.length, size);
        else text(scene, `y${i}`, label, .126 * w, project(value), "end", label.length, size);
      });
      return value => {
        if (value < lo || value > hi) throw new RangeError("Point outside the plot domain");
        return project(value);
      };
    }
    return { x: scale(xDomain, left, right, true), y: scale(yDomain, bottom, top, false) };
  }

  function pareto(scene, { points, goals = defaultGoals, xLabel, yLabel, xDomain, yDomain }) {
    const [gx, gy] = Array.from(list(goals, "goals", 2, 2), goal => {
      if (goal !== "min" && goal !== "max") throw new TypeError("Expected min or max goals");
      return goal === "min" ? 1 : -1;
    });
    points = named(points, "points", 2048, p => ({
      x: finite(p.x, "x"), y: finite(p.y, "y"), dominatedBy: null,
    }));
    xDomain ??= extent(points.map(p => p.x));
    yDomain ??= extent(points.map(p => p.y));
    // Sweep best x first. Breaking equal x by best y makes one witness sufficient.
    const sorted = points.slice().sort((a, b) =>
      gx * compare(a.x, b.x) || gy * compare(a.y, b.y) || compare(a.id, b.id));
    const frontier = [], tradeoffs = [];
    let best;
    for (const p of sorted) {
      if (best && p.x === best.x && p.y === best.y) {
        frontier.push(p.id);
      } else if (best && gy * compare(p.y, best.y) >= 0) {
        p.dominatedBy = best.id;
      } else {
        if (best) tradeoffs.push({ from: best.id, to: p.id, dx: p.x - best.x, dy: p.y - best.y });
        frontier.push(p.id);
        best = p;
      }
    }
    const xTitle = `${xLabel} (${goals[0]})`, yTitle = `${yLabel} (${goals[1]})`;
    const key = `${frontier.length} of ${points.length} on frontier`;
    const { x, y } = axes(scene, xDomain, yDomain, xTitle, yTitle, key);
    const byId = new Map(points.map(p => [p.id, p]));
    for (const { from, to, dx, dy } of tradeoffs) {
      const a = byId.get(from), b = byId.get(to);
      scene.marks.push({ kind: "polyline", id: V.id("tradeoff", from, to), group: "frontier",
        label: `${from} to ${to}: ${xLabel} change ${dx}, ${yLabel} change ${dy}`,
        points: [[x(a.x), y(a.y)], [x(b.x), y(a.y)], [x(b.x), y(b.y)]],
        stroke: blue, strokeWidth: 2 * scene.unit, fill: "none" });
    }
    for (const p of points) {
      const cx = x(p.x), cy = y(p.y), onFront = p.dominatedBy === null;
      const status = onFront ? "on frontier" : `dominated by ${p.dominatedBy}`;
      scene.marks.push({ kind: "circle", id: V.id("option", p.id), group: onFront ? "frontier" : "dominated",
        label: `${p.id}: ${xLabel} ${p.x}, ${yLabel} ${p.y}, ${status}`,
        x: cx, y: cy, r: (onFront ? 6 : 4) * scene.unit, stroke: ink, strokeWidth: 1.5 * scene.unit,
        fill: onFront ? blue : "none" });
    }
    if (points.length <= 10 && scene.unit) {
      const { width, height, unit } = scene;
      const labels = sorted.map(p => ({ id: p.id, x: x(p.x), y: y(p.y) - 13 * unit,
        width: Math.min(16, p.id.length) * 9 * unit, height: 16 * unit }));
      const { placed } = Plot.placeLabels(labels, { width, height, gap: 7 * unit });
      for (const box of placed) text(scene, V.id("option", box.id), box.id, box.x, box.y + box.height / 2,
        "start", 16, 13 * unit);
    }
    const names = frontier.length <= 4 ? frontier.join(", ") : `from ${frontier[0]} to ${frontier.at(-1)}`;
    return { view: /** @type {const} */ ("pareto"), points, frontier, tradeoffs, xDomain, yDomain,
      summary: `Pareto trade-offs: ${xTitle}, ${yTitle}. ${key}: ${names}. Filled points are nondominated.` };
  }

  function tornado(scene, { factors, baseline, xLabel = "Outcome" }) {
    const { width: w, height: h, unit } = scene;
    baseline = finite(baseline, "baseline");
    factors = named(factors, "factors", 24, f => {
      const low = finite(f.low, "low"), high = finite(f.high, "high");
      return { low, high, lowChange: V.finite(low - baseline, "low change"),
        highChange: V.finite(high - baseline, "high change"), span: V.finite(Math.abs(high - low), "span") };
    }).sort((a, b) => b.span - a.span || compare(a.id, b.id));
    const max = Math.max(...factors.flatMap(f => [Math.abs(f.lowChange), Math.abs(f.highChange)]));
    const center = .61 * w, row = .78 * h / factors.length;
    const length = max ? Plot.linear([0, max], [0, .32 * w]).position : () => 0;
    text(scene, "key", "Low input above / high below", center, .065 * h);
    for (const [i, f] of factors.entries()) {
      const cy = .1 * h + (i + .5) * row;
      text(scene, V.id("factor", f.id), f.id, .26 * w, cy, "end", 15, Math.min(15 * unit, .54 * row));
      for (const [side, change] of [["low", f.lowChange], ["high", f.highChange]]) {
        const width = length(Math.abs(change));
        scene.marks.push({ kind: "rect", id: V.id("sensitivity", f.id, side), group: side,
          label: `${f.id}, ${side} input: ${xLabel} ${f[side]}, change ${change}`,
          x: change < 0 ? center - width : center, y: cy + (side === "low" ? -.34 : .04) * row,
          width, height: .3 * row, fill: side === "low" ? ink : blue });
      }
    }
    const base = `${xLabel} base ${compact(baseline)}`;
    scene.marks.push({ kind: "line", id: V.id("baseline"), label: base, stroke: ink, strokeWidth: 2 * unit,
      x1: center, x2: center, y1: .1 * h, y2: .88 * h });
    text(scene, "base", base, center, .955 * h, "middle", 21);
    if (max) {
      text(scene, "left", compact(-max), .29 * w, .955 * h, "middle", 12, 12 * unit);
      text(scene, "right", `+${compact(max)}`, .93 * w, .955 * h, "middle", 12, 12 * unit);
    }
    const first = factors[0];
    return { view: /** @type {const} */ ("tornado"), baseline, factors,
      summary: `One-way sensitivity, ${xLabel} baseline ${baseline}. Factors: ${factors.length}. ` +
        `Largest endpoint span: ${first.id}, ${first.span} (low input ${first.low}, high input ${first.high}).` };
  }

  function drawPath(scene, path, { x, y }) {
    if (!path.length) return "";
    const screen = path.map(([u, v]) => [x(u), y(v)]);
    if (path.length > 1) scene.marks.push({ kind: "polyline", id: V.id("trajectory"), group: "trajectory",
      label: "Optimization trajectory", points: screen, fill: "none", stroke: orange, strokeWidth: 3 * scene.unit });
    screen.forEach(([cx, cy], i) => {
      const r = (i === 0 || i === path.length - 1 ? 6 : 3) * scene.unit;
      scene.marks.push({ id: V.id("iterate", i), group: "trajectory", label: `Iteration ${i}: ${coordinates(path[i])}`,
        fill: orange, stroke: ink, strokeWidth: 1.5 * scene.unit,
        ...(!i ? { kind: "rect", x: cx - r, y: cy - r, width: 2 * r, height: 2 * r }
          : { kind: "circle", x: cx, y: cy, r }) });
    });
    return path.length === 1 ? ` One iterate at ${coordinates(path[0])}.`
      : ` ${path.length} iterates, from ${coordinates(path[0])} to ${coordinates(path.at(-1))}.`;
  }

  function landscape(scene, { surface: values, threshold, trajectory, xDomain, yDomain, xLabel, yLabel }) {
    /** @type {CracktroViz.Point[]} */
    const path = trajectory === undefined ? [] : Array.from(list(trajectory, "trajectory", 1024), p => {
      const [x, y] = list(p, "trajectory position", 2, 2);
      return [finite(x, "x"), finite(y, "y")];
    });
    if (values === undefined) {
      if (!path.length || threshold !== undefined) throw new TypeError("Expected a surface or a trajectory; thresholds need a surface");
      xDomain ??= extent(path.map(p => p[0]));
      yDomain ??= extent(path.map(p => p[1]));
      const scales = axes(scene, xDomain, yDomain, xLabel, yLabel, path.length > 1 ? "Square start / dot finish" : "Start");
      return { view: /** @type {const} */ ("trajectory"), xDomain, yDomain, trajectory: path,
        summary: `Optimization: ${xLabel} by ${yLabel}.` + drawPath(scene, path, scales) };
    }
    const rows = list(values, "surface rows", 2048, 2).length;
    const cols = list(values[0], "surface columns", 2048, 2).length;
    if (rows * cols > 4096) throw new RangeError("Maximum 4096 surface samples");
    const surface = Array.from(values, row => Array.from(list(row, "surface columns", cols, cols),
      value => finite(value, "response")));
    xDomain ??= [0, cols - 1];
    yDomain ??= [0, rows - 1];
    const sx = Plot.linear([0, cols - 1], xDomain).position;
    const sy = Plot.linear([0, rows - 1], yDomain).position;
    const samples = surface.flat(), [min, max] = extent(samples);
    const intensity = min === max ? () => .25 : Plot.linear([min, max], [.06, .44]).position;
    const range = `${min} to ${max}`;
    let legend = `Response: ${range}`;
    let summary = `Response surface: ${xLabel} by ${yLabel}, ${min} to ${max}. More ink indicates higher values.`;
    if (threshold !== undefined) {
      V.finite(threshold, "threshold");
      const count = samples.filter(v => v >= threshold).length;
      legend = `Feasible >= ${threshold} | ${range}`;
      summary += ` Feasible: ${count} of ${samples.length} samples at or above ${threshold}.`;
    }
    const { x, y } = axes(scene, xDomain, yDomain, xLabel, yLabel, legend);
    // A fractional index may have no distinct floating-point value in the data domain.
    const X = Plot.linear([0, cols - 1], xDomain.map(x)).position;
    const Y = Plot.linear([0, rows - 1], yDomain.map(y)).position;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const left = X(Math.max(0, i - .5)), top = Y(Math.min(rows - 1, j + .5));
      scene.marks.push({ kind: "rect", id: V.id("response", i, j), group: "response",
        label: `${xLabel} ${sx(i)}, ${yLabel} ${sy(j)}: response ${surface[j][i]}`,
        x: left, y: top, width: X(Math.min(cols - 1, i + .5)) - left,
        height: Y(Math.max(0, j - .5)) - top, fill: ink, opacity: intensity(surface[j][i]) });
    }
    const feasible = [];
    /** @type {Decision.Surface["boundary"]} */
    const boundary = [];
    if (threshold !== undefined) {
      /** @returns {CracktroViz.Point} */
      const data = ([u, v]) => [sx(u), sy(v)];
      const screen = ([u, v]) => [X(u), Y(v)];
      for (const polygon of Contours.fill(surface, threshold)) {
        const i = Math.floor(Math.min(...polygon.map(p => p[0]))), j = Math.floor(Math.min(...polygon.map(p => p[1])));
        feasible.push(polygon.map(data));
        scene.marks.push({ kind: "polygon", id: V.id("feasible", i, j, ...Contours.address(polygon[0])), group: "feasible",
          label: `Cell ${i}, ${j}: response >= ${threshold}`, points: polygon.map(screen), fill: blue, opacity: .4 });
      }
      for (const [a, b] of Contours.segments(surface, threshold)) {
        const start = data(a), end = data(b);
        boundary.push([start, end]);
        scene.marks.push({ kind: "polyline", id: V.id("boundary", ...Contours.address(a), ...Contours.address(b)), group: "boundary",
          label: `Decision boundary ${threshold}: ${coordinates(start)} to ${coordinates(end)}`,
          points: [screen(a), screen(b)], stroke: ink, strokeWidth: 2.5 * scene.unit, fill: "none" });
      }
    }
    return { view: /** @type {const} */ ("surface"), xDomain, yDomain, surface, feasible, boundary, trajectory: path,
      summary: summary + drawPath(scene, path, { x, y }) };
  }

  function fromState(state, xDomain, yDomain) {
    const report = state?.report;
    if (!Number.isSafeInteger(report?.step) || report.step < 1)
      throw new TypeError("Expected a completed simulation state");
    if (report.engine === "monteCarlo") {
      V.integer(state.samples, "Monte Carlo trials", 2, Number.MAX_SAFE_INTEGER);
      const points = Array.from(list(state.results, "experiments", 8), r => {
        if (V.finite(r.variance, "variance") < 0) throw new RangeError("Negative experiment variance");
        return { id: r.name, x: Math.sqrt(r.variance), y: r.mean };
      });
      return { points, xLabel: "SD", yLabel: "Mean", source: `${state.samples} Monte Carlo trials.` };
    }
    if (report.engine !== "regression" || !xDomain || !yDomain || !["linear", "logistic"].includes(report.model?.family))
      throw new TypeError("Expected Monte Carlo or fitted regression with xDomain and yDomain");
    const { family, coefficients } = report.model;
    const [a, b, c] = list(coefficients, "intercept and two predictors", 3, 3);
    if (a.name !== "(intercept)") throw new TypeError("Expected regression intercept first");
    for (const term of coefficients) V.finite(term.estimate, "coefficient");
    // Reuse the fit's design coordinates: a large uncentered intercept can lose the entire response.
    const fit = state.standardized;
    if (fit !== undefined) {
      for (const n of list(fit?.means, "training means", 2, 2)) V.finite(n, "training mean");
      for (const n of list(fit.scales, "training scales", 2, 2))
        if (V.finite(n, "training scale") <= 0) throw new RangeError("Expected positive training scales");
      for (const n of list(fit.beta, "standardized coefficients", 3, 3)) V.finite(n, "coefficient");
    }
    const xs = Plot.linear([0, 32], xDomain).ticks(32), ys = Plot.linear([0, 32], yDomain).ticks(32);
    const surface = ys.map(y => xs.map(x => {
      const z = V.finite(fit
        ? fit.beta[0] + (x.position - fit.means[0]) / fit.scales[0] * fit.beta[1]
          + (y.position - fit.means[1]) / fit.scales[1] * fit.beta[2]
        : a.estimate + b.estimate * x.position + c.estimate * y.position, "prediction");
      if (family === "linear") return z;
      return z < 0 ? Math.exp(z) / (1 + Math.exp(z)) : 1 / (1 + Math.exp(-z));
    }));
    return { surface, xLabel: name(b.name), yLabel: name(c.name), source: `Fitted ${family} model.` +
      (fit ? "" : " Uncentered coefficients; predictions at large offsets may lose precision.") };
  }

  // ---- Incremental spatial exploration: RRT, RRG and RRT* (Karaman and Frazzoli, RSS 2010) ----
  const EPS = 1e-12;
  const clean = n => n === 0 ? 0 : n;
  const round = a => Array.from(a, clean);
  const fmt = n => String(Number(Number(n).toPrecision(4)));
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const distance = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
  const palette = ["#0072b2", "#e69f00", "#009e73", "#cc79a7", "#56b4e9", "#d55e00", "#f0e442", "#999999"];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Closed sets: touching an obstacle is a collision. A segment is tested exactly, not sampled.
  function hits(o, a, b) {
    if (o.kind === "box") {
      let t0 = 0, t1 = 1;
      for (let i = 0; i < a.length; i++) {
        const d = b[i] - a[i];
        if (d === 0) {
          if (a[i] < o.min[i] || a[i] > o.max[i]) return false;
          continue;
        }
        let u = (o.min[i] - a[i]) / d, v = (o.max[i] - a[i]) / d;
        if (u > v) [u, v] = [v, u];
        if (u > t0) t0 = u;
        if (v < t1) t1 = v;
        if (t0 > t1) return false;
      }
      return true;
    }
    let len2 = 0, along = 0;
    for (let i = 0; i < a.length; i++) {
      const d = b[i] - a[i];
      len2 += d * d;
      along += (o.center[i] - a[i]) * d;
    }
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, along / len2));
    let d2 = 0;
    for (let i = 0; i < a.length; i++) d2 += (a[i] + t * (b[i] - a[i]) - o.center[i]) ** 2;
    return d2 <= o.radius * o.radius;
  }

  function point(values, dims, key) {
    return Array.from(list(values, key, dims, dims), v => finite(v, key));
  }

  function readObstacles(items, d) {
    if (items === undefined) return [];
    const ids = new Set();
    return Array.from(list(items, "obstacles", 256, 0), (o, i) => {
      const id = o?.id === undefined ? `obstacle:${i}` : name(o.id);
      if (ids.has(id)) throw new TypeError(`Duplicate obstacle id: ${id}`);
      ids.add(id);
      const alias = { box: 2 | 8, rect: 2, ball: 2 | 8, circle: 2, sphere: 3 };
      if (!Object.hasOwn(alias, o?.kind)) throw new TypeError("Obstacle kind must be box, ball, rect, circle or sphere");
      if (o.kind === "rect" && d !== 2 || o.kind === "circle" && d !== 2 || o.kind === "sphere" && d !== 3)
        throw new TypeError(`${o.kind} obstacles need ${o.kind === "sphere" ? 3 : 2} dimensions`);
      if (o.kind === "box" || o.kind === "rect") {
        const min = point(o.min, d, "obstacle min"), max = point(o.max, d, "obstacle max");
        if (min.some((v, k) => v > max[k])) throw new RangeError("Obstacle min must not exceed max");
        return { id, kind: /** @type {const} */ ("box"), min: round(min), max: round(max) };
      }
      const radius = finite(o.radius, "obstacle radius");
      if (!(radius > 0)) throw new RangeError("Obstacle radius must be positive");
      return { id, kind: /** @type {const} */ ("ball"), center: round(point(o.center, d, "obstacle center")), radius };
    });
  }

  function readSearch(config) {
    if (!config || typeof config !== "object") throw new TypeError("Expected a spatial search configuration");
    const startArray = Array.from(list(config.start, "start", 3, 2), v => finite(v, "start"));
    const d = startArray.length;
    if (config.dimensions !== undefined && config.dimensions !== d)
      throw new RangeError("dimensions must match the length of start");
    const bounds = Array.from(list(config.bounds, "bounds", d, d), (pair, i) => domain(pair, `bounds[${i}]`));
    const algorithm = config.algorithm ?? "rrt*";
    if (!["rrt*", "rrt", "rrg"].includes(algorithm)) throw new TypeError("algorithm must be rrt*, rrt or rrg");
    const inside = p => p.every((v, i) => v >= bounds[i][0] && v <= bounds[i][1]);
    if (!inside(startArray)) throw new RangeError("start must lie inside bounds");
    const center = point(config.goal?.center, d, "goal center");
    const radius = finite(config.goal?.radius, "goal radius");
    if (!(radius > 0)) throw new RangeError("goal radius must be positive");
    if (!inside(center)) throw new RangeError("goal center must lie inside bounds");
    const obstacles = readObstacles(config.obstacles, d);
    if (obstacles.some(o => hits(o, startArray, startArray))) throw new RangeError("start must be obstacle-free");
    const span = bounds.map(([lo, hi]) => hi - lo);
    const volume = V.finite(span.reduce((p, v) => p * v, 1), "domain volume");
    const stepSize = config.stepSize === undefined ? .08 * Math.max(...span) : finite(config.stepSize, "stepSize");
    if (!(stepSize > 0)) throw new RangeError("stepSize must be positive");
    // Karaman and Frazzoli: gamma > 2^d (1 + 1/d) mu(X_free); mu(X) bounds the free volume from above.
    const gamma = config.gamma === undefined ? 2 ** d * (1 + 1 / d) * volume : finite(config.gamma, "gamma");
    if (!(gamma > 0)) throw new RangeError("gamma must be positive");
    const goalBias = finite(config.goalBias ?? .08, "goalBias");
    if (goalBias < 0 || goalBias > .5) throw new RangeError("goalBias must be in [0, 0.5]");
    return {
      algorithm, dimensions: d, bounds, start: round(startArray), goal: { center: round(center), radius }, obstacles,
      iterations: V.integer(config.iterations ?? 160, "iterations", 1, 2500), stepSize, gamma, goalBias,
      seed: V.integer(config.seed ?? 1, "seed", 0, 4294967295),
      densityGrid: V.integer(config.densityGrid ?? 16, "densityGrid", 4, 64),
      maxMilestones: V.integer(config.maxMilestones ?? 12, "maxMilestones", 2, 64),
    };
  }

  /**
   * Deterministic RRT, RRG or RRT* in 2D or 3D. Near(x) uses radius
   * r_n = min{(gamma / zeta_d * ln n / n)^(1/d), stepSize} with n the vertex count before insertion.
   * @param {Decision.SpatialSearchConfig} config
   * @returns {Decision.SpatialSearch}
   */
  function spatialSearch(config) {
    const c = readSearch(config);
    const { algorithm, dimensions: d, bounds, start, goal, obstacles, iterations, stepSize, gamma, goalBias } = c;
    const zeta = d === 2 ? Math.PI : 4 * Math.PI / 3;
    const rand = mulberry32(c.seed);
    const tiny = 1e-6 * stepSize;
    const nid = i => `n${i}`;
    const pos = [start], parent = [-1], parent0 = [-1], cost = [0], len = [0], born = [0], children = [[]], adj = [[]];
    const goalNodes = [], rewireLog = [], edgeLog = [], rejected = [], trace = [], pathAt = [], costHistory = [];
    const stats = { samples: 0, collisionChecks: 0, rejectedEdges: 0, rejectedTruncated: false };
    const free = (a, b) => { stats.collisionChecks++; return !obstacles.some(o => hits(o, a, b)); };
    const reject = (step, kind, source, target, from, to) => {
      stats.rejectedEdges++;
      if (rejected.length >= 4096) { stats.rejectedTruncated = true; return; }
      rejected.push({ step, kind, source: nid(source), target: target === null ? null : nid(target),
        from: round(from), to: round(to) });
    };
    const inGoal = p => distance(p, goal.center) <= goal.radius;
    const pathTo = i => { const p = []; for (let k = i; k >= 0; k = parent[k]) p.push(nid(k)); return p.reverse(); };
    let bestCost = Infinity, bestPath = null;
    if (inGoal(start)) goalNodes.push(0);

    function refresh() {
      let bi = -1, bc = Infinity;
      for (const j of goalNodes) if (cost[j] < bc) { bc = cost[j]; bi = j; }
      const result = { first: false, improved: false, changed: false };
      if (bi < 0) return result;
      result.first = bestCost === Infinity;
      result.improved = !result.first && bc < bestCost - EPS;
      const path = pathTo(bi);
      if (!bestPath || path.length !== bestPath.length || path.some((id, k) => id !== bestPath[k])) {
        bestPath = path;
        result.changed = true;
      }
      bestCost = bc;
      return result;
    }

    const base = (step, kind, extra) => ({ step, kind, sample: null, nearestId: null, candidate: null,
      feasible: false, nearRadius: null, addedNodeId: null, chosenParentId: null, rewired: [], bestCost: null,
      bestPath: null, explanation: "", ...extra });
    function push(rec, pathChanged) {
      rec.bestCost = bestCost === Infinity ? null : bestCost;
      rec.bestPath = pathChanged ? bestPath : null;
      if (rec.bestCost !== null) rec.objective = rec.bestCost;
      pathAt.push(bestPath);
      trace.push(rec);
      costHistory.push({ step: rec.step, bestCost: rec.bestCost, nodes: pos.length });
    }

    refresh();
    push(base(0, "initial", { feasible: true, addedNodeId: "n0",
      explanation: `Tree rooted at start ${fmt(start[0])}, ${fmt(start[1])}${d === 3 ? `, ${fmt(start[2])}` : ""}.` }), bestPath !== null);

    for (let it = 1; it <= iterations; it++) {
      const rec = base(it, "failure");
      const failure = why => { rec.explanation = why; push(rec, false); };
      stats.samples++;
      let sample = null;
      if (rand() < goalBias) sample = goal.center.slice();
      else for (let k = 0; k < 32 && !sample; k++) {
        const s = bounds.map(([lo, hi]) => lo + (hi - lo) * rand());
        if (!obstacles.some(o => hits(o, s, s))) sample = s;
      }
      if (!sample) { failure("No obstacle-free sample in 32 draws."); continue; }
      rec.sample = round(sample);
      let ni = 0, nd = Infinity;
      for (let j = 0; j < pos.length; j++) {
        const dj = distance(pos[j], sample);
        if (dj < nd) { nd = dj; ni = j; }
      }
      rec.nearestId = nid(ni);
      const x = nd <= stepSize ? sample.slice() : pos[ni].map((v, i) => v + (sample[i] - v) * (stepSize / nd));
      rec.candidate = round(x);
      const dx = pos.map(p => distance(p, x));
      if (Math.min(...dx) < tiny) { failure(`Steered point coincides with an existing vertex; no node added.`); continue; }
      const n = pos.length;
      const radius = algorithm === "rrt" ? null : Math.min((gamma / zeta * Math.log(n) / n) ** (1 / d), stepSize);
      rec.nearRadius = radius;
      const near = [];
      if (radius !== null) for (let j = 0; j < n; j++) if (dx[j] <= radius) near.push(j);

      let chosen = -1;
      if (algorithm === "rrt") {
        if (free(pos[ni], x)) chosen = ni;
        else reject(it, "connect", ni, null, pos[ni], x);
      } else if (algorithm === "rrt*") {
        const order = [...new Set([...near, ni])].map(j => [cost[j] + dx[j], j]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
        for (const [, j] of order) {
          if (free(pos[j], x)) { chosen = j; break; }
          reject(it, "parent", j, null, pos[j], x);
        }
      } else {
        const links = [];
        for (const j of near.length ? near : [ni]) {
          if (free(pos[j], x)) links.push(j);
          else reject(it, "connect", j, null, pos[j], x);
        }
        if (links.length) {
          chosen = links.reduce((p, j) => cost[j] + dx[j] < cost[p] + dx[p] ? j : p);
          rec.links = links;
        }
      }
      if (chosen < 0) { failure("Every candidate edge is blocked by an obstacle; no node added."); continue; }

      const k = pos.length;
      pos.push(x);
      parent.push(chosen);
      parent0.push(chosen);
      cost.push(cost[chosen] + dx[chosen]);
      len.push(dx[chosen]);
      born.push(it);
      children.push([]);
      adj.push([]);
      children[chosen].push(k);
      if (inGoal(x)) goalNodes.push(k);
      rec.addedNodeId = nid(k);
      rec.chosenParentId = nid(chosen);
      rec.feasible = true;

      const rewire = (j, to, w) => {
        const old = parent[j], oldCost = cost[j];
        rewireLog.push({ step: it, j, from: old, to, oldCost, newCost: 0 });
        parent[j] = to;
        len[j] = w;
        cost[j] = cost[to] + w;
        rewireLog.at(-1).newCost = cost[j];
        rec.rewired.push(nid(j));
        return old;
      };
      if (algorithm === "rrt*") {
        for (const j of near) {
          if (j === chosen || j === 0 || !(cost[k] + dx[j] + EPS < cost[j])) continue;
          let cyclic = false;
          for (let a = parent[k]; a >= 0 && !cyclic; a = parent[a]) cyclic = a === j;
          if (cyclic) continue;
          if (!free(x, pos[j])) { reject(it, "rewire", k, j, x, pos[j]); continue; }
          const old = rewire(j, k, dx[j]);
          children[old].splice(children[old].indexOf(j), 1);
          children[k].push(j);
          const stack = [j];
          while (stack.length) {
            const u = stack.pop();
            for (const v of children[u]) { cost[v] = cost[u] + len[v]; stack.push(v); }
          }
        }
      } else if (algorithm === "rrg") {
        for (const j of rec.links) {
          edgeLog.push({ a: j, b: k, len: dx[j], step: it });
          adj[j].push([k, dx[j]]);
          adj[k].push([j, dx[j]]);
        }
        delete rec.links;
        const queue = [k];
        for (let h = 0; h < queue.length; h++) {
          const u = queue[h];
          for (const [v, w] of adj[u]) {
            if (!(cost[u] + w + EPS < cost[v])) continue;
            if (parent[v] !== u) rewire(v, u, w);
            else { len[v] = w; cost[v] = cost[u] + w; }
            queue.push(v);
          }
        }
      }
      const r = refresh();
      rec.kind = r.first ? "feasible" : r.improved ? "improvement" : rec.rewired.length ? "rewire" : "discovery";
      rec.explanation = `Added ${nid(k)} under ${nid(chosen)} (cost ${fmt(cost[k])}).` +
        (rec.rewired.length ? ` Rewired ${rec.rewired.slice(0, 4).join(", ")}${rec.rewired.length > 4 ? ", ..." : ""}.` : "") +
        (r.first ? ` First path to the goal costs ${fmt(bestCost)}.` : r.improved ? ` Best path improved to ${fmt(bestCost)}.` : "");
      push(rec, r.changed);
    }
    push(base(iterations, "convergence", { feasible: bestPath !== null,
      explanation: bestPath ? `Best path costs ${fmt(bestCost)} through ${bestPath.length} vertices.` : "No path reached the goal region." }), true);

    const costsAt = (par, count) => {
      const out = new Array(count).fill(null);
      out[0] = 0;
      for (let j = 1; j < count; j++) {
        const stack = [];
        let a = j;
        while (out[a] === null) { stack.push(a); a = par[a]; }
        while (stack.length) { const v = stack.pop(); out[v] = out[par[v]] + distance(pos[v], pos[par[v]]); }
      }
      return out;
    };
    // Rebuild any step from the birth steps, edge log and parent changes instead of storing every state.
    function snapshot(step) {
      let count = 0;
      while (count < pos.length && born[count] <= step) count++;
      const par = parent0.slice(0, count);
      for (const r of rewireLog) { if (r.step > step) break; par[r.j] = r.to; }
      const costs = costsAt(par, count);
      const nodes = pos.slice(0, count).map((p, j) => ({ id: nid(j), position: round(p),
        parent: par[j] >= 0 ? nid(par[j]) : null, cost: costs[j], step: born[j], inGoal: inGoal(p) }));
      const edges = algorithm === "rrg"
        ? edgeLog.filter(e => e.step <= step).map(e => ({ id: `edge:${nid(e.a)}:${nid(e.b)}`, source: nid(e.a), target: nid(e.b), cost: e.len }))
        : nodes.slice(1).map((node, j) => ({ id: `edge:${node.id}`, source: node.parent, target: node.id,
          cost: distance(pos[j + 1], pos[par[j + 1]]) }));
      return { nodes, edges };
    }
    const final = snapshot(iterations);
    const rawMilestones = V.milestones(trace, { maxStates: c.maxMilestones, goal: "min" });
    const milestones = { ...rawMilestones, states: rawMilestones.indices.map(i => {
      const rec = trace[i], { nodes, edges } = snapshot(rec.step);
      return { step: rec.step, kind: rec.kind, ...(rec.objective === undefined ? {} : { objective: rec.objective }),
        nodes, edges, candidate: rec.candidate, rewired: rec.rewired, bestPath: pathAt[i] ?? [],
        bestCost: rec.bestCost, explanation: rec.explanation };
    }) };

    const cells = c.densityGrid;
    const counts = Array.from({ length: cells }, () => new Array(cells).fill(0));
    for (const p of pos) {
      const cell = (v, [lo, hi]) => Math.min(cells - 1, Math.floor((v - lo) / (hi - lo) * cells));
      counts[cell(p[1], bounds[1])][cell(p[0], bounds[0])]++;
    }
    const maxCost = Math.max(...final.nodes.map(node => node.cost));
    const lift = (p, node) => [p[0], p[1], d === 3 ? p[2] : maxCost > 0 ? node.cost / maxCost : 0];
    const lifted = final.nodes.map((node, j) => lift(pos[j], node));
    const byId = new Map(final.nodes.map((node, j) => [node.id, lifted[j]]));
    return {
      algorithm, dimensions: /** @type {2 | 3} */ (d), bounds, start, goal, obstacles,
      nodes: final.nodes, edges: final.edges, rejected,
      rewires: rewireLog.map(r => ({ step: r.step, nodeId: nid(r.j), fromParent: nid(r.from), toParent: nid(r.to),
        oldCost: r.oldCost, newCost: r.newCost })),
      bestPath: bestPath ?? [], bestCost: bestCost === Infinity ? null : bestCost, costHistory,
      density: { resolution: cells, counts, max: Math.max(...counts.flat()) },
      geometry3D: {
        treePositions: final.edges.flatMap(e => [...byId.get(e.source), ...byId.get(e.target)]),
        bestPathPositions: (bestPath ?? []).flatMap(id => byId.get(id)),
        nodePositions: lifted.flat(),
      },
      trace, milestones, stats,
      parameters: { stepSize, gamma, goalBias, seed: c.seed, iterations },
    };
  }

  function clipConvex(poly, [[x0, x1], [y0, y1]]) {
    const planes = [p => p[0] - x0, p => x1 - p[0], p => p[1] - y0, p => y1 - p[1]];
    for (const side of planes) {
      const out = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
        if (sa >= 0) out.push(a);
        if (sa >= 0 !== sb >= 0) {
          const t = sa / (sa - sb);
          out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
      });
      poly = out;
      if (!poly.length) break;
    }
    return poly;
  }

  function searchScene(config) {
    const { width, height } = V.size(config);
    const scene = { width, height, marks: [], unit: Math.min(width / 640, height / 400) };
    const { unit, marks } = scene;
    for (const key of ["showDensity", "showRejected"])
      if (config[key] !== undefined && typeof config[key] !== "boolean") throw new TypeError(`${key} must be a boolean`);
    const result = spatialSearch(config.search);
    const { dimensions: d, bounds: [bx, by], algorithm, nodes, edges } = result;
    const s = Math.min(.9 * width / (bx[1] - bx[0]), .84 * height / (by[1] - by[0]));
    const ox = (width - s * (bx[1] - bx[0])) / 2, oy = .1 * height + (.84 * height - s * (by[1] - by[0])) / 2;
    const X = v => ox + (v - bx[0]) * s, Y = v => oy + (by[1] - v) * s;
    const screen = p => [X(p[0]), Y(p[1])];
    const planar = result.bounds.slice(0, 2);
    const projected = d === 3 ? " (projected on x and y)" : "";
    const ball = (id, label, center, radius, style) => {
      const inside = center[0] - radius >= bx[0] && center[0] + radius <= bx[1] &&
        center[1] - radius >= by[0] && center[1] + radius <= by[1];
      if (inside) { marks.push({ kind: "circle", id, label, x: X(center[0]), y: Y(center[1]), r: radius * s, ...style }); return; }
      const ring = Array.from({ length: 48 }, (_, i) => [center[0] + radius * Math.cos(i * Math.PI / 24),
        center[1] + radius * Math.sin(i * Math.PI / 24)]);
      const clipped = clipConvex(ring, planar);
      if (clipped.length >= 3) marks.push({ kind: "polygon", id, label, points: clipped.map(screen), ...style });
    };
    marks.push({ kind: "rect", id: V.id("domain"), label: `Search domain${projected}`, x: X(bx[0]), y: Y(by[1]),
      width: s * (bx[1] - bx[0]), height: s * (by[1] - by[0]), stroke: ink, strokeWidth: unit, fill: "none" });
    if (config.showDensity) {
      const { resolution: g, counts, max } = result.density;
      counts.forEach((row, j) => row.forEach((count, i) => {
        if (!count) return;
        const x0 = bx[0] + (bx[1] - bx[0]) * i / g, x1 = bx[0] + (bx[1] - bx[0]) * (i + 1) / g;
        const y0 = by[0] + (by[1] - by[0]) * j / g, y1 = by[0] + (by[1] - by[0]) * (j + 1) / g;
        marks.push({ kind: "rect", id: V.id("density", i, j), group: "density",
          label: `Exploration density cell ${i}, ${j}: ${count} vertices`, x: X(x0), y: Y(y1),
          width: X(x1) - X(x0), height: Y(y0) - Y(y1), fill: blue, opacity: .06 + .34 * count / max });
      }));
    }
    for (const o of result.obstacles) {
      const label = `Obstacle ${o.id}${projected}`, style = { group: "obstacle", fill: ink, opacity: .35, stroke: ink, strokeWidth: unit };
      if (o.kind === "ball") { ball(V.id("obstacle", o.id), label, o.center, o.radius, style); continue; }
      const x0 = Math.max(bx[0], o.min[0]), x1 = Math.min(bx[1], o.max[0]);
      const y0 = Math.max(by[0], o.min[1]), y1 = Math.min(by[1], o.max[1]);
      if (x0 <= x1 && y0 <= y1) marks.push({ kind: "rect", id: V.id("obstacle", o.id), label,
        x: X(x0), y: Y(y1), width: X(x1) - X(x0), height: Y(y0) - Y(y1), ...style });
    }
    ball(V.id("goal"), `Goal region: center ${result.goal.center.map(fmt).join(", ")}, radius ${result.goal.radius}${projected}`,
      result.goal.center, result.goal.radius, { group: "goal", fill: "#009e73", opacity: .18, stroke: "#009e73", strokeWidth: 1.5 * unit });
    if (config.showRejected ?? true) {
      result.rejected.slice(-300).forEach((r, i) => marks.push({ kind: "line", id: V.id("rejected", result.rejected.length - Math.min(300, result.rejected.length) + i),
        group: "rejected", label: `Rejected ${r.kind} edge at iteration ${r.step}: ${r.source} to ${r.target ?? "candidate"} is blocked`,
        x1: X(r.from[0]), y1: Y(r.from[1]), x2: X(r.to[0]), y2: Y(r.to[1]), stroke: "#cc79a7",
        strokeWidth: unit, dash: "3 3", opacity: .8 }));
    }
    const latest = new Map(result.rewires.map(r => [r.nodeId, r]));
    const position = new Map(nodes.map(node => [node.id, node.position]));
    const tree = algorithm === "rrg" ? new Set(nodes.filter(node => node.parent).map(node => `edge:${node.parent}:${node.id}`)) : null;
    let extra = 0;
    for (const e of edges) {
      const a = position.get(e.source), b = position.get(e.target);
      const rewired = algorithm === "rrg" ? null : latest.get(e.target);
      const onTree = algorithm !== "rrg" || tree.has(e.id) || tree.has(`edge:${e.target}:${e.source}`);
      if (!onTree && ++extra > 3000) continue;
      marks.push({ kind: "line", id: V.id("edge", algorithm === "rrg" ? e.id : e.target), group: rewired ? "rewired" : onTree ? "tree" : "graph",
        ...(algorithm === "rrg" ? {} : { topology: e.source }),
        label: `${e.source} to ${e.target}: length ${fmt(e.cost)}${rewired ? `, rewired from ${rewired.fromParent} to ${rewired.toParent}` : ""}`,
        x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), stroke: rewired ? "#d55e00" : ink,
        strokeWidth: (rewired ? 1.8 : 1) * unit, opacity: rewired ? 1 : .45 });
    }
    if (result.bestPath.length > 1) marks.push({ kind: "polyline", id: V.id("best-path"), group: "best-path",
      label: `Best path: ${result.bestPath.join(", ")}, cost ${fmt(result.bestCost)}`, fill: "none", stroke: blue,
      strokeWidth: 3.5 * unit, points: result.bestPath.map(id => screen(position.get(id))) });
    for (const node of nodes) {
      const root = node.id === "n0";
      marks.push({ kind: "circle", id: V.id("node", node.id), group: root ? "start" : node.inGoal ? "goal-node" : "node",
        label: `${root ? "Start " : ""}${node.id} at ${node.position.map(fmt).join(", ")}, cost ${fmt(node.cost)}${node.inGoal ? ", in goal" : ""}`,
        x: X(node.position[0]), y: Y(node.position[1]), r: (root ? 5 : node.inGoal ? 3.2 : 2) * unit,
        fill: root ? orange : node.inGoal ? "#009e73" : ink, stroke: root ? ink : "none", strokeWidth: unit });
    }
    const name3 = { "rrt*": "RRT*", rrt: "RRT", rrg: "RRG" }[algorithm];
    const found = result.bestCost === null ? "no goal path yet" : `best cost ${fmt(result.bestCost)}`;
    text(scene, "key", `${name3}: ${nodes.length} nodes, ${result.rewires.length} rewires, ${found}`, .05 * width, .05 * height, "start", 70, 13 * unit);
    const summary = `${name3} search in ${d}D${projected}: ${result.parameters.iterations} iterations, ${nodes.length} vertices, ` +
      `${result.obstacles.length} obstacles, ${result.rewires.length} parent changes, ${result.stats.rejectedEdges} rejected edges; ${found}` +
      (result.bestPath.length ? ` along ${result.bestPath.length} vertices.` : ".") +
      " Positions are geometric; blue is the current best path, orange lines are rewired edges, dashed pink lines are rejected edges.";
    return { width, height, marks, view: /** @type {const} */ ("search"), search: result, summary };
  }

  // ---- Belief-space and POMDP primitives (Kurniawati, Hsu and Lee, RSS 2008) ----
  const defaultVertices = /** @type {CracktroViz.Point[]} */ ([[320, 44], [96, 356], [544, 356]]);
  const entropyOf = b => {
    let h = 0;
    for (const p of b) if (p > 0) h -= p * Math.log2(p);
    return Math.min(Math.max(0, h), Math.log2(b.length));
  };

  function readBelief(belief, n, what = "belief") {
    const raw = Array.from(list(belief, what, n, n), v => finite(v, what));
    if (raw.some(v => v < -1e-9)) throw new RangeError(`${what} entries must be nonnegative`);
    if (Math.abs(raw.reduce((s, v) => s + v, 0) - 1) > 1e-6) throw new RangeError(`${what} must sum to 1`);
    const clamped = raw.map(v => v > 0 ? v : 0);
    const sum = clamped.reduce((s, v) => s + v, 0);
    return clamped.map(v => v / sum);
  }

  function triangle(vertices = defaultVertices) {
    const [a, b, c] = Array.from(list(vertices, "vertices", 3, 3), v => point(v, 2, "vertex"));
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!(Math.abs(cross) > 1e-9 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - a[0], c[1] - a[1])))
      throw new RangeError("Simplex vertices must not be collinear");
    return [a, b, c];
  }

  /** Barycentric projection of a normalized 3-state belief and its Shannon entropy in bits. */
  function simplexProject(belief, vertices) {
    const b = readBelief(belief, 3);
    const [a, p, q] = triangle(vertices);
    return { belief: b, point: /** @type {CracktroViz.Point} */ ([clean(b[0] * a[0] + b[1] * p[0] + b[2] * q[0]),
      clean(b[0] * a[1] + b[1] * p[1] + b[2] * q[1])]), entropy: entropyOf(b) };
  }

  /** Barycentric coordinates of a plane point; `inside` allows 1e-9 slack. */
  function simplexInvert(pointValue, vertices) {
    const [x, y] = point(pointValue, 2, "point");
    const [a, b, c] = triangle(vertices);
    const det = (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1]);
    const l0 = ((x - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (y - c[1])) / det;
    const l1 = ((a[0] - c[0]) * (y - c[1]) - (x - c[0]) * (a[1] - c[1])) / det;
    const belief = [clean(l0), clean(l1), clean(1 - l0 - l1)];
    const inside = belief.every(v => v >= -1e-9);
    return { belief, inside, entropy: inside ? entropyOf(readBelief(belief.map(v => Math.max(0, v)).map((v, _, all) =>
      v / all.reduce((s, w) => s + w, 0)), 3)) : null };
  }

  function readModel(model, needRewards = false) {
    if (!model || typeof model !== "object") throw new TypeError("Expected a POMDP model");
    const names = (items, key, max, min) => {
      const out = Array.from(list(items, key, max, min), name);
      if (new Set(out).size !== out.length) throw new TypeError(`Duplicate ${key}`);
      return out;
    };
    const states = names(model.states, "states", 16, 2), actions = names(model.actions, "actions", 16, 1);
    const observations = names(model.observations, "observations", 16, 1);
    const n = states.length, k = observations.length;
    const row = (values, size, what) => {
      const r = Array.from(list(values, what, size, size), v => finite(v, what));
      if (r.some(v => v < 0)) throw new RangeError(`${what} must be nonnegative`);
      if (Math.abs(r.reduce((s, v) => s + v, 0) - 1) > 1e-6) throw new RangeError(`${what} must sum to 1`);
      return r;
    };
    const table = (source, key, cols) => actions.map(a => {
      if (!source || typeof source !== "object" || !Object.hasOwn(source, a)) throw new TypeError(`${key} lacks action ${a}`);
      return Array.from(list(source[a], `${key}.${a}`, n, n), (r, i) => row(r, cols, `${key}.${a}[${i}]`));
    });
    const T = table(model.transitions, "transitions", n), Z = table(model.observationProbs, "observationProbs", k);
    const R = model.rewards === undefined ? null : actions.map(a => {
      if (!Object.hasOwn(model.rewards, a)) throw new TypeError(`rewards lack action ${a}`);
      return Array.from(list(model.rewards[a], `rewards.${a}`, n, n), v => finite(v, "reward"));
    });
    if (needRewards && !R) throw new TypeError("This operation needs model rewards");
    const discount = model.discount === undefined ? undefined : finite(model.discount, "discount");
    if (discount !== undefined && (discount < 0 || discount >= 1)) throw new RangeError("discount must be in [0, 1)");
    return { states, actions, observations, T, Z, R, discount };
  }

  function observe(m, b, ai, oi) {
    const n = b.length, predicted = new Array(n).fill(0);
    for (let s = 0; s < n; s++) if (b[s]) for (let t = 0; t < n; t++) predicted[t] += b[s] * m.T[ai][s][t];
    let p = 0;
    const joint = predicted.map((q, t) => { const v = q * m.Z[ai][t][oi]; p += v; return v; });
    return p > 1e-15 ? { p, predicted, next: joint.map(v => v / p) } : { p: 0, predicted, next: null };
  }

  /** Exact Bayes filter step: b'(s') = Z(a, s', o) sum_s T(s, a, s') b(s) / p(o | b, a). */
  function beliefUpdate(model, belief, action, observation, hiddenState) {
    const m = readModel(model);
    const prior = readBelief(belief, m.states.length);
    const ai = m.actions.indexOf(action), oi = m.observations.indexOf(observation);
    if (ai < 0) throw new TypeError(`Unknown action ${action}`);
    if (oi < 0) throw new TypeError(`Unknown observation ${observation}`);
    if (hiddenState !== undefined && hiddenState !== null && !m.states.includes(hiddenState))
      throw new TypeError(`Unknown hidden state ${hiddenState}`);
    const { p, predicted, next } = observe(m, prior, ai, oi);
    return {
      hiddenState: hiddenState ?? null, action, observation, observationProb: p, prior, predictedStateProb: predicted,
      posterior: next, impossible: next === null, entropyBefore: entropyOf(prior),
      entropyAfter: next ? entropyOf(next) : null,
      expectedImmediateReward: m.R ? dot(prior, m.R[ai]) : null,
    };
  }

  function readBoundsSet(config, n) {
    const ids = new Set();
    const alphas = Array.from(list(config.alphas, "alphas", 2048), a => {
      const id = name(a?.id);
      if (ids.has(id)) throw new TypeError(`Duplicate alpha id: ${id}`);
      ids.add(id);
      return { id, action: name(a.action), values: Array.from(list(a.values, "alpha values", n, n), v => finite(v, "alpha value")) };
    });
    const corners = Array.from(list(config.corners, "corners", n, n), v => finite(v, "corner value"));
    const upperIds = new Set();
    const points = config.upperPoints === undefined ? [] : Array.from(list(config.upperPoints, "upperPoints", 2048, 0), (u, i) => {
      const id = u?.id === undefined ? `upper:${i}` : name(u.id);
      if (upperIds.has(id)) throw new TypeError(`Duplicate upper point id: ${id}`);
      upperIds.add(id);
      const belief = readBelief(u.belief, n, "upper point belief");
      return { id, belief, value: finite(u.value, "upper point value"), base: dot(belief, corners) };
    });
    return { alphas, corners, points };
  }

  /**
   * Bound evaluator over mutable alpha-plane and upper-point arrays.
   * Lower: max_alpha alpha.b. Upper: sawtooth min(b.corners, b.corners + phi (u_k - b_k.corners)), phi = min_{b_k(i) > 0} b(i) / b_k(i).
   */
  function evaluator({ corners, alphas, points, model, discount, actionBounds, actionNames }) {
    const lower = b => {
      let value = -Infinity, alpha = null;
      for (const a of alphas) { const v = dot(a.values, b); if (v > value) { value = v; alpha = a; } }
      return { value, alpha };
    };
    const upper = b => {
      const base = dot(b, corners);
      let u = base;
      for (const p of points) {
        let phi = Infinity;
        for (let i = 0; i < b.length; i++) if (p.belief[i] > 0) phi = Math.min(phi, b[i] / p.belief[i]);
        const v = base + phi * (p.value - p.base);
        if (v < u) u = v;
      }
      return u;
    };
    function assess(b) {
      const lo = lower(b), up = upper(b);
      const rows = actionNames.map((action, ai) => {
        let low = null, high = up, branches = null;
        for (const a of alphas) if (a.action === action) { const v = dot(a.values, b); if (low === null || v > low) low = v; }
        if (model) {
          branches = model.observations.map((observation, oi) => {
            const { p, next } = observe(model, b, ai, oi);
            if (!next) return { observation, probability: 0, nextBelief: null, lower: 0, upper: 0, gap: 0 };
            const l = lower(next).value, u = upper(next);
            return { observation, probability: p, nextBelief: next, lower: l, upper: u, gap: Math.max(0, u - l) };
          });
          let ql = dot(b, model.R[ai]), qu = ql;
          for (const o of branches) { ql += discount * o.probability * o.lower; qu += discount * o.probability * o.upper; }
          low = low === null ? ql : Math.max(low, ql);
          high = Math.min(high, qu);
        }
        if (actionBounds && Object.hasOwn(actionBounds, action)) {
          low = actionBounds[action].lower;
          high = actionBounds[action].upper;
        }
        return { action, lower: low, upper: high, prunedBy: null, branches };
      });
      // SARSOP prunes only strictly dominated branches: Q_U(b, a) < Q_L(b, a') - 1e-12.
      for (const row of rows) {
        let by = null;
        for (const other of rows) {
          if (other === row || other.lower === null || !(row.upper < other.lower - 1e-12)) continue;
          if (by === null || other.lower > by.lower) by = other;
        }
        row.prunedBy = by?.action ?? null;
      }
      let optimistic = rows[0];
      for (const row of rows) if (row.upper > optimistic.upper) optimistic = row;
      return { lower: lo.value, upper: up, alpha: lo.alpha, rows, optimistic: optimistic.action };
    }
    return { lower, upper, assess };
  }

  function readActionBounds(bounds) {
    if (bounds === undefined) return undefined;
    if (!bounds || typeof bounds !== "object") throw new TypeError("actionBounds must be an object");
    for (const [action, { lower, upper }] of Object.entries(bounds)) {
      name(action);
      if (finite(lower, "action lower bound") > finite(upper, "action upper bound") + 1e-9)
        throw new RangeError(`Action ${action} lower bound exceeds its upper bound`);
    }
    return bounds;
  }

  const publicRows = rows => rows.map(({ action, lower, upper, prunedBy }) => ({ action, lower, upper, prunedBy }));

  /** Lower and upper value bounds, per-action pruning and observation priorities at one belief. */
  function beliefBounds(config) {
    if (!config || typeof config !== "object") throw new TypeError("Expected a belief bounds configuration");
    const n = list(config.corners, "corners", 16, 2).length;
    const set = readBoundsSet(config, n);
    const model = config.model === undefined ? null : readModel(config.model, true);
    if (model && model.states.length !== n) throw new RangeError("Model states must match the belief length");
    const discount = config.discount ?? model?.discount;
    if (model && discount === undefined) throw new TypeError("Backed-up bounds need a discount");
    if (discount !== undefined && !(finite(discount, "discount") >= 0 && discount < 1)) throw new RangeError("discount must be in [0, 1)");
    const actionBounds = readActionBounds(config.actionBounds);
    const actionNames = model ? model.actions : [...new Set([...set.alphas.map(a => a.action), ...Object.keys(actionBounds ?? {})])];
    const ev = evaluator({ ...set, model, discount, actionBounds, actionNames });
    const belief = readBelief(config.belief, n);
    const assessment = ev.assess(belief);
    const gap = Math.max(0, assessment.upper - assessment.lower);
    let consistent = assessment.lower <= assessment.upper + 1e-9;
    let observations = null;
    if (model) {
      const action = config.action ?? assessment.optimistic;
      const row = assessment.rows[actionNames.indexOf(action)];
      if (!row) throw new TypeError(`Unknown action ${action}`);
      observations = row.branches.map(o => ({ observation: o.observation, probability: o.probability,
        nextBelief: o.nextBelief, gap: o.gap, weightedGap: o.probability * o.gap }));
    }
    let policyGrid = null;
    if (config.resolution !== undefined) {
      const R = V.integer(config.resolution, "resolution", 4, 40);
      if (n !== 2 && n !== 3) throw new RangeError("policyGrid supports two or three states");
      const vertices = n === 3 ? triangle(config.vertices) : null;
      const lattice = [];
      if (n === 2) for (let i = 0; i <= R; i++) lattice.push([1 - i / R, i / R]);
      else for (let i = 0; i <= R; i++) for (let j = 0; j <= R - i; j++) lattice.push([i / R, j / R, (R - i - j) / R]);
      const counts = new Map(actionNames.map(a => [a, 0]));
      const points = lattice.map(b => {
        const a = ev.assess(b);
        consistent &&= a.lower <= a.upper + 1e-9;
        counts.set(a.alpha.action, (counts.get(a.alpha.action) ?? 0) + 1);
        return { belief: round(b), ...(vertices ? { point: /** @type {CracktroViz.Point} */ ([
          clean(b[0] * vertices[0][0] + b[1] * vertices[1][0] + b[2] * vertices[2][0]),
          clean(b[0] * vertices[0][1] + b[1] * vertices[1][1] + b[2] * vertices[2][1])]) } : {}),
          lowerBound: a.lower, upperBound: a.upper, gap: Math.max(0, a.upper - a.lower), bestAlphaId: a.alpha.id,
          policyAction: a.alpha.action, optimisticAction: a.optimistic,
          prunedActions: a.rows.filter(r => r.prunedBy !== null).map(r => r.action) };
      });
      policyGrid = { resolution: R, points, regions: [...counts].map(([action, count]) => ({ action, count })),
        maxGap: Math.max(...points.map(p => p.gap)) };
    }
    return {
      belief, entropy: entropyOf(belief), lowerBound: assessment.lower, upperBound: assessment.upper, gap, consistent,
      bestAlphaId: assessment.alpha.id, policyAction: assessment.alpha.action, optimisticAction: assessment.optimistic,
      actions: publicRows(assessment.rows), observations, policyGrid,
    };
  }

  function recordedSearch(config) {
    const precision = finite(config.precision ?? .001, "precision");
    if (precision < 0) throw new RangeError("precision must be nonnegative");
    let best = Infinity, previous = -Infinity;
    const raw = Array.from(list(config.recorded, "recorded", 10000), (r, i) => {
      const time = finite(r?.time, "time"), lowerBound = finite(r.lowerBound, "lowerBound"), upperBound = finite(r.upperBound, "upperBound");
      if (time < 0 || time < previous) throw new RangeError("Recorded times must be nonnegative and nondecreasing");
      previous = time;
      if (lowerBound > upperBound + 1e-9) throw new RangeError(`Recorded row ${i}: lowerBound exceeds upperBound`);
      const gap = Math.max(0, upperBound - lowerBound);
      const row = { step: r.step === undefined ? i : V.integer(r.step, "step", 0, Number.MAX_SAFE_INTEGER), time,
        kind: i === 0 ? "initial" : gap < best - 1e-12 ? "improvement" : "step", lowerBound, upperBound, gap };
      for (const key of ["alphas", "beliefs", "trials", "backups"])
        if (r[key] !== undefined) row[key] = V.integer(r[key], key, 0, Number.MAX_SAFE_INTEGER);
      best = Math.min(best, gap);
      return row;
    });
    raw.at(-1).kind = raw.length === 1 ? "initial" : "convergence";
    const maxMilestones = V.integer(config.maxMilestones ?? 12, "maxMilestones", 2, 64);
    const initialGap = raw[0].gap, finalGap = raw.at(-1).gap;
    return { kind: /** @type {const} */ ("recorded"), rows: raw, initialGap, finalGap, gapReduction: initialGap - finalGap,
      precision, converged: finalGap <= precision, milestones: V.milestones(raw, { maxStates: maxMilestones, goal: "min" }) };
  }

  const NOTE = "Illustrative forward belief search with point-based backups and a sawtooth upper bound. " +
    "It does not implement SARSOP's successively approximated reachable space, entropy-binning predictor or clustering.";

  function modelSearch(config) {
    const m = readModel(config.model, true);
    if (m.discount === undefined) throw new TypeError("A model search needs a discount");
    const gamma = m.discount, n = m.states.length;
    const root = readBelief(config.initialBelief, n, "initialBelief");
    const maxDepth = V.integer(config.maxDepth ?? 3, "maxDepth", 1, 6);
    const steps = V.integer(config.steps ?? 12, "steps", 1, 100);
    const precision = finite(config.precision ?? .01, "precision");
    if (precision < 0) throw new RangeError("precision must be nonnegative");
    const maxMilestones = V.integer(config.maxMilestones ?? 12, "maxMilestones", 2, 64);
    const flat = m.R.flat(), rMin = Math.min(...flat), rMax = Math.max(...flat);
    // Blind policies rise from a valid floor to their fixed point; MDP values fall from a valid ceiling.
    const alphas = m.actions.map((action, ai) => {
      let v = new Array(n).fill(rMin / (1 - gamma));
      for (let k = 0; k < 1000; k++) {
        const next = v.map((_, s) => m.R[ai][s] + gamma * dot(m.T[ai][s], v));
        const delta = Math.max(...next.map((x, s) => Math.abs(x - v[s])));
        v = next;
        if (delta < 1e-12) break;
      }
      return { id: `alpha:${ai}`, action, values: v, step: 0 };
    });
    let mdp = new Array(n).fill(rMax / (1 - gamma));
    for (let k = 0; k < 1000; k++) {
      const next = mdp.map((_, s) => Math.max(...m.actions.map((__, ai) => m.R[ai][s] + gamma * dot(m.T[ai][s], mdp))));
      const delta = Math.max(...next.map((x, s) => Math.abs(x - mdp[s])));
      mdp = next;
      if (delta < 1e-12) break;
    }
    const points = [];
    const ev = evaluator({ corners: mdp, alphas, points, model: m, discount: gamma, actionNames: m.actions });
    const nodes = [], byKey = new Map(), edges = new Map();
    const key = b => b.map(v => Math.round(v * 1e9)).join(",");
    const reach = (b, depth, from, action, observation, probability) => {
      const k = key(b);
      let node = byKey.get(k);
      if (!node) {
        node = { id: `b${nodes.length}`, belief: b, depth, parent: from?.id ?? null, action: action ?? null,
          observation: observation ?? null, probability: probability ?? 1, reachable: true, explored: false };
        byKey.set(k, node);
        nodes.push(node);
        node.fresh = true;
      }
      return node;
    };
    const rootNode = reach(root, 0);
    const rows = [], seenPrune = new Set();
    const snap = (step, kind, extra) => {
      const lowerBound = ev.lower(root).value, upperBound = ev.upper(root);
      rows.push({ step, kind, lowerBound, upperBound, gap: Math.max(0, upperBound - lowerBound), alphas: alphas.length,
        beliefs: nodes.length, ...extra });
    };
    snap(0, "initial", { path: [rootNode.id], actions: [], observations: [] });
    let truncated = false;
    const backup = b => {
      const a = ev.assess(b);
      const candidates = m.actions.map((action, ai) => {
        const values = new Array(n).fill(0);
        for (let s = 0; s < n; s++) values[s] = m.R[ai][s];
        m.observations.forEach((_, oi) => {
          const { next } = observe(m, b, ai, oi);
          const best = next ? ev.lower(next).alpha : alphas[0];
          for (let s = 0; s < n; s++) for (let t = 0; t < n; t++)
            values[s] += gamma * m.T[ai][s][t] * m.Z[ai][t][oi] * best.values[t];
        });
        return { action, values, value: dot(values, b) };
      });
      const best = candidates.reduce((p, c) => c.value > p.value ? c : p);
      return { best, upper: Math.min(a.upper, Math.max(...a.rows.map(r => r.upper))), previousUpper: a.upper };
    };
    for (let step = 1; step <= steps && !truncated; step++) {
      const path = [], trail = [], freshBefore = nodes.filter(x => x.fresh).length;
      let node = rootNode, depth = 0, pruned = false;
      const before = rows.at(-1).gap;
      for (;;) {
        node.explored = true;
        const a = ev.assess(node.belief);
        a.rows.forEach((row, ai) => {
          row.branches.forEach((o, oi) => {
            if (!o.nextBelief) return;
            const child = reach(o.nextBelief, depth + 1, node, row.action, o.observation, o.probability);
            const id = `edge:${node.id}:${row.action}:${o.observation}`;
            if (!edges.has(id)) edges.set(id, { id, source: node.id, target: child.id, action: row.action, observation: o.observation, probability: o.probability });
            void ai; void oi;
          });
          if (row.prunedBy !== null && !seenPrune.has(`${node.id}:${row.action}`)) { seenPrune.add(`${node.id}:${row.action}`); pruned = true; }
        });
        path.push(node);
        const gap = Math.max(0, a.upper - a.lower);
        const threshold = depth === 0 ? precision : gamma > 0 ? precision * gamma ** -depth : Infinity;
        if (depth >= maxDepth || gap <= threshold) break;
        const row = a.rows[m.actions.indexOf(a.optimistic)];
        let pick = null;
        for (const o of row.branches) if (o.probability * o.gap > (pick ? pick.probability * pick.gap : 1e-15)) pick = o;
        if (!pick) break;
        trail.push([a.optimistic, pick.observation]);
        node = byKey.get(key(pick.nextBelief));
        depth++;
      }
      for (const visited of path.reverse()) {
        const { best, upper, previousUpper } = backup(visited.belief);
        if (!alphas.some(x => x.action === best.action && x.values.every((v, i) => Math.abs(v - best.values[i]) < 1e-12)))
          alphas.push({ id: `alpha:${alphas.length}`, action: best.action, values: best.values, step });
        if (upper < previousUpper - 1e-12)
          points.push({ id: `upper:${points.length}`, belief: visited.belief, value: upper, base: dot(visited.belief, mdp), step });
      }
      path.reverse();
      const fresh = nodes.filter(x => x.fresh).length - freshBefore;
      for (const x of nodes) x.fresh = false;
      snap(step, pruned ? "prune" : fresh ? "discovery" : "improvement", { path: path.map(x => x.id),
        actions: trail.map(t => t[0]), observations: trail.map(t => t[1]) });
      if (rows.at(-1).gap >= before - 1e-12 && !pruned && !fresh) rows.at(-1).kind = "step";
      if (rows.at(-1).gap <= precision) break;
      if (nodes.length > 2000) truncated = true;
    }
    if (rows.length > 1) rows.at(-1).kind = "convergence";
    const beliefs = nodes.map(node => {
      const a = ev.assess(node.belief);
      const { fresh: _, ...rest } = node;
      return { ...rest, belief: round(node.belief), lowerBound: a.lower, upperBound: a.upper,
        gap: Math.max(0, a.upper - a.lower), entropy: entropyOf(node.belief), policyAction: a.alpha.action,
        optimisticAction: a.optimistic,
        prunedActions: node.explored ? a.rows.filter(r => r.prunedBy !== null).map(r => ({ action: r.action, prunedBy: r.prunedBy })) : [] };
    });
    const last = rows.at(-1);
    return {
      kind: /** @type {const} */ ("illustrative-point-based"), implementsSarsop: false, note: NOTE, discount: gamma,
      precision, maxDepth, rows, beliefs, edges: [...edges.values()],
      alphas: alphas.map(({ id, action, values, step }) => ({ id, action, values, step })),
      upperPoints: points.map(({ id, belief, value, step }) => ({ id, belief: round(belief), value, step })),
      initialGap: rows[0].gap, finalGap: last.gap, converged: last.gap <= precision, truncated,
      milestones: V.milestones(rows, { maxStates: maxMilestones, goal: "min" }),
    };
  }

  /** Recorded solver rows, or an illustrative point-based belief search over a POMDP model. */
  function beliefSearch(config) {
    if (!config || typeof config !== "object") throw new TypeError("Expected a belief search configuration");
    if (config.recorded !== undefined && config.model !== undefined) throw new TypeError("Choose recorded rows or a model");
    if (config.recorded !== undefined) return recordedSearch(config);
    if (config.model !== undefined) return modelSearch(config);
    throw new TypeError("Expected recorded rows or a model");
  }

  function simplexScene(config) {
    const { width, height } = V.size(config);
    const scene = { width, height, marks: [], unit: Math.min(width / 640, height / 400) };
    const { unit, marks } = scene;
    const cfg = config.simplex;
    if (!cfg || typeof cfg !== "object") throw new TypeError("simplex must be an object");
    if (cfg.search !== undefined && cfg.search?.model?.states?.length !== 3) throw new RangeError("A simplex search needs a model with exactly three states");
    const search = cfg.search === undefined ? null : beliefSearch(cfg.search);
    if (search && search.kind !== "illustrative-point-based") throw new TypeError("simplex.search needs a model");
    const modelStates = (cfg.bounds?.model ?? cfg.search?.model)?.states;
    const states = Array.from(list(cfg.states ?? modelStates ?? ["s0", "s1", "s2"], "states", 3, 3), name);
    const s = Math.min(width / 640, height / 400), ox = (width - 640 * s) / 2, oy = (height - 400 * s) / 2;
    const vertices = cfg.vertices ?? defaultVertices.map(([x, y]) => [ox + x * s, oy + y * s]);
    const project = b => simplexProject(b, vertices).point;
    const hidden = cfg.hiddenState === undefined ? -1 : typeof cfg.hiddenState === "number" ? cfg.hiddenState : states.indexOf(cfg.hiddenState);
    if (cfg.hiddenState !== undefined && !(Number.isInteger(hidden) && hidden >= 0 && hidden < 3)) throw new TypeError("Unknown hiddenState");
    const tri = triangle(vertices);
    marks.push({ kind: "polygon", id: V.id("simplex"), group: "simplex", label: `Belief simplex over ${states.join(", ")}`,
      points: tri, stroke: ink, strokeWidth: 1.5 * unit, fill: "none" });
    let bounds = null, summary = `Belief simplex over ${states.join(", ")}: a position is a belief distribution, not the hidden state.`;
    if (cfg.bounds) {
      bounds = beliefBounds({ ...cfg.bounds, belief: cfg.bounds.belief ?? cfg.belief ?? [1 / 3, 1 / 3, 1 / 3],
        resolution: cfg.bounds.resolution ?? 12, vertices });
      const colors = new Map(bounds.policyGrid.regions.map((r, i) => [r.action, palette[i % palette.length]]));
      bounds.policyGrid.points.forEach((p, i) => marks.push({ kind: "circle", id: V.id("policy", i), group: "policy",
        label: `Belief ${p.belief.map(fmt).join(", ")}: policy ${p.policyAction}, lower ${fmt(p.lowerBound)}, upper ${fmt(p.upperBound)}, gap ${fmt(p.gap)}`,
        x: p.point[0], y: p.point[1], r: (2 + 3 * (bounds.policyGrid.maxGap ? p.gap / bounds.policyGrid.maxGap : 0)) * unit,
        fill: colors.get(p.policyAction), opacity: .75 }));
      [...colors].slice(0, 8).forEach(([action, color], i) => {
        marks.push({ kind: "circle", id: V.id("legend", action), group: "legend", label: `Policy action ${action}`,
          x: .04 * width + 4 * unit, y: .1 * height + i * .06 * height, r: 4 * unit, fill: color });
        text(scene, V.id("legend", action), action, .04 * width + 14 * unit, .1 * height + i * .06 * height, "start", 18, 12 * unit);
      });
      summary += ` Dot color is the policy action (highest lower-bound alpha plane); dot size is the value-bound gap.`;
    }
    if (search) {
      const at = new Map(search.beliefs.map(b => [b.id, project(b.belief)]));
      for (const e of search.edges) {
        const a = at.get(e.source), b = at.get(e.target);
        if (a[0] === b[0] && a[1] === b[1]) continue;
        marks.push({ kind: "line", id: V.id("branch", e.id), group: "branches",
          label: `${e.source} to ${e.target}: action ${e.action}, observation ${e.observation}, probability ${fmt(e.probability)}`,
          x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: ink, strokeWidth: unit, opacity: .3 });
      }
      for (const b of search.beliefs) {
        const [x, y] = at.get(b.id);
        marks.push({ kind: "circle", id: V.id("belief", b.id), group: b.explored ? "explored" : "reachable",
          label: `${b.explored ? "Explored" : "Reachable"} belief ${b.id}: ${b.belief.map(fmt).join(", ")}, bound gap ${fmt(b.gap)}`,
          x, y, r: (b.explored ? 4.5 : 3) * unit, fill: b.explored ? ink : "none", stroke: ink, strokeWidth: unit });
      }
      const explored = search.beliefs.filter(b => b.explored).length;
      summary += ` ${search.kind} search: ${search.beliefs.length} reachable beliefs (hollow), ${explored} explored (filled); ` +
        `bound gap ${fmt(search.initialGap)} to ${fmt(search.finalGap)}. Not the full SARSOP algorithm.`;
    }
    if (cfg.trajectory !== undefined) {
      const path = Array.from(list(cfg.trajectory, "trajectory", 256), b => simplexProject(b, vertices).point);
      if (path.length > 1) marks.push({ kind: "polyline", id: V.id("trajectory"), group: "trajectory", label: "Belief trajectory",
        points: path, fill: "none", stroke: orange, strokeWidth: 3 * unit });
      path.forEach(([x, y], i) => marks.push({ kind: "circle", id: V.id("iterate", i), group: "trajectory",
        label: `Belief ${i}`, x, y, r: (i === 0 || i === path.length - 1 ? 6 : 3) * unit, fill: orange, stroke: ink, strokeWidth: unit }));
      summary += ` Belief trajectory of ${path.length} updates.`;
    }
    if (cfg.belief !== undefined) {
      const { point: [x, y], entropy } = simplexProject(cfg.belief, vertices);
      const r = 7 * unit;
      marks.push({ kind: "polygon", id: V.id("belief"), group: "belief", label: `Current belief, entropy ${fmt(entropy)} bits`,
        points: [[x, y - r], [x + r, y], [x, y + r], [x - r, y]], fill: blue, stroke: ink, strokeWidth: unit });
      summary += ` Current belief entropy ${fmt(entropy)} bits.`;
    }
    const outward = [[0, -20], [0, 20], [0, 20]];
    tri.forEach(([x, y], i) => {
      text(scene, V.id("vertex", i), states[i], x, y + outward[i][1] * unit, "middle", 24, 14 * unit);
      if (i === hidden) marks.push({ kind: "circle", id: V.id("hidden", i), group: "hidden", label: `Hidden true state ${states[i]}`,
        x, y, r: 8 * unit, fill: "none", stroke: "#d55e00", strokeWidth: 2.5 * unit });
    });
    if (hidden >= 0) summary += ` Ring: hidden true state ${states[hidden]} (the belief is separate).`;
    return { width, height, marks, view: /** @type {const} */ ("simplex"), states, bounds, search, summary };
  }

  /** @param {Decision.Config} config */
  function layout(config) {
    if (config.search !== undefined || config.simplex !== undefined) {
      if (config.search !== undefined && config.simplex !== undefined) throw new TypeError("Choose one of search or simplex");
      for (const key of ["points", "surface", "state", "factors", "baseline", "trajectory", "goals", "threshold",
        "xDomain", "yDomain", "xLabel", "yLabel"])
        if (config[key] !== undefined) throw new TypeError(`Do not mix ${key} with search or simplex`);
      return config.search !== undefined ? searchScene(config) : simplexScene(config);
    }
    const { width, height } = V.size(config);
    const scene = { width, height, marks: [], unit: Math.min(width / 640, height / 400) };
    const { points, surface, state, factors, baseline, trajectory: path, goals, threshold } = config;
    if ([points, surface, state, factors].filter(v => v !== undefined).length > 1)
      throw new TypeError("Choose one of points, surface, state or factors");
    const xDomain = config.xDomain === undefined ? undefined : domain(config.xDomain, "xDomain");
    const yDomain = config.yDomain === undefined ? undefined : domain(config.yDomain, "yDomain");
    const input = state === undefined ? { points, surface } : fromState(state, xDomain, yDomain);
    const xLabel = config.xLabel === undefined ? input.xLabel ?? "x" : name(config.xLabel);
    const yLabel = config.yLabel === undefined ? input.yLabel ?? "y" : name(config.yLabel);
    const plane = { xLabel, yLabel, xDomain, yDomain };
    let result;
    if (baseline !== undefined || factors !== undefined) {
      if (input.points !== undefined || input.surface !== undefined || goals !== undefined || path !== undefined ||
          threshold !== undefined || xDomain || yDomain || config.yLabel !== undefined)
        throw new TypeError("Sensitivity requires factors, baseline and optional xLabel only");
      result = tornado(scene, { factors, baseline, xLabel: config.xLabel });
    } else if (input.points !== undefined) {
      if (threshold !== undefined || path !== undefined) throw new TypeError("Do not mix options with a surface or trajectory");
      result = pareto(scene, { ...plane, points: input.points, goals });
    } else {
      if (goals !== undefined) throw new TypeError("Only Pareto points have goals");
      result = landscape(scene, { ...plane, surface: input.surface, threshold, trajectory: path });
    }
    if (input.source) result.summary += ` ${input.source}`;
    return { width, height, marks: scene.marks, ...result };
  }

  const api = { layout, spatialSearch, simplexProject, simplexInvert, beliefUpdate, beliefBounds, beliefSearch };
  return api;
})();

export default engine;
