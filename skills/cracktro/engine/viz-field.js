// Rectilinear fields in data coordinates. See visualizations/field.md.
/** @import * as CracktroField from "./viz-field.js" */
(() => {
  "use strict";

  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const C = typeof module === "object" && module.exports ? require("./viz-contours.js") : vizModules.contours;
  const LIMIT = 65536;

  /** @returns {CracktroViz.Point} */
  function point(x, y) {
    return [x + 0, y + 0]; // Preserve JSON round trips for signed zero.
  }
  function pair(p, name) {
    if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))
      throw new TypeError(`${name} must be a pair of finite numbers`);
  }
  function positive(v, name) {
    if (V.finite(v, name) <= 0) throw new RangeError(`${name} must be positive`);
    return v;
  }
  function dimensions(nx, ny) {
    if (!Number.isInteger(nx) || !Number.isInteger(ny) || nx < 2 || ny < 2 || nx * ny > LIMIT)
      throw new RangeError(`Expected at least 2x2 and at most ${LIMIT} grid nodes`);
  }
  function axis(a, n, name) {
    if (a === undefined) return Array.from({ length: n }, (_, i) => i);
    if (!Array.isArray(a) || a.length !== n) throw new RangeError(`${name} must have ${n} coordinates`);
    for (let i = 0; i < n; i++) {
      V.finite(a[i], name);
      if (i && a[i] <= a[i - 1]) throw new RangeError(`${name} must be strictly increasing`);
    }
    V.finite(a[n - 1] - a[0], `${name} span`);
    return a.map(v => v + 0);
  }
  /** @param {CracktroField.Grid} grid */
  function gaussianGrid({ peaks, x, y, values, vectors }) {
    if (values !== undefined || vectors !== undefined || !Array.isArray(peaks) || !peaks.length)
      throw new TypeError("Expected peaks instead of sampled values and vectors");
    dimensions(x?.length, y?.length);
    if (x.length * y.length * peaks.length > 1_000_000) throw new RangeError("At most one million peak samples");
    const xs = axis(x, x.length, "x"), ys = axis(y, y.length, "y");
    const kernels = peaks.map(({ at, amplitude, sigma }) => {
      pair(at, "peak");
      positive(sigma, "sigma");
      return { at, amplitude: V.finite(amplitude, "amplitude"), sigma };
    });
    const scalar = [], flux = [];
    for (const v of ys) {
      const row = [], arrows = [];
      for (const u of xs) {
        let value = 0, dx = 0, dy = 0;
        for (const { at, amplitude, sigma } of kernels) {
          const a = (u - at[0]) / sigma, b = (v - at[1]) / sigma;
          const weight = amplitude * Math.exp(-.5 * (a * a + b * b));
          if (weight === 0) continue;
          value += weight;
          dx += a * weight / sigma;
          dy += b * weight / sigma;
        }
        row.push(value);
        arrows.push(point(dx, dy));
      }
      scalar.push(row);
      flux.push(arrows);
    }
    return { x: xs, y: ys, values: scalar, vectors: flux };
  }

  /** @param {CracktroField.Grid} grid */
  function prepare(grid) {
    const { values, vectors, x, y } = grid.peaks === undefined ? grid : gaussianGrid(grid);
    const data = values === undefined ? vectors : values;
    const nx = data?.[0]?.length, ny = data?.length;
    dimensions(nx, ny);
    let min = Infinity, max = -Infinity;
    for (const [name, rows] of [["values", values], ["vectors", vectors]]) {
      if (rows === undefined) continue;
      if (!Array.isArray(rows) || rows.length !== ny) throw new RangeError(`${name} must have ${ny} rows`);
      for (const row of rows) {
        if (!Array.isArray(row) || row.length !== nx) throw new RangeError(`${name} must have ${nx} columns`);
        for (const v of row) {
          if (name === "vectors") pair(v, "vector");
          else {
            V.finite(v, "value");
            min = Math.min(min, v);
            max = Math.max(max, v);
          }
        }
      }
    }
    return { values, vectors, x: axis(x, nx, "x"), y: axis(y, ny, "y"), min, max };
  }

  function mix(a, b, t) {
    if (t === 1) return b;
    return (a < 0) === (b < 0) ? a + (b - a) * t : a * (1 - t) + b * t;
  }
  function inside(g, [x, y]) {
    return x >= g.x[0] && x <= g.x.at(-1) && y >= g.y[0] && y <= g.y.at(-1);
  }
  function locate(axis, value) {
    let i = 0, j = axis.length - 1;
    while (j - i > 1) {
      const mid = (i + j) >> 1;
      if (axis[mid] <= value) i = mid;
      else j = mid;
    }
    return [i, (value - axis[i]) / (axis[j] - axis[i])];
  }
  function cell(g, [x, y], nearest = false) {
    const [i, u] = locate(g.x, x), [j, v] = locate(g.y, y);
    return { i, j, s: nearest ? Math.round(u) : u, t: nearest ? Math.round(v) : v };
  }
  function interpolate(rows, { i, j, s, t }, component) {
    const at = p => component === undefined ? p : p[component];
    const row = r => mix(at(r[i]), at(r[i + 1]), s);
    return mix(row(rows[j]), row(rows[j + 1]), t) + 0;
  }
  function velocity(g, c) {
    return point(interpolate(g.vectors, c, 0), interpolate(g.vectors, c, 1));
  }
  function sample(grid, at, method = "bilinear") {
    const g = prepare(grid);
    pair(at, "sample point");
    if (method !== "bilinear" && method !== "nearest") throw new RangeError("Expected bilinear or nearest sampling");
    if (!inside(g, at)) return null;
    const c = cell(g, at, method === "nearest"), result = {};
    if (g.values) result.value = interpolate(g.values, c);
    if (g.vectors) result.vector = velocity(g, c);
    return result;
  }

  // Edges shared by adjacent cells have exactly equal cuts.
  function join(segments) {
    const nodes = new Map(), paths = [];
    function node(p) {
      const key = p.join(",");
      if (!nodes.has(key)) nodes.set(key, { p, links: new Set() });
      return nodes.get(key);
    }
    for (const [p, q] of segments) {
      const a = node(p), b = node(q);
      a.links.add(b);
      b.links.add(a);
    }
    // Stop at true junctions instead of guessing a pairing through an exact saddle.
    const ends = new Set([...nodes.values()].filter(n => n.links.size !== 2));
    function walk(start) {
      for (const next of start.links) {
        const path = [start.p];
        let a = start, b = next;
        while (b) {
          a.links.delete(b);
          b.links.delete(a);
          path.push(b.p);
          if (b === start || ends.has(b)) break;
          a = b;
          b = a.links.values().next().value;
        }
        paths.push(path);
      }
    }
    for (const end of ends) walk(end);
    for (const n of nodes.values()) walk(n); // Remaining components are rings.
    return paths;
  }

  function thresholds(g, levels) {
    if (levels === undefined) {
      if (!g.values || g.min === g.max) return [];
      const cuts = [1, 2, 3, 4, 5].map(i => mix(g.min, g.max, i / 6));
      return [...new Set(cuts)].filter(v => v > g.min && v < g.max);
    }
    if (!Array.isArray(levels) || levels.length > 32) throw new RangeError("Expected at most 32 levels");
    return levels.length ? axis(levels, levels.length, "levels") : [];
  }
  function contours(g, scene, project, pad, { filled, isolines, automatic }) {
    const { levels, width, height, marks } = scene;
    if ((g.x.length - 1) * (g.y.length - 1) * levels.length > LIMIT)
      throw new RangeError(`Use fewer levels or cells: maximum ${LIMIT} cell-level pairs`);
    const key = i => automatic ? `auto-${i}` : levels[i];
    function coordinate(a, k) {
      return mix(a[Math.floor(k)], a[Math.ceil(k)], k % 1);
    }
    const unproject = ([i, j]) => point(coordinate(g.x, i), coordinate(g.y, j));
    // Interpolate in screen space too: the physical cut may round to an endpoint.
    const xs = g.x.map(x => project([x, g.y[0]])[0]), ys = g.y.map(y => project([g.x[0], y])[1]);
    const screen = ([i, j]) => point(coordinate(xs, i), coordinate(ys, j));
    const shade = t => `rgb(20,${Math.round(42 + 76 * t)},${Math.round(68 + 72 * t)})`;
    if (filled) {
      marks.push({ id: V.id("base"), kind: "rect", group: "bands", x: pad, y: pad,
        width: width - 2 * pad, height: height - 2 * pad, fill: shade(0),
        label: levels.length ? `Below ${levels[0]}` : `Values ${g.min} to ${g.max}` });
      for (const [i, level] of levels.entries()) {
        const polygons = [], fill = shade((i + 1) / levels.length);
        const label = i + 1 < levels.length ? `${level} to below ${levels[i + 1]}` : `At least ${level}`;
        let previous = -1, part = 0;
        for (const ring of C.fill(g.values, level)) {
          const x = Math.floor(Math.min(...ring.map(p => p[0]))), y = Math.floor(Math.min(...ring.map(p => p[1])));
          const cell = y * g.x.length + x;
          part = previous === cell ? part + 1 : 0;
          previous = cell;
          polygons.push(ring.map(unproject));
          marks.push({ id: V.id("band", key(i), x, y, part), kind: "polygon", group: "bands",
            points: ring.map(screen), fill, label });
        }
        scene.bands.push({ level, polygons });
      }
    }
    if (!isolines) return;
    for (const [i, level] of levels.entries()) {
      for (const path of join(C.segments(g.values, level))) {
        const points = path.map(unproject), closed = path[0] === path.at(-1);
        scene.isolines.push({ level, closed, points });
        marks.push({ id: V.id("isoline", key(i), ...C.address(path[0]), ...C.address(path[1])),
          kind: "polyline", group: "isolines", points: path.map(screen), fill: "none",
          stroke: filled ? "#b6ecff" : "currentColor", strokeWidth: 1.5 * pad / 20,
          label: `${closed ? "Closed" : "Open"} isoline at ${level}` });
      }
    }
  }

  function spacing(a) {
    let d = Infinity;
    for (let i = 1; i < a.length; i++) d = Math.min(d, a[i] - a[i - 1]);
    return d;
  }
  // Clip the entire displacement with one fraction to preserve direction at the boundary.
  function move(g, [x, y], [u, v], h) {
    const dx = V.finite(u * h, "x displacement"), dy = V.finite(v * h, "y displacement");
    const tx = dx ? ((dx > 0 ? g.x.at(-1) : g.x[0]) - x) / dx : Infinity;
    const ty = dy ? ((dy > 0 ? g.y.at(-1) : g.y[0]) - y) / dy : Infinity;
    const t = Math.min(1, tx, ty);
    function end(a, p, d, hit) {
      if (hit) return d > 0 ? a.at(-1) : a[0];
      return Math.max(a[0], Math.min(a.at(-1), p + t * d));
    }
    return { point: point(end(g.x, x, dx, t === tx), end(g.y, y, dy, t === ty)), exit: t < 1 };
  }
  function checkSeeds(g, seeds, steps, stream) {
    if (!g.vectors) throw new TypeError("Flow requires vectors");
    if (!Array.isArray(seeds) || seeds.length > 1024) throw new RangeError("Expected at most 1024 seeds");
    V.integer(steps, "steps", stream ? 1 : 0, 4096);
    if (steps * seeds.length * (stream ? 2 : 1) > LIMIT) throw new RangeError(`Maximum ${LIMIT} integration steps`);
    for (const seed of seeds) {
      pair(seed, "seed");
      if (!inside(g, seed)) throw new RangeError("Seed outside grid");
    }
  }
  function follow(g, seed, step, steps, line) {
    function slope(p) {
      const v = velocity(g, cell(g, p));
      if (!line) return v;
      const speed = V.finite(Math.hypot(...v), "speed");
      return speed ? point(v[0] / speed, v[1] / speed) : v;
    }
    const reversed = (a, b) => a[0] * b[0] + a[1] * b[1] < 0;
    let p = point(seed[0], seed[1]), v = slope(p);
    for (let i = 0; i < steps && (v[0] || v[1]); i++) {
      const mid = move(g, p, v, step / 2), tangent = slope(mid.point);
      const next = mid.exit || (line && !tangent[0] && !tangent[1]) ? mid : move(g, p, tangent, step);
      if (next.point[0] === p[0] && next.point[1] === p[1]) break;
      const end = slope(next.point);
      // A normalized step can bounce forever across a sink without landing exactly on it.
      if (line && (reversed(v, tangent) || reversed(tangent, end))) break;
      p = next.point;
      v = end;
      if (line) line.push(p);
      if (next.exit) break;
    }
    return p;
  }
  function streamlines(g, { seeds, steps = 128, step = Math.min(spacing(g.x), spacing(g.y)) / 4 }) {
    checkSeeds(g, seeds, steps, true);
    positive(step, "step");
    return seeds.map(seed => {
      const line = [];
      follow(g, seed, -step, steps, line);
      line.reverse().push(point(seed[0], seed[1]));
      follow(g, seed, step, steps, line);
      return line;
    });
  }
  function particles(g, { seeds, dt, steps = 1 }) {
    checkSeeds(g, seeds, steps, false);
    positive(dt, "dt");
    return seeds.map(seed => follow(g, seed, dt, steps));
  }
  function advect(grid, options) {
    return particles(prepare(grid), options);
  }

  function arrows(g, scene, project, pad, stride, filled) {
    const { x, y } = g, { width, height } = scene;
    if (Math.ceil(x.length / stride) * Math.ceil(y.length / stride) > 4096)
      throw new RangeError("Increase stride for at most 4096 glyphs");
    const sx = positive((width - 2 * pad) / (x.at(-1) - x[0]), "x projection");
    const sy = positive((height - 2 * pad) / (y.at(-1) - y[0]), "y projection");
    const length = Math.min(1.8 * pad, .8 * stride * (spacing(x) * sx), .8 * stride * (spacing(y) * sy));
    const candidates = [];
    let max = 0;
    for (let j = 0; j < y.length; j += stride) for (let i = 0; i < x.length; i += stride) {
      const [u, v] = g.vectors[j][i];
      if (u === 0 && v === 0) continue;
      const dx = u * sx, dy = v * sy;
      max = Math.max(max, positive(Math.hypot(dx, dy), "projected speed"));
      candidates.push({ i, j, dx, dy });
    }
    for (const { i, j, dx, dy } of candidates) {
      const at = point(x[i], y[j]), [u, v] = g.vectors[j][i], vector = point(u, v);
      scene.glyphs.push({ at, vector });
      const [cx, cy] = project(at), a = dx / max * length, b = dy / max * length;
      const tip = [cx + a / 2, cy + b / 2];
      scene.marks.push({ id: V.id("glyph", i, j), kind: "polyline", group: "glyphs",
        points: [[cx - a / 2, cy - b / 2], tip, [cx + .2 * a + .16 * b, cy + .2 * b - .16 * a],
          tip, [cx + .2 * a - .16 * b, cy + .2 * b + .16 * a]],
        fill: "none", stroke: filled ? "#ffd568" : "#bc650a", strokeWidth: 2 * pad / 20,
        label: `Velocity (${vector}) at (${at})` });
    }
  }

  /** @returns {CracktroField.Geometry} */
  function mesh({ values, x, y }, scale) {
    if (!values) throw new TypeError("Height field requires values");
    V.finite(scale, "heightScale");
    x = x.map(Math.fround);
    y = y.map(Math.fround);
    for (const a of [x, y]) for (let i = 0; i < a.length; i++) {
      if (!Number.isFinite(a[i]) || (i && a[i] === a[i - 1]))
        throw new RangeError("Height field axes must remain distinct and finite in Float32");
    }
    const positions = [], normals = [], indices = [], n = x.length;
    const height = (i, j) => Math.fround(values[j][i] * scale) + 0;
    for (let j = 0; j < y.length; j++) for (let i = 0; i < n; i++) {
      const h = height(i, j);
      V.finite(h, "Float32 height");
      positions.push(x[i], h, y[j]);
      const l = Math.max(0, i - 1), r = Math.min(n - 1, i + 1);
      const t = Math.max(0, j - 1), b = Math.min(y.length - 1, j + 1);
      const nx = (height(l, j) - height(r, j)) / (x[r] - x[l]);
      const nz = (height(i, t) - height(i, b)) / (y[b] - y[t]);
      const norm = Math.hypot(nx, 1, nz);
      normals.push(nx / norm, 1 / norm, nz / norm);
      const k = j * n + i;
      if (i + 1 < n && j + 1 < y.length) indices.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    return { mode: "triangles", positions, normals, indices };
  }
  function heightField(grid, scale = 1) {
    return mesh(prepare(grid), scale);
  }

  /** @param {CracktroField.Config} config */
  function layout(config) {
    const g = prepare(config), { width, height } = V.size(config);
    const { filled = !!g.values, isolines = !!g.values, glyphs = !!g.vectors,
      stride = Math.ceil(Math.max(g.x.length, g.y.length) / 20) } = config;
    if (![filled, isolines, glyphs].every(v => typeof v === "boolean"))
      throw new TypeError("Expected boolean filled, isolines and glyphs");
    if (!g.values && (filled || isolines || config.levels !== undefined)) throw new TypeError("Contours require values");
    if (!g.vectors && (glyphs || config.stride !== undefined)) throw new TypeError("Glyphs require vectors");
    V.integer(stride, "stride", 1, LIMIT);
    const pad = Math.min(20, width / 8, height / 8);
    const project = ([x, y]) => point(
      pad + (x - g.x[0]) / (g.x.at(-1) - g.x[0]) * (width - 2 * pad),
      pad + (y - g.y[0]) / (g.y.at(-1) - g.y[0]) * (height - 2 * pad),
    );
    /** @type {CracktroField.Scene} */
    const scene = { width, height, summary: "", marks: [], levels: thresholds(g, config.levels),
      bands: [], isolines: [], glyphs: [], streamlines: [], particles: [] };
    if (g.values) scene.range = point(g.min, g.max);
    if (config.heightScale !== undefined) scene.geometry = mesh(g, config.heightScale);
    if (filled || isolines) contours(g, scene, project, pad, { filled, isolines, automatic: config.levels === undefined });
    if (glyphs) arrows(g, scene, project, pad, stride, filled);
    if (config.streamlines !== undefined) {
      scene.streamlines = streamlines(g, config.streamlines);
      for (const [i, line] of scene.streamlines.entries()) if (line.length > 1)
        scene.marks.push({ id: V.id("stream", i), kind: "polyline", group: "streamlines",
          points: line.map(project), fill: "none", stroke: filled ? "#f9fbff" : "currentColor", strokeWidth: 2.5 * pad / 20,
          label: `Streamline through (${config.streamlines.seeds[i]})` });
    }
    if (config.particles !== undefined) {
      scene.particles = particles(g, config.particles);
      for (const [i, p] of scene.particles.entries()) {
        const [x, y] = project(p);
        scene.marks.push({ id: V.id("particle", i), kind: "circle", group: "particles",
          x, y, r: pad / 4, fill: "#ff9575", stroke: "#13243c", strokeWidth: 1.5 * pad / 20,
          label: `Particle ${i + 1} at (${p})` });
      }
    }
    const { summary = `${g.x.length} by ${g.y.length} field.` +
      (g.values ? ` Values ${g.min} to ${g.max}; ${scene.isolines.length} isolines.` : "") +
      (g.vectors ? ` ${scene.glyphs.length} arrows, ${scene.streamlines.length} streamlines, ${scene.particles.length} particles.` : "") } = config;
    if (typeof summary !== "string" || !summary.trim()) throw new TypeError("Expected a nonempty summary");
    scene.summary = summary;
    return scene;
  }

  function fromPde1d(snapshots, name) {
    if (!Array.isArray(snapshots) || snapshots.length < 2) throw new RangeError("Expected at least two PDE snapshots");
    const dx = positive(snapshots[0]?.state?.dx, "dx"), values = [], y = [];
    for (const { state, position } of snapshots) {
      if (state.dx !== dx) throw new RangeError("PDE dx changed");
      const row = state.fields.find(f => f.name === name)?.values;
      if (!Array.isArray(row)) throw new TypeError(`Missing PDE field ${name}`);
      dimensions(row.length, snapshots.length);
      values.push(row.slice());
      y.push(position.time);
    }
    const x = values[0].map((_, i) => (i + .5) * dx);
    prepare({ x, y, values });
    return { x, y, values };
  }

  function fromPhysics2d({ bodies }, { x, y }) {
    dimensions(x?.length, y?.length);
    const g = { x: axis(x, x.length, "x"), y: axis(y, y.length, "y") };
    if (!Array.isArray(bodies) || bodies.length > LIMIT) throw new RangeError(`Expected at most ${LIMIT} bodies`);
    const values = y.map(() => x.map(() => 0)), vectors = y.map(() => x.map(() => point(0, 0)));
    for (const body of bodies) {
      pair([body.x, body.y], "body position");
      pair([body.vx, body.vy], "body velocity");
      if (!inside(g, [body.x, body.y])) throw new RangeError("Body outside grid");
      const { i, j, s, t } = cell(g, [body.x, body.y]);
      // Deposit unit count and maintain a weighted mean velocity at each corner.
      for (let b = 0; b <= 1; b++) for (let a = 0; a <= 1; a++) {
        const w = (a ? s : 1 - s) * (b ? t : 1 - t);
        if (!w) continue;
        const total = values[j + b][i + a] += w;
        const v = vectors[j + b][i + a];
        v[0] = mix(v[0], body.vx, w / total);
        v[1] = mix(v[1], body.vy, w / total);
      }
    }
    return { ...g, values, vectors };
  }

  const api = { layout, sample, advect, heightField, fromPde1d, fromPhysics2d };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.field = api;
})();
