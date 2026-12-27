// Two-objective decisions, sampled responses and one-way sensitivity. See visualizations/decision.md.
/** @import * as Decision from "./viz-decision.js" */
(() => {
  "use strict";
  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const Plot = typeof module === "object" && module.exports ? require("./viz-plot.js") : vizModules.plot;
  const Contours = typeof module === "object" && module.exports ? require("./viz-contours.js") : vizModules.contours;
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

  /** @param {Decision.Config} config */
  function layout(config) {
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

  const api = { layout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.decision = api;
})();
