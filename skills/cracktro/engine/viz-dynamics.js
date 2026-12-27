/// <reference path="./phase.d.ts" />
// Autonomous planar systems and recorded stock histories. See visualizations/dynamics.md.
/** @import * as DynamicsLayout from "./viz-dynamics.js" */
(() => {
  "use strict";
  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const Plot = typeof module === "object" && module.exports ? require("./viz-plot.js") : vizModules.plot;
  const Contours = typeof module === "object" && module.exports ? require("./viz-contours.js") : vizModules.contours;

  if (typeof module === "object" && "require" in module && typeof module.require === "function") {
    module.require("./phase.js");
    module.require("./phase-models.js");
    module.require("./phase-analysis.js");
  }
  // Private worker primitives are not part of the page's phase API.
  const D = /** @type {CracktroPhase.API & { numeric: {
   * parameters(model: CracktroPhase.Model, overrides: CracktroPhase.Parameters): CracktroPhase.Parameters;
   * rk4(rate: (t: number, x: number[]) => number[], t: number, x: number[], step: number): number[];
   * } }} */ (CracktroDynamics);
  const fmt = x => String(Number(x.toPrecision(4)));
  const pair = p => `(${p[0]}, ${p[1]})`;
  const span = axis => axis[1] - axis[0];
  const inside = (p, box) => box.every(([lo, hi], i) => lo <= p[i] && p[i] <= hi);

  function scalar(value, name) {
    if (Math.abs(V.finite(value, name)) > 1e6) throw new RangeError(`${name} must be within +/-1e6`);
    return value;
  }

  /** @returns {CracktroViz.Point} */
  function domain(axis, name) {
    if (!Array.isArray(axis) || axis.length !== 2 || scalar(axis[1], name) - scalar(axis[0], name) < 1e-6)
      throw new RangeError(`${name} needs two increasing endpoints at least 1e-6 apart`);
    return [axis[0], axis[1]];
  }

  // The registered Duffing model is forced and pitchfork is scalar, so name the planar variants explicitly.
  function builtIn(id, parameter) {
    const { damped, pitchfork, duffing, hopf } = D.models;
    if (pitchfork.kind !== "continuous") throw new TypeError("Expected a continuous pitchfork model");
    const roots = mu => pitchfork.equilibria({ mu }).map(([x]) => [x, 0]);
    /** @type {CracktroPhase.Model} */
    let source;
    let overrides;
    switch (id) {
      case "oscillator":
        source = parameter < 0 ? { ...damped, parameters: { ...damped.parameters,
          gamma: { ...damped.parameters.gamma, domain: [-40, 0] } },
          assumptions: ["Active gain, not passive damping."] } : damped;
        overrides = { omega: 1, gamma: parameter };
        break;
      case "hopf":
        source = hopf;
        overrides = { mu: parameter, omega: 1 };
        break;
      case "planar-pitchfork":
        source = { ...pitchfork, variables: [...pitchfork.variables, { name: "y", unit: "1" }],
          initial: [...pitchfork.initial, 0], assumptions: [...pitchfork.assumptions, "Independent transverse decay."],
          rate: (t, x, p) => [pitchfork.rate(t, x, p)[0], -x[1]], equilibria: p => roots(p.mu) };
        overrides = { mu: parameter };
        break;
      case "unforced-duffing":
        source = { ...duffing, autonomous: true, assumptions: ["Zero drive, unit cubic stiffness."],
          equilibria: p => roots(-p.alpha) };
        overrides = { delta: .8, alpha: -parameter, beta: 1, gamma: 0 };
        break;
      default: throw new TypeError(`Unknown planar model: ${id}`);
    }
    if (source.kind !== "continuous") throw new TypeError(`Expected a continuous model for ${id}`);
    const parameters = D.numeric.parameters(source, overrides);
    return { rate: (t, x) => source.rate(t, x, parameters), source, parameters };
  }

  // Each monomial is (constant + slope * parameter) * x^i * y^j.
  function polynomial(terms, parameter) {
    if (!Array.isArray(terms) || terms.length > 10) throw new TypeError("Expected up to 10 polynomial terms per component");
    const coefficients = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    for (const term of terms) {
      if (!Array.isArray(term) || (term.length !== 3 && term.length !== 4))
        throw new TypeError("Expected [constant, xPower, yPower, slope?]");
      const [constant, i, j, slope = 0] = term;
      V.integer(i, "xPower", 0, 3);
      V.integer(j, "yPower", 0, 3 - i);
      coefficients[i][j] += scalar(constant, "constant") + parameter * scalar(slope, "slope");
    }
    // Collect once for the four evaluations in every RK4 step, including basin cells.
    const [[k, y1, y2, y3], [x1, xy, xy2], [x2, x2y], [x3]] = coefficients;
    return {
      at: (x, y) => k + x * (x1 + x * (x2 + x * x3)) + y * (y1 + y * (y2 + y * y3)) + x * y * (xy + x * x2y + y * xy2),
      dx: (x, y) => x1 + x * (2 * x2 + 3 * x * x3) + y * (xy + 2 * x * x2y + y * xy2),
      dy: (x, y) => y1 + y * (2 * y2 + 3 * y * y3) + x * (xy + x * x2y + 2 * y * xy2),
    };
  }

  function system(model, parameter) {
    if (typeof model === "string") return builtIn(model, parameter);
    if (!model || typeof model !== "object" || Array.isArray(model))
      throw new TypeError("Expected a built-in model ID or polynomial {dx, dy}");
    const f = polynomial(model.dx, parameter), g = polynomial(model.dy, parameter);
    function jacobian(x, y) {
      const a = f.dx(x, y), b = f.dy(x, y), c = g.dx(x, y), d = g.dy(x, y);
      const norm = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
      return { a, b, c, d, det: a * d - b * c, norm };
    }
    return { f, g, jacobian, rate: (_, [x, y]) => [f.at(x, y), g.at(x, y)] };
  }

  // Multi-start Newton finds isolated candidates only. Do not turn a singular
  // line of zeros (or a small residual alone) into a cloud of equilibria.
  function newton({ f, g, jacobian }, box) {
    const roots = [];
    const [xs, ys] = box.map(axis => D.axis(axis, 9));
    for (const x0 of xs) for (const y0 of ys) {
      let x = x0, y = y0;
      for (let step = 0; step < 24; step++) {
        const { a, b, c, d, det, norm } = jacobian(x, y);
        if (Math.abs(det) <= 1e-8 * norm * norm) break;
        const u = f.at(x, y), v = g.at(x, y);
        const dx = (d * u - b * v) / det, dy = (a * v - c * u) / det;
        x -= dx;
        y -= dy;
        if (!inside([x, y], box)) break;
        if (Math.hypot(dx, dy) > 1e-10) continue;
        // A tiny step towards a multiple zero can still change the Jacobian by
        // its entire smallest singular value. Require a locally reliable inverse.
        const next = jacobian(x, y);
        const change = Math.max(Math.abs(next.a - a), Math.abs(next.b - b), Math.abs(next.c - c), Math.abs(next.d - d));
        if (Math.abs(next.det) <= Math.max(1e-8 * next.norm, 4 * change) * next.norm) break;
        if (Math.hypot(f.at(x, y), g.at(x, y)) <= 1e-8 &&
            !roots.some(([r, s]) => Math.hypot(x - r, y - s) <= 1e-7)) roots.push([x, y]);
        break;
      }
    }
    return roots.sort(([x, y], [r, s]) => x - r || y - s);
  }

  function equilibria(sys, box) {
    const { source, parameters, jacobian } = sys;
    if (source) {
      return source.equilibria(parameters).filter(point => inside(point, box))
        .sort(([x], [y]) => Math.abs(x) - Math.abs(y)).map(point => {
          const { type, matrix: [[a, b], [c, d]], residual } = D.stability(source, point, { parameters, tolerance: 1e-8 });
          return { id: point[0] < 0 ? "left" : point[0] > 0 ? "right" : "origin", point,
            method: "analytical", stability: type === "unresolved" ? "inconclusive" : type.split(" ")[0],
            trace: a + d + 0, determinant: a * d - b * c + 0, residual };
        });
    }
    // Polynomial derivatives are exact; use a relative threshold for slow systems.
    return newton(sys, box).map(point => {
      const { a, b, c, d, det, norm } = jacobian(...point);
      const rates = D.eigen([[a, b], [c, d]]).map(v => v.re);
      const stability = rates.some(v => Math.abs(v) <= 1e-10 * norm) ? "inconclusive" :
        rates.every(v => v < 0) ? "stable" : rates.every(v => v > 0) ? "unstable" : "saddle";
      return { id: V.id("root", ...point), point, stability, method: "newton", trace: a + d + 0, determinant: det + 0,
        residual: Math.hypot(...sys.rate(0, point)) };
    });
  }

  // Use the phase solver's clock, but stop on first exit even if a longer run would return.
  function integrate({ rate }, seed, { dt, steps, box }, points) {
    let point = seed;
    for (let i = 1; i <= steps; i++) {
      const t = (i - 1) * dt;
      const previous = point;
      point = D.numeric.rk4(rate, t, previous, i * dt - t);
      if (!point.every(Number.isFinite)) throw new RangeError("RK4 overflow; reduce dt or rescale the model");
      if (!inside(point, box)) for (let j = 0; j < 2; j++) {
        const edge = Math.max(box[j][0], Math.min(box[j][1], point[j]));
        if (Math.abs(point[j] - edge) > 2 * Number.EPSILON * Math.max(Math.abs(previous[j]), Math.abs(edge))) return null;
        point[j] = edge;
      }
      points?.push(point);
    }
    return point;
  }

  function grid(box, count, visit) {
    const [x, y] = box.map(axis => Plot.linear([0, count], axis).position);
    for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) visit([x(i + 0.5), y(j + 0.5)]);
  }

  function portrait(scene, sys, options) {
    const { box, field, nullclines, cells, seeds, dt, steps, timeDepth } = options;
    scene.equilibria = equilibria(sys, box);
    if (field) grid(box, field, point => {
      scene.field.push({ point, velocity: sys.rate(0, point).map(v => v + 0) });
    });
    if (nullclines) {
      const [x, y] = box.map(axis => Plot.linear([0, nullclines], axis).position);
      const vectors = D.grid(box, nullclines + 1).map(point => sys.rate(0, point));
      for (const [k, component] of ["dx", "dy"].entries()) {
        const values = Array.from({ length: nullclines + 1 }, (_, j) =>
          Array.from({ length: nullclines + 1 }, (_, i) => vectors[j * (nullclines + 1) + i][k]));
        scene.nullclines[component] = Contours.segments(values, 0).map(line => line.map(([i, j]) => [x(i), y(j)]));
      }
    }
    for (const seed of seeds) {
      const points = [[...seed]];
      const end = integrate(sys, seed, options, points);
      const times = points.map((_, i) => i * dt);
      const path = { method: "rk4", points, times, escaped: !end };
      if (timeDepth !== undefined && points.length > 1) {
        const positions = points.flatMap(([x, y], i) => [x, y, V.finite((times[i] - steps * dt / 2) * timeDepth, "depth")]);
        path.geometry = { mode: "lines", positions, indices: points.slice(1).flatMap((_, i) => [i, i + 1]) };
      }
      scene.trajectories.push(path);
    }
    if (!cells) return;
    const normalize = p => p.map((x, i) => (x - box[i][0]) / span(box[i]));
    const sinks = scene.equilibria.filter(root => root.stability === "stable");
    const targets = sinks.map(root => normalize(root.point));
    const dwell = steps - Math.floor(steps * .9) + 1;
    let tolerance = .02;
    sinks.forEach((sink, i) => {
      for (const root of scene.equilibria) if (root !== sink) {
        const [x, y] = normalize(root.point);
        tolerance = Math.min(tolerance, Math.hypot(x - targets[i][0], y - targets[i][1]) / 3);
      }
    });
    grid(box, cells, point => {
      const points = [point];
      const end = integrate(sys, point, options, points);
      let target = null;
      if (end && sinks.length) {
        const samples = points.slice(-dwell).map((p, i) => ({ x: normalize(p), t: i * dt }));
        const match = D.convergence({ samples }, targets, { dwell, tolerance });
        if (match.index >= 0) target = sinks[match.index].id;
      }
      scene.basins.push({ point, target, escaped: !end });
    });
  }

  function history(scene, config) {
    const { snapshot, stocks, xDomain, yDomain, model } = config;
    const state = snapshot?.state;
    if (model !== undefined) throw new TypeError("Recorded history cannot also specify a model");
    if (snapshot?.error || !Array.isArray(state?.stocks) || !Array.isArray(state.history))
      throw new TypeError("Expected a successful CracktroSim.dynamics snapshot");
    V.integer(state.stocks.length, "snapshot stock count", 2, 16);
    V.integer(state.history.length, "snapshot history length", 1, 128);
    const names = Array.from(state.stocks, stock => stock?.name);
    if (names.some(name => typeof name !== "string" || !/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(name)) ||
        new Set(names).size !== names.length) throw new TypeError("Expected distinct stock identifiers");
    const axes = stocks === undefined ? names.slice(0, 2) : stocks;
    if (!Array.isArray(axes) || axes.length !== 2 || axes[0] === axes[1] || !names.includes(axes[0]) || !names.includes(axes[1]))
      throw new RangeError("Select two distinct stocks from the snapshot");
    const indices = axes.map(name => names.indexOf(name));
    const times = [], points = [];
    for (const sample of state.history) {
      const t = V.finite(sample?.time, "history time");
      if ((times.length && t <= times.at(-1)) || !Array.isArray(sample.stocks) || sample.stocks.length !== names.length)
        throw new RangeError("Expected increasing history times and one value per stock");
      times.push(t);
      points.push(indices.map(i => V.finite(sample.stocks[i], names[i])));
    }
    scene.trajectories.push({ method: "snapshot", points, times, escaped: false });
    scene.summary = `Recorded CracktroSim Euler history, ${axes.join(" vs ")}: ${points.length} samples, ` +
      `t=${times[0]} to ${times.at(-1)}, ${pair(points[0])} to ${pair(points.at(-1))}. No inferred field or stability.`;
    const box = [xDomain, yDomain].map((axis, i) => axis === undefined
      ? Plot.domain(points.map(p => p[i])) : domain(axis, axes[i]));
    if (points.some(p => !inside(p, box))) throw new RangeError("Stock history outside the plot domain");
    return draw(scene, box, axes);
  }

  const colors = ["#0d9488", "#8b5cf6", "#0284c7", "#db2777", "#ca8a04"];
  const contourInk = { dx: "#d97706", dy: "#0891b2" };
  const ink = "currentColor";
  function draw(scene, domains, names, divisions = 0) {
    const [xAxis, yAxis] = domains;
    const { width, height, marks } = scene;
    const unit = Math.min(width / 560, height / 340);
    const left = 65 * unit, right = width - 34 * unit, top = 34 * unit, bottom = height - 35 * unit;
    const sx = Plot.linear(xAxis, [left, right]), sy = Plot.linear(yAxis, [bottom, top]);
    const X = sx.position, Y = sy.position, { project } = Plot.cartesian(sx, sy);
    function text(key, value, x, y, anchor, fill = ink) {
      marks.push({ id: V.id("axis", key), group: "axis", kind: "text", text: value, label: value, x, y, anchor, fontSize: 12 * unit, fill });
    }
    const cells = Math.sqrt(scene.basins.length), field = Math.sqrt(scene.field.length);
    const sinks = new Map();
    for (const { id, stability, point } of scene.equilibria) {
      if (stability === "stable") sinks.set(id, { point, color: colors[sinks.size % colors.length] });
    }
    scene.basins.forEach(({ point, target, escaped }, i) => {
      const w = (right - left) / cells, h = (bottom - top) / cells;
      const sink = sinks.get(target);
      const label = sink ? `near ${pair(sink.point)}` : escaped ? "left domain" : "unresolved";
      marks.push({ id: V.id("basin", cells, i), group: "basin", label: `Numerical basin ${pair(point)}: ${label}`,
        kind: "rect", x: left + (i % cells) * w, y: bottom - (Math.floor(i / cells) + 1) * h, width: w, height: h,
        fill: sink ? sink.color : ink, opacity: sink ? 0.32 : escaped ? 0.15 : 0.04 });
    });
    marks.push({ id: V.id("box"), group: "axis", label: `${names.join(" vs ")} plot bounds`, kind: "rect",
      x: left, y: top, width: right - left, height: bottom - top, stroke: ink, fill: "none", opacity: 0.35 });
    for (const [i, axis] of [xAxis, yAxis].entries()) {
      if (axis[0] < 0 && axis[1] > 0) marks.push({ id: V.id("zero", i), group: "axis", label: `${names[i]} = 0`,
        kind: "line", x1: i ? left : X(0), y1: i ? Y(0) : top, x2: i ? right : X(0), y2: i ? Y(0) : bottom,
        stroke: ink, opacity: 0.25 });
    }
    text("x", names[0], left + (right - left) / 2, height - 15 * unit, "middle");
    text("y", names[1], left, 16 * unit, "start");
    for (const [name, axis] of [["x", xAxis], ["y", yAxis]]) {
      const format = fmt(axis[0]) === fmt(axis[1]) ? String : fmt;
      for (const i of [0, 1]) {
        const value = axis[i];
        if (name === "x") text(`x${i}`, format(value), X(value), bottom + 19 * unit, "middle");
        else text(`y${i}`, format(value), left - 7 * unit, Y(value), "end");
      }
    }
    const scale = Math.max(width, height);
    const ux = ((right - left) / scale) / span(xAxis), uy = ((top - bottom) / scale) / span(yAxis);
    scene.field.forEach(({ point, velocity }, i) => {
      const vx = velocity[0] * ux, vy = velocity[1] * uy;
      const length = Math.hypot(vx, vy);
      if (!length) return;
      const size = 0.35 * Math.min(bottom - top, right - left) / field;
      const dx = vx / length * size, dy = vy / length * size, [x, y] = project(point);
      const tip = [x + dx, y + dy];
      const wing = side => [x + 0.38 * dx + side * 0.38 * dy, y + 0.38 * dy - side * 0.38 * dx];
      marks.push({ id: V.id("field", field, i), group: "field", label: `Velocity at ${pair(point)}: ${pair(velocity)}`,
        kind: "polyline", points: [[x - dx, y - dy], tip, wing(1), tip, wing(-1)],
        stroke: ink, opacity: 0.5, strokeWidth: 1.25 * unit, fill: "none" });
    });
    for (const component of ["dx", "dy"]) {
      const lines = scene.nullclines[component], stroke = contourInk[component];
      const name = `${component[1]}' = 0`;
      if (lines.length) text(component, name, right - (component === "dx" ? 60 : 0) * unit, 16 * unit, "end", stroke);
      // A new branch in one cell must not re-key all subsequent contour segments.
      const slots = new Map();
      const index = (axis, a, b) => Math.floor(((a + b) / 2 - axis[0]) / span(axis) * divisions);
      for (const [[x, y], [r, s]] of lines) {
        const cell = index(xAxis, x, r) + (divisions + 1) * index(yAxis, y, s);
        const slot = slots.get(cell) ?? 0;
        slots.set(cell, slot + 1);
        marks.push({ id: V.id("nullcline", component, divisions, cell, slot), group: "nullcline",
          label: `Sampled nullcline ${name} near ${pair([x, y])}`,
          kind: "line", x1: X(x), y1: Y(y), x2: X(r), y2: Y(s), stroke, strokeWidth: 2 * unit });
      }
    }
    scene.trajectories.forEach(({ method, points, escaped }, i) => {
      const label = `${method} ${pair(points[0])} to ${pair(points.at(-1))}${escaped ? ", left domain" : ""}`;
      const stroke = colors[(i + 2) % colors.length];
      if (points.length > 1) marks.push({ id: V.id("trajectory", i), group: "trajectory", label,
        kind: "polyline", points: points.map(project), stroke, strokeWidth: 2.5 * unit, fill: "none" });
      const [x, y] = project(points[0]);
      marks.push({ id: V.id("start", i), group: "trajectory", label: `Start: ${label}`,
        kind: "circle", x, y, r: 4 * unit, fill: stroke });
    });
    function symbol(mark, stability, x, y, r, stableColor) {
      const common = { ...mark, stroke: ink, strokeWidth: 1.25 * unit };
      if (stability === "saddle") marks.push({ ...common, kind: "polygon", fill: "#f59e0b",
        points: [[x - r, y], [x, y - r], [x + r, y], [x, y + r]] });
      else if (stability === "inconclusive") marks.push({ ...common, kind: "rect", fill: "none", x: x - r, y: y - r, width: 2 * r, height: 2 * r });
      else marks.push({ ...common, kind: "circle", x, y, r, fill: stability === "stable" ? stableColor : "none" });
    }
    const classes = new Set();
    function equilibrium(id, root, at, r, prefix = "") {
      const { point, stability, method } = root;
      classes.add(stability);
      const label = `${prefix}${method === "newton" ? "Newton estimate" : "Analytical equilibrium"} ${pair(point)}: ${stability}`;
      symbol({ id, group: "equilibrium", label }, stability, at[0], at[1], r * unit, sinks.get(root.id)?.color ?? colors[0]);
    }
    for (const root of scene.equilibria)
      equilibrium(V.id("equilibrium", root.id), root, project(root.point), 6);
    scene.sweep.forEach(({ parameter, equilibria, endpoints }, i) => {
      const prefix = `p=${parameter}: `;
      for (const root of equilibria)
        equilibrium(V.id("branch", i, root.id), root, project([parameter, root.point[0]]), 3, prefix);
      endpoints.forEach((point, j) => {
        if (point) marks.push({ id: V.id("endpoint", i, j), group: "sweep",
          label: `${prefix}seed ${j + 1} RK4 endpoint ${pair(point)}`, kind: "circle",
          x: X(parameter), y: Y(point[0]), r: 3 * unit, fill: colors[(j + 2) % colors.length] });
      });
    });
    let offset = 112 * unit;
    for (const stability of ["stable", "unstable", "saddle", "inconclusive"]) {
      if (!classes.has(stability)) continue;
      symbol({ id: V.id("key", stability), group: "legend", label: stability }, stability, offset, 16 * unit, 4 * unit, ink);
      text(stability, stability, offset + 9 * unit, 16 * unit, "start");
      offset += (22 + stability.length * 7) * unit;
    }
    return { ...scene, xDomain: xAxis, yDomain: yAxis };
  }

  /** @param {DynamicsLayout.Config} config */
  function layout(config = {}) {
    if (!config || typeof config !== "object" || Array.isArray(config)) throw new TypeError("Expected a dynamics config");
    const { snapshot, view = snapshot === undefined ? "phase" : "history" } = config;
    const scene = { ...V.size(config), view, summary: "", marks: [], field: [], nullclines: { dx: [], dy: [] },
      equilibria: [], trajectories: [], basins: [], sweep: [] };
    if (view === "history") return history(scene, config);
    if (snapshot !== undefined || !["phase", "basins", "bifurcation", "sweep"].includes(view))
      throw new RangeError("Expected phase, basins, bifurcation, sweep or a history snapshot");
    const { model = "planar-pitchfork", parameter = 1, xDomain = [-2, 2], yDomain = [-2, 2], range = [-1, 1], timeDepth,
      field = 13, nullclines = 40, grid = 23, steps = 240, dt = 0.05, samples = 61 } = config;
    const box = [domain(xDomain, "xDomain"), domain(yDomain, "yDomain")];
    const interval = domain(range, "range");
    scalar(parameter, "parameter");
    V.integer(field, "field", 0, 32);
    V.integer(nullclines, "nullclines", 0, 96);
    V.integer(samples, "samples", 2, 201);
    V.integer(steps, "steps", 1, 1024);
    if (!(V.finite(dt, "dt") > 0 && dt <= 1)) throw new RangeError("Expected 0 < dt <= 1");
    const cells = view === "basins" ? V.integer(grid, "grid", 2, 64) : 0;
    const [sx, sy] = box.map(axis => Plot.linear([0, 1], axis).position);
    const { seeds = cells || view === "bifurcation" ? [] : [[sx(0.15), sy(0.8)], [sx(0.85), sy(0.35)]] } = config;
    if (!Array.isArray(seeds) || seeds.length > 16 || (!seeds.length && view === "sweep"))
      throw new RangeError("Expected up to 16 seeds; sweeps require at least one");
    for (const seed of seeds) {
      if (!Array.isArray(seed) || seed.length !== 2 || !Number.isFinite(seed[0]) || !Number.isFinite(seed[1]) || !inside(seed, box))
        throw new RangeError("Expected finite [x, y] seeds in the state domain");
    }
    if (steps * (cells * cells + seeds.length * (view === "sweep" ? samples : 1)) > 500000)
      throw new RangeError("Reduce grid, samples, seeds or steps: at most 500000 integration steps per layout");
    if (timeDepth !== undefined) scalar(timeDepth, "timeDepth");
    const options = { box, steps, dt, cells, seeds, field, nullclines, timeDepth };
    const name = typeof model === "string" ? model : "polynomial";
    const method = typeof model === "string" ? "analytical equilibria" : "numerical Newton candidates";
    const integration = `numerical RK4 (dt=${fmt(dt)}, T=${fmt(dt * steps)})`;
    if (view === "bifurcation" || view === "sweep") {
      const branches = view === "bifurcation";
      const parameters = D.axis(interval, samples);
      if (samples % 2) parameters[(samples - 1) / 2] = (interval[0] + interval[1]) / 2;
      for (const p of parameters) {
        const sys = system(model, p);
        scene.sweep.push({ parameter: p, equilibria: branches ? equilibria(sys, box) : [],
          endpoints: branches ? [] : seeds.map(seed => integrate(sys, seed, options)) });
      }
      const escaped = scene.sweep.reduce((n, row) => n + row.endpoints.filter(p => !p).length, 0);
      const description = branches ? `x of ${method}, numerical local linear stability` :
        `final x by ${integration}, ${escaped} exits omitted; not equilibria`;
      scene.summary = `${name} ${view}: ${description}. ${samples} samples of p from ${range[0]} to ${range[1]}.`;
      return draw(scene, [interval, box[0]], ["p", branches ? "x*" : "x(T)"]);
    }
    portrait(scene, system(model, parameter), options);
    const roots = scene.equilibria.map(root => `${root.stability} ${pair(root.point)}`).join(", ");
    scene.summary = `${name} ${view}, p=${fmt(parameter)}: ${method} with numerical local linear stability: ${roots || "none found in domain"}.`;
    if (field) scene.summary += " Arrows show direction, not speed.";
    if (nullclines) scene.summary += " Nullclines are sampled.";
    if (seeds.length) {
      const exits = scene.trajectories.filter(t => t.escaped).length;
      scene.summary += ` ${seeds.length} trajectories by ${integration}; ${exits} exited.`;
    }
    if (cells) {
      const unresolved = scene.basins.filter(cell => !cell.target && !cell.escaped).length;
      const escaped = scene.basins.filter(cell => cell.escaped).length;
      const totals = scene.equilibria.filter(root => root.stability === "stable")
        .map(root => `${scene.basins.filter(b => b.target === root.id).length} near ${pair(root.point)}`);
      scene.summary += ` ${cells} by ${cells} finite-time basin estimates by ${integration}: ` +
        [...totals, `${unresolved} unresolved`, `${escaped} exited`].join(", ") + ".";
    }
    return draw(scene, box, ["x", "y"], nullclines);
  }

  const api = { layout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.dynamics = api;
})();
