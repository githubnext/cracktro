// cracktro-runtime: viz.js
// Portable layouts have no DOM or clock. Only the SVG and slide adapters below need a document.
(() => {
  "use strict";

  const source = /** @type {HTMLScriptElement | null} */ (globalThis.document?.currentScript)?.src;
  const engines = Object.freeze(["plot", "matrix", "field", "dynamics", "flow", "hierarchy", "multivariate", "sets", "math", "decision"]);
  const coords = {
    circle: ["x", "y", "r"], rect: ["x", "y", "width", "height"], line: ["x1", "y1", "x2", "y2"],
    polygon: [], polyline: [], text: ["x", "y"],
  };

  function finite(value, name) {
    if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
    return value;
  }
  function integer(value, name, min, max) {
    if (!Number.isInteger(value) || value < min || value > max)
      throw new RangeError(`${name} must be an integer in [${min}, ${max}]`);
    return value;
  }
  function size({ width = 640, height = 400 }) {
    if (!(finite(width, "width") > 0 && finite(height, "height") > 0))
      throw new RangeError("Layout width and height must be positive");
    return { width, height };
  }
  function id(...parts) {
    return JSON.stringify(parts);
  }

  function checkPoints(points, min, id) {
    if (!Array.isArray(points) || points.length < min) throw new RangeError(`Expected points for ${id}`);
    for (const p of points)
      if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))
        throw new RangeError(`Invalid point for ${id}`);
  }

  function validate(scene) {
    const { width, height, summary, marks } = scene;
    if (!(width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height)) ||
        typeof summary !== "string" || !summary.trim() || !Array.isArray(marks))
      throw new TypeError("CracktroViz: expected dimensions, a summary and marks");
    const ids = new Set();
    for (const m of marks) {
      if (!m || typeof m.id !== "string" || !m.id || ids.has(m.id))
        throw new TypeError(`CracktroViz: missing or duplicate mark id ${m?.id}`);
      ids.add(m.id);
      if (!Object.hasOwn(coords, m.kind)) throw new TypeError(`Unknown mark kind ${m.kind}`);
      for (const key of coords[m.kind]) finite(m[key], `${m.id}.${key}`);
      for (const key of ["r", "width", "height", "strokeWidth", "fontSize", "opacity"])
        if (m[key] !== undefined && (finite(m[key], key) < 0 || key === "opacity" && m[key] > 1))
          throw new RangeError(`Invalid ${m.id}.${key}`);
      if (m.kind === "polygon" || m.kind === "polyline") checkPoints(m.points, m.kind === "polygon" ? 3 : 2, m.id);
      if (m.via !== undefined) {
        if (!["circle", "text", "rect"].includes(m.kind) || m.angles !== undefined)
          throw new TypeError(`Expected Cartesian x,y for ${m.id}.via`);
        checkPoints(m.via, 1, m.id);
      }
      if (m.pointIds !== undefined && (!Array.isArray(m.pointIds) || m.pointIds.length !== m.points?.length ||
          m.pointIds.some(key => typeof key !== "string" || !key) || new Set(m.pointIds).size !== m.pointIds.length))
        throw new TypeError(`Expected unique vertex IDs for ${m.id}`);
      if (m.angles !== undefined && (!Array.isArray(m.angles) || m.pointIds ||
          m.angles.length !== (m.kind === "circle" || m.kind === "text" ? 1 : m.points?.length) ||
          !m.angles.every(Number.isFinite))) throw new TypeError(`Expected one polar angle per position for ${m.id}`);
      if (m.kind === "text" && typeof m.text !== "string") throw new TypeError(`Missing text for ${m.id}`);
      if (m.kind === "text" && m.anchor !== undefined && !["start", "middle", "end"].includes(m.anchor))
        throw new TypeError(`Invalid text anchor for ${m.id}`);
      for (const key of ["group", "label", "topology"]) if (m[key] !== undefined && typeof m[key] !== "string")
        throw new TypeError(`Invalid ${m.id}.${key}`);
      for (const paint of [m.fill, m.stroke]) if (paint !== undefined &&
          (typeof paint !== "string" || !/^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z]+|(?:rgb|hsl)a?\([0-9.,% /+-]+\)|var\(--[\w-]+\))$/i.test(paint)))
        throw new TypeError(`Invalid SVG paint for ${m.id}`);
    }
    return scene;
  }

  const clamp = t => Math.max(0, Math.min(1, finite(t, "progress")));
  function interpolate(from, to, progress) {
    const t = clamp(progress);
    if (t === 0) return from;
    if (t === 1) return to;
    const mix = (a, b, at = t) => a * (1 - at) + b * at;
    const fade = (m, alpha) => ({ ...m, opacity: (m.opacity ?? 1) * alpha });
    const width = mix(from.width, to.width), height = mix(from.height, to.height);
    function tween(a, b) {
      if (!a) return route(fade(b, t), a, b);
      const m = t < .5 ? a : b;
      if (a.kind !== b.kind || a.topology !== b.topology || a.points?.length !== b.points?.length ||
          !!a.angles !== !!b.angles || !!a.pointIds !== !!b.pointIds)
        return fade(m, Math.abs(2 * t - 1));
      const current = { ...m, opacity: mix(a.opacity ?? 1, b.opacity ?? 1) };
      for (const key of coords[b.kind]) current[key] = mix(a[key], b[key]);
      if (b.via) return route(current, a, b);
      if (a.angles) {
        current.angles = a.angles.map((angle, i) => mix(angle, b.angles[i]));
        const polar = ([x, y], [u, v], angle) => {
          const r = mix(Math.hypot(x - from.width / 2, y - from.height / 2), Math.hypot(u - to.width / 2, v - to.height / 2));
          return [width / 2 + r * Math.cos(angle), height / 2 + r * Math.sin(angle)];
        };
        if (a.points) current.points = a.points.map((p, i) => polar(p, b.points[i], current.angles[i]));
        else [current.x, current.y] = polar([a.x, a.y], [b.x, b.y], current.angles[0]);
      } else if (a.points) {
        const other = m === a ? b : a;
        const indices = other.pointIds && new Map(other.pointIds.map((key, i) => [key, i]));
        if (indices && !m.pointIds.every(key => indices.has(key))) return fade(m, Math.abs(2 * t - 1));
        current.points = m.points.map((p, i) => {
          const q = other.points[indices ? indices.get(m.pointIds[i]) : i];
          const [start, end] = m === a ? [p, q] : [q, p];
          return [mix(start[0], end[0]), mix(start[1], end[1])];
        });
      }
      return current;
    }
    function route(current, a, b) {
      if (!b.via) return current;
      const path = [...b.via, [b.x, b.y]];
      if (a) path.unshift([a.x, a.y]);
      const pos = t * (path.length - 1), i = Math.floor(pos);
      const [x, y] = path[i], [u, v] = path[i + 1];
      current.x = mix(x, u, pos - i);
      current.y = mix(y, v, pos - i);
      return current;
    }
    // Preserve target order, inserting exits before the next surviving source layer.
    const prior = new Map(from.marks.map((m, i) => [m.id, i]));
    const retained = new Set(to.marks.map(m => m.id)), marks = [];
    let cursor = 0;
    function exitsBefore(index) {
      while (cursor < index) {
        const m = from.marks[cursor++];
        if (!retained.has(m.id)) marks.push(fade(m, 1 - t));
      }
    }
    for (const b of to.marks) {
      const index = prior.get(b.id);
      if (index !== undefined) exitsBefore(index);
      marks.push(tween(from.marks[index], b));
    }
    exitsBefore(from.marks.length);
    return { width, height, summary: to.summary, marks };
  }

  function hitTest(scene, x, y, tolerance = 2) {
    finite(x, "x"); finite(y, "y");
    if (finite(tolerance, "tolerance") < 0) throw new RangeError("Expected nonnegative tolerance");
    function near([a,b], [u,v], r) {
      const dx = u - a, dy = v - b;
      const t = clamp(((x - a) * dx + (y - b) * dy) / (dx*dx + dy*dy || 1));
      return Math.hypot(x - a - t * dx, y - b - t * dy) <= r;
    }
    return scene.marks.findLast(m => {
      if (m.opacity === 0) return false;
      const open = m.kind === "line" || m.kind === "polyline";
      const stroke = (m.stroke ?? (open ? "currentColor" : "none")) === "none" ? 0 : m.strokeWidth ?? 1;
      const filled = !open && m.fill !== "none";
      if (!filled && !stroke) return false;
      const r = tolerance + stroke / 2;
      if (m.kind === "circle") {
        const d = Math.hypot(x - m.x, y - m.y);
        return filled ? d <= m.r + r : Math.abs(d - m.r) <= r;
      }
      if (m.kind === "line") return near([m.x1,m.y1], [m.x2,m.y2], r);
      if (m.kind === "rect") {
        const d = Math.min(x - m.x, y - m.y, m.x + m.width - x, m.y + m.height - y);
        return filled ? d >= -r : Math.abs(d) <= r;
      }
      if (!m.points) return false; // Text extents depend on the host's font.
      let inside = false;
      for (let i = m.kind === "polygon" ? 0 : 1; i < m.points.length; i++) {
        const p = m.points.at(i - 1), q = m.points[i];
        if (near(p, q, r)) return true;
        if ((p[1] > y) !== (q[1] > y) && x < p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])) inside = !inside;
      }
      return filled && inside;
    });
  }
  function select(scene, key) {
    if (typeof key === "string") return scene.marks.filter(m => m.id === key || m.group === key);
    if (typeof key?.group === "string" && key.id === undefined) return scene.marks.filter(m => m.group === key.group);
    if (typeof key?.id === "string" && key.group === undefined) return scene.marks.filter(m => m.id === key.id);
    throw new TypeError("Expected a selection key, {id} or {group}");
  }

  const element = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  function painter() {
    const root = element("svg");
    root.setAttribute("role", "img");
    root.setAttribute("data-cr-chart", "");
    root.setAttribute("width", "100%");
    root.setAttribute("height", "100%");
    const nodes = new Map();
    function draw({ width, height, summary, marks }) {
      root.setAttribute("viewBox", `0 0 ${width} ${height}`);
      root.setAttribute("aria-label", summary);
      let next = root.firstChild;
      for (const m of marks) {
        let node = nodes.get(m.id);
        if (node?.localName !== m.kind) {
          if (node === next) next = node.nextSibling;
          node?.remove();
          node = element(m.kind);
          nodes.set(m.id, node);
          node.setAttribute("data-viz-id", m.id);
          node.setAttribute("data-cr-chart-mark", "");
        }
        if (next === node) next = node.nextSibling;
        else root.insertBefore(node, next);
        const attr = (key, value) => {
          if (value === undefined) node.removeAttribute(key);
          else if (node.getAttribute(key) !== String(value)) node.setAttribute(key, value);
        };
        for (const key of coords[m.kind]) attr(m.kind === "circle" && key !== "r" ? `c${key}` : key, m[key]);
        if (m.points) attr("points", m.points.join(" "));
        if (m.kind === "text") {
          attr("dominant-baseline", "central");
          attr("text-anchor", m.anchor ?? "start");
          attr("font-size", m.fontSize ?? 14);
          if (node.textContent !== m.text) node.textContent = m.text;
        }
        const open = m.kind === "line" || m.kind === "polyline";
        attr("fill", m.fill ?? (open ? "none" : "currentColor"));
        attr("stroke", m.stroke ?? (open ? "currentColor" : "none"));
        attr("stroke-width", m.strokeWidth);
        attr("opacity", m.opacity);
        attr("data-viz-group", m.group);
        attr("data-viz-label", m.label);
      }
      while (next) {
        nodes.delete(next.getAttribute("data-viz-id"));
        const old = next;
        next = next.nextSibling;
        old.remove();
      }
      return root;
    }
    return { root, draw };
  }
  function svg(scene) {
    validate(scene);
    return painter().draw(scene);
  }

  // A job owns its worker: cancellation can interrupt even a synchronous clustering pass.
  async function run(engine, job, signal) {
    if (!engines.includes(engine)) throw new TypeError(`Unknown visualization engine ${engine}`);
    signal?.throwIfAborted();
    if (!source) throw new Error("CracktroViz: use layout() outside a browser; serve viz.js over HTTP(S) for workers");
    const worker = new Worker(new URL("viz-worker.js", source), { name: `cracktro-viz:${engine}` });
    let stop;
    try {
      return await new Promise((resolve, reject) => {
        stop = () => reject(signal.reason);
        signal?.addEventListener("abort", stop, { once: true });
        worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.result);
        worker.onmessageerror = () => reject(new Error("CracktroViz: invalid worker reply"));
        worker.onerror = e => reject(new Error(e.message || "CracktroViz: worker failed to load"));
        worker.postMessage({ engine, ...job });
      });
    } finally {
      signal?.removeEventListener("abort", stop);
      worker.terminate();
    }
  }
  /** @param {{signal?: AbortSignal}} [options] */
  async function compute(engine, config, options = {}) {
    return run(engine, { config }, options.signal);
  }
  /** @param {{signal?: AbortSignal}} [options] */
  async function transform(engine, method, args, options = {}) {
    if (typeof method !== "string" || !Array.isArray(args)) throw new TypeError("Expected a transform name and argument list");
    return run(engine, { method, args }, options.signal);
  }

  // The runtime owns visit, step and export clocks. No layout work in tick().
  const active = new WeakMap();
  function mount(host, output) {
    const { engine, progress, scenes } = output;
    let states = output.states;
    const count = (scenes ?? states)?.length;
    integer(count, "state count", 1, 64);
    if (!Array.isArray(scenes ?? states) || (scenes && (states || engine)))
      throw new TypeError("CracktroViz: supply scenes or engine and states, not both");
    if (!scenes && !engines.includes(engine)) throw new TypeError(`Unknown visualization engine ${engine}`);
    if (progress !== undefined && (typeof progress !== "string" || !/^--[\w-]+$/.test(progress)))
      throw new TypeError("CracktroViz: progress must name a graph signal such as --split");
    if (scenes) scenes.forEach(validate);
    let view, layouts, job, pending, frame, failure, last, backwards;
    function draw() {
      if (!layouts || !frame) return;
      let position;
      if (progress) position = clamp(frame.values[progress]) * (count - 1);
      else {
        const i = Math.min(frame.domains.step, count - 1);
        if (i < count - 1) backwards = false;
        const t = i === 0 || backwards || frame.domains.direction < 0 ? 1 : clamp(frame.values[`--reveal-${i}`] ?? 1);
        position = i - 1 + t;
      }
      if (position === last) return;
      last = position;
      const i = Math.floor(position);
      view.draw(position === i ? layouts[i] : interpolate(layouts[i], layouts[i + 1], position - i));
    }
    function load(configs) {
      if (!Array.isArray(configs) || configs.length !== count || scenes)
        throw new TypeError("CracktroViz: update must preserve the configured state count");
      job?.abort();
      states = configs;
      failure = undefined;
      const current = job = new AbortController();
      host.setAttribute("aria-busy", "true");
      pending = run(engine, { states: configs }, current.signal).then(result => {
        if (current.signal.aborted) return;
        layouts = result;
        last = undefined;
        draw();
      }).catch(error => {
        if (current.signal.aborted) return;
        failure = error;
        throw error;
      }).finally(() => {
        if (job === current) {
          pending = job = undefined;
          host.removeAttribute("aria-busy");
        }
      });
      return pending;
    }
    function leave() {
      job?.abort();
      host.removeAttribute("aria-busy");
      active.delete(host);
      view?.root.remove();
      view = layouts = job = pending = frame = last = failure = undefined;
    }
    function resume() {
      leave();
      active.set(host, load);
      view = painter();
      host.append(view.root);
      if (scenes) layouts = scenes;
      else return load(states);
    }
    return {
      enter(direction) {
        backwards = direction < 0;
        return resume();
      },
      resume,
      tick(_, sample) {
        if (frame === sample) return;
        frame = sample;
        draw();
      },
      remaining: () => pending ? 1 : 0,
      async still() {
        while (pending) await pending;
        if (failure) throw failure;
        draw();
      },
      leave,
    };
  }
  function update(host, states) {
    if (!active.has(host)) throw new Error("CracktroViz: inactive visualization");
    return active.get(host)(states);
  }
  /**
   * @param {CracktroViz.Engine | object} engineOrOptions
   * @returns {CracktroDeck.Stepper & {graph: CracktroDeck.SlideGraph}}
   */
  function story(engineOrOptions, config = undefined) {
    const worker = typeof engineOrOptions === "string";
    const { host, states, scenes, duration = 480, ...options } = worker ? config : engineOrOptions;
    const frames = worker ? states : scenes;
    if (!Array.isArray(frames) || "engine" in options ||
        (worker ? scenes !== undefined : states !== undefined || config !== undefined))
      throw new TypeError("CracktroViz: supply story({ host, scenes }) or story(engine, { host, states })");
    const count = integer(frames.length, worker ? "states" : "scenes", 2, 64) - 1;
    if (!Number.isSafeInteger(duration) || duration < 1) throw new RangeError("CracktroViz: expected positive integer duration in ms");
    const stepper = window.CracktroDeck.stepper(count, options);
    return { ...stepper, graph: {
      viz: worker ? { host, engine: engineOrOptions, states } : { host, scenes },
      operators: { construction: { op: "StepRise", params: { count } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: duration, value: 1 }],
      } },
      stepMs: duration, stillMs: 0,
    } };
  }

  const api = { engines, size, id, finite, integer, validate, interpolate, select, hitTest, svg, compute, transform, mount, update, story };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.CracktroViz = api;
})();
