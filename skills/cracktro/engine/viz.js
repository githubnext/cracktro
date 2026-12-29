// cracktro-runtime: viz.js
// Portable layouts have no DOM or clock. Only the SVG and slide adapters below need a document.
(() => {
  "use strict";

  const source = import.meta.url;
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

  const unit = new Set(["opacity", "fillOpacity", "strokeOpacity"]);
  const poseKeys = new Set(["x", "y", "r", "width", "height", "x1", "y1", "x2", "y2", "points", "rx", "rotate",
    "fill", "stroke", "strokeWidth", "fontSize", "opacity", "fillOpacity", "strokeOpacity"]);
  const styleText = {
    dash: /^\d+(?:\.\d+)?(?:[ ,]+\d+(?:\.\d+)?)*$/, fontFamily: /^[\w ,'"-]{1,120}$/,
    lineCap: /^(?:butt|round|square)$/, lineJoin: /^(?:miter|round|bevel)$/,
    className: /^-?[_a-zA-Z][\w-]*(?: -?[_a-zA-Z][\w-]*)*$/,
  };
  function validate(scene) {
    const { width, height, summary, marks, exits } = scene;
    if (!(width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height)) ||
        typeof summary !== "string" || !summary.trim() || !Array.isArray(marks))
      throw new TypeError("CracktroViz: expected dimensions, a summary and marks");
    const ids = new Set();
    for (const m of marks) {
      if (!m || typeof m.id !== "string" || !m.id || ids.has(m.id))
        throw new TypeError(`CracktroViz: missing or duplicate mark id ${m?.id}`);
      ids.add(m.id);
      checkMark(m);
      if (m.enter !== undefined) {
        if (!m.enter || typeof m.enter !== "object" || Array.isArray(m.enter) || !Object.keys(m.enter).every(key => poseKeys.has(key)))
          throw new TypeError(`Invalid ${m.id}.enter pose`);
        checkMark({ ...m, ...m.enter });
      }
    }
    if (exits !== undefined) {
      // Exit poses are destinations for marks that leave on the step into this scene; they are never painted settled.
      if (!Array.isArray(exits)) throw new TypeError("CracktroViz: exits must be an array of marks");
      const gone = new Set();
      for (const m of exits) {
        if (!m || typeof m.id !== "string" || !m.id || gone.has(m.id) || ids.has(m.id))
          throw new TypeError(`CracktroViz: invalid exit pose ${m?.id}`);
        gone.add(m.id);
        checkMark(m);
      }
    }
    return scene;
  }
  function checkMark(m) {
    {
      if (!Object.hasOwn(coords, m.kind)) throw new TypeError(`Unknown mark kind ${m.kind}`);
      for (const key of coords[m.kind]) finite(m[key], `${m.id}.${key}`);
      for (const key of ["r", "width", "height", "strokeWidth", "fontSize", "opacity", "rx", "fillOpacity", "strokeOpacity"])
        if (m[key] !== undefined && (finite(m[key], key) < 0 || unit.has(key) && m[key] > 1))
          throw new RangeError(`Invalid ${m.id}.${key}`);
      for (const [key, pattern] of Object.entries(styleText))
        if (m[key] !== undefined && (typeof m[key] !== "string" || !pattern.test(m[key]))) throw new TypeError(`Invalid ${m.id}.${key}`);
      if (m.fontWeight !== undefined && !(m.fontWeight === "normal" || m.fontWeight === "bold" ||
          Number.isInteger(m.fontWeight) && m.fontWeight >= 1 && m.fontWeight <= 1000))
        throw new TypeError(`Invalid ${m.id}.fontWeight`);
      if (m.rotate !== undefined && (m.kind !== "text" || !Number.isFinite(m.rotate))) throw new TypeError(`Invalid ${m.id}.rotate`);
      if (m.count !== undefined && (m.kind !== "text" || typeof m.count !== "boolean")) throw new TypeError(`Invalid ${m.id}.count`);
      if (m.window !== undefined && (!Array.isArray(m.window) || m.window.length !== 2 || !m.window.every(Number.isFinite) ||
          !(m.window[0] >= 0 && m.window[0] < m.window[1] && m.window[1] <= 1)))
        throw new RangeError(`Expected ${m.id}.window as [start, end] within [0, 1]`);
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
  }

  const clamp = t => Math.max(0, Math.min(1, finite(t, "progress")));
  const paintRgb = paint => {
    const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(paint ?? "")?.[1];
    if (hex) return (hex.length === 3 ? [...hex].map(c => c + c) : hex.match(/../g)).map(c => parseInt(c, 16));
    const rgb = /^rgb\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*\)$/i.exec(paint ?? "");
    return rgb ? rgb.slice(1).map(Number) : undefined;
  };
  const counted = text => /^(\D*?)(-?\d[\d,]*(?:\.\d+)?)(\D*)$/.exec(text);
  const styleDefaults = { rx: 0, strokeWidth: 1, fontSize: 14, fillOpacity: 1, strokeOpacity: 1, rotate: 0 };
  function interpolate(from, to, progress) {
    const t = clamp(progress);
    if (t === 0) return from;
    if (t === 1) return to;
    const mix = (a, b, at = t) => a * (1 - at) + b * at;
    const fade = (m, alpha) => ({ ...m, opacity: (m.opacity ?? 1) * alpha });
    // A mark's window is the part of this step during which it moves.
    const local = m => m?.window ? clamp((t - m.window[0]) / (m.window[1] - m.window[0])) : t;
    const width = mix(from.width, to.width), height = mix(from.height, to.height);
    function tween(a, b, s = local(b)) {
      if (!a && b.enter) a = { ...b, ...b.enter };
      if (!a) return route(fade(b, s), a, b, s);
      const m = s < .5 ? a : b;
      if (a.kind !== b.kind || a.topology !== b.topology || a.points?.length !== b.points?.length ||
          !!a.angles !== !!b.angles || !!a.pointIds !== !!b.pointIds)
        return fade(m, Math.abs(2 * s - 1));
      const current = { ...m, opacity: mix(a.opacity ?? 1, b.opacity ?? 1, s) };
      for (const key of coords[b.kind]) current[key] = mix(a[key], b[key], s);
      for (const [key, value] of Object.entries(styleDefaults))
        if (a[key] !== undefined || b[key] !== undefined) current[key] = mix(a[key] ?? value, b[key] ?? value, s);
      for (const key of ["fill", "stroke"]) {
        const p = paintRgb(a[key]), q = paintRgb(b[key]);
        if (p && q) current[key] = `rgb(${p.map((c, i) => Math.round(mix(c, q[i], s))).join(", ")})`;
      }
      if (b.count) {
        const p = counted(a.text), q = counted(b.text);
        if (p && q && p[1] === q[1] && p[3] === q[3]) {
          const digits = Math.max(...[p[2], q[2]].map(n => n.split(".")[1]?.length ?? 0));
          const n = mix(Number(p[2].replaceAll(",", "")), Number(q[2].replaceAll(",", "")), s);
          const grouped = p[2].includes(",") || q[2].includes(",");
          current.text = p[1] + n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: grouped }) + q[3];
        }
      }
      if (b.via) return route(current, a, b, s);
      if (a.angles) {
        current.angles = a.angles.map((angle, i) => mix(angle, b.angles[i], s));
        const polar = ([x, y], [u, v], angle) => {
          const r = mix(Math.hypot(x - from.width / 2, y - from.height / 2), Math.hypot(u - to.width / 2, v - to.height / 2), s);
          return [width / 2 + r * Math.cos(angle), height / 2 + r * Math.sin(angle)];
        };
        if (a.points) current.points = a.points.map((p, i) => polar(p, b.points[i], current.angles[i]));
        else [current.x, current.y] = polar([a.x, a.y], [b.x, b.y], current.angles[0]);
      } else if (a.points) {
        const other = m === a ? b : a;
        const indices = other.pointIds && new Map(other.pointIds.map((key, i) => [key, i]));
        if (indices && !m.pointIds.every(key => indices.has(key))) return fade(m, Math.abs(2 * s - 1));
        current.points = m.points.map((p, i) => {
          const q = other.points[indices ? indices.get(m.pointIds[i]) : i];
          const [start, end] = m === a ? [p, q] : [q, p];
          return [mix(start[0], end[0], s), mix(start[1], end[1], s)];
        });
      }
      return current;
    }
    function route(current, a, b, s) {
      if (!b.via) return current;
      const path = [...b.via, [b.x, b.y]];
      if (a) path.unshift([a.x, a.y]);
      const pos = s * (path.length - 1), i = Math.min(Math.floor(pos), path.length - 2);
      const [x, y] = path[i], [u, v] = path[i + 1];
      current.x = mix(x, u, pos - i);
      current.y = mix(y, v, pos - i);
      return current;
    }
    // Preserve target order, inserting exits before the next surviving source layer.
    const prior = new Map(from.marks.map((m, i) => [m.id, i]));
    const retained = new Set(to.marks.map(m => m.id)), marks = [];
    const poses = new Map((to.exits ?? []).map(m => [m.id, m]));
    let cursor = 0;
    function exitsBefore(index) {
      while (cursor < index) {
        const m = from.marks[cursor++];
        if (retained.has(m.id)) continue;
        const pose = poses.get(m.id);
        marks.push(pose ? tween(m, pose) : fade(m, 1 - t));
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

  function emphasize(scene, selection, options = {}) {
    validate(scene);
    const { activeOpacity = 1, mutedOpacity = .22, stroke, strokeWidth, preserve = [] } = options;
    if (finite(activeOpacity, "activeOpacity") < 0 || activeOpacity > 1 ||
        finite(mutedOpacity, "mutedOpacity") < 0 || mutedOpacity > 1)
      throw new RangeError("CracktroViz: emphasis opacities must be within [0, 1]");
    if (!Array.isArray(preserve)) throw new TypeError("CracktroViz: preserve must be an array of ids or groups");
    const keys = Array.isArray(selection) ? selection : [selection];
    if (!keys.length) throw new RangeError("CracktroViz: expected at least one selection key");
    const matched = new Set(keys.flatMap(key => select(scene, key).map(m => m.id)));
    const kept = new Set(preserve);
    const marks = scene.marks.map(m => {
      if (matched.has(m.id)) {
        const next = { ...m, opacity: clamp((m.opacity ?? 1) * activeOpacity) };
        if (stroke !== undefined) next.stroke = stroke;
        if (strokeWidth !== undefined) next.strokeWidth = strokeWidth;
        return next;
      }
      if (kept.has(m.id) || (m.group !== undefined && kept.has(m.group))) return { ...m };
      return { ...m, opacity: clamp((m.opacity ?? 1) * mutedOpacity) };
    });
    return validate({ ...scene, marks });
  }

  function stageTransition(from, to, options = {}) {
    validate(from);
    validate(to);
    const { summary = `${from.summary} -> ${to.summary}` } = options;
    if (typeof summary !== "string" || !summary.trim()) throw new TypeError("CracktroViz: expected nonempty stage summary");
    const sourceById = new Map(from.marks.map(m => [m.id, m]));
    const compatible = (a, b) => a && a.kind === b.kind && a.topology === b.topology &&
      a.points?.length === b.points?.length && !!a.angles === !!b.angles && !!a.pointIds === !!b.pointIds;
    const sharedIds = new Set();
    const bridgeMarks = [];
    for (const b of to.marks) {
      const a = sourceById.get(b.id);
      if (!compatible(a, b)) continue;
      sharedIds.add(b.id);
      const { enter: _, ...rest } = b;
      bridgeMarks.push({ ...rest, window: [.15, .85] });
    }
    const bridgeExits = from.marks.filter(m => !sharedIds.has(m.id)).map(m => {
      const { enter: _, window: __, count: ___, ...rest } = m;
      return { ...rest, opacity: 0, window: [0, .4] };
    });
    const nextMarks = to.marks.map(b => sharedIds.has(b.id)
      ? b
      : { ...b, enter: b.enter ?? { opacity: 0 }, window: b.window ?? [.2, 1] });
    const bridge = validate({
      width: (from.width + to.width) / 2,
      height: (from.height + to.height) / 2,
      summary: summary.trim(),
      marks: bridgeMarks,
      ...(bridgeExits.length ? { exits: bridgeExits } : {}),
    });
    const settled = validate({ ...to, marks: nextMarks });
    return [from, bridge, settled];
  }

  const MILESTONE_KINDS = ["discovery", "feasible", "rewire", "prune", "failure", "structural", "convergence"];
  function milestones(trace, options = {}) {
    if (!Array.isArray(trace)) throw new TypeError("CracktroViz: trace must be an array of states");
    integer(trace.length, "trace length", 1, 100000);
    const { maxStates = 12, kindKey = "kind", objectiveKey = "objective", goal = "min", minImprovement = 0 } = options;
    integer(maxStates, "maxStates", 2, 64);
    if (goal !== "min" && goal !== "max") throw new TypeError('CracktroViz: goal must be "min" or "max"');
    if (finite(minImprovement, "minImprovement") < 0) throw new RangeError("CracktroViz: minImprovement must be nonnegative");
    const last = trace.length - 1;
    const tagOf = (state, i) => {
      const raw = state && typeof state === "object" ? state[kindKey] : undefined;
      if (typeof raw === "string" && raw.trim()) return raw.trim();
      return i === 0 ? "initial" : i === last ? "convergence" : "step";
    };
    if (trace.length <= maxStates) {
      const indices = trace.map((_, i) => i);
      return { states: trace.slice(), indices, kinds: indices.map(i => tagOf(trace[i], i)), totalSteps: trace.length };
    }
    const firstByKind = new Map();
    const improvements = [];
    let bestObj = goal === "min" ? Infinity : -Infinity;
    let bestGap = Infinity;
    let firstFeasible = -1;
    for (let i = 0; i <= last; i++) {
      const s = trace[i];
      const kind = s && typeof s === "object" ? s[kindKey] : undefined;
      if (typeof kind === "string" && MILESTONE_KINDS.includes(kind) && !firstByKind.has(kind) && i > 0 && i < last)
        firstByKind.set(kind, i);
      const val = s && typeof s === "object" ? s[objectiveKey] : undefined;
      if (Number.isFinite(val)) {
        if (firstFeasible < 0) {
          firstFeasible = i;
          bestObj = val;
        } else {
          const delta = goal === "min" ? bestObj - val : val - bestObj;
          if (delta > minImprovement) {
            improvements.push({ index: i, delta, kind: "improvement" });
            bestObj = val;
          }
        }
      }
      if (s && typeof s === "object" && Number.isFinite(s.upperBound) && Number.isFinite(s.lowerBound)) {
        const gap = s.upperBound - s.lowerBound;
        if (gap >= 0 && bestGap - gap > minImprovement) {
          if (i > 0 && i < last) improvements.push({ index: i, delta: bestGap - gap, kind: "improvement" });
          bestGap = gap;
        } else if (bestGap === Infinity && gap >= 0) bestGap = gap;
      }
    }
    const chosen = new Map([[0, tagOf(trace[0], 0)], [last, tagOf(trace[last], last)]]);
    const anchors = [
      ...(firstFeasible > 0 && firstFeasible < last ? [[firstFeasible, firstByKind.get("feasible") === firstFeasible ? "feasible" : tagOf(trace[firstFeasible], firstFeasible) === "step" ? "feasible" : tagOf(trace[firstFeasible], firstFeasible)]] : []),
      ...MILESTONE_KINDS.filter(k => firstByKind.has(k)).map(k => [firstByKind.get(k), k]),
    ];
    for (const [idx, kind] of anchors) {
      if (chosen.size >= maxStates) break;
      if (!chosen.has(idx)) chosen.set(idx, kind);
    }
    improvements.sort((a, b) => b.delta - a.delta || a.index - b.index);
    for (const { index, kind } of improvements) {
      if (chosen.size >= maxStates) break;
      if (!chosen.has(index)) chosen.set(index, kind);
    }
    const indices = [...chosen.keys()].sort((a, b) => a - b);
    return {
      states: indices.map(i => trace[i]),
      indices,
      kinds: indices.map(i => chosen.get(i)),
      totalSteps: trace.length,
    };
  }

  const element = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  // An adopted root (a build-time poster) keeps its marks; draws then update them in place.
  function painter(root = element("svg")) {
    root.setAttribute("role", "img");
    root.setAttribute("data-cr-chart", "");
    root.setAttribute("width", "100%");
    root.setAttribute("height", "100%");
    const nodes = new Map();
    for (const node of root.children) if (node.hasAttribute("data-viz-id")) nodes.set(node.getAttribute("data-viz-id"), node);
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
          attr("font-weight", m.fontWeight);
          attr("font-family", m.fontFamily);
          attr("transform", m.rotate ? `rotate(${m.rotate} ${m.x} ${m.y})` : undefined);
          if (node.textContent !== m.text) node.textContent = m.text;
        }
        if (m.kind === "rect") attr("rx", m.rx);
        const open = m.kind === "line" || m.kind === "polyline";
        attr("fill", m.fill ?? (open ? "none" : "currentColor"));
        attr("stroke", m.stroke ?? (open ? "currentColor" : "none"));
        attr("stroke-width", m.strokeWidth);
        attr("stroke-dasharray", m.dash);
        attr("stroke-linecap", m.lineCap);
        attr("stroke-linejoin", m.lineJoin);
        attr("fill-opacity", m.fillOpacity);
        attr("stroke-opacity", m.strokeOpacity);
        attr("opacity", m.opacity);
        attr("class", m.className);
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
    const worker = new Worker(new URL("viz-worker.js", source), { type: "module", name: `cracktro-viz:${engine}` });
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
    const { engine, progress } = output;
    let currentScenes = output.scenes;
    let states = output.states;
    const count = (currentScenes ?? states)?.length;
    integer(count, "state count", 1, 64);
    if (!Array.isArray(currentScenes ?? states) || (currentScenes && (states || engine)))
      throw new TypeError("CracktroViz: supply scenes or engine and states, not both");
    if (!currentScenes && !engines.includes(engine)) throw new TypeError(`Unknown visualization engine ${engine}`);
    if (progress !== undefined && (typeof progress !== "string" || !/^--[\w-]+$/.test(progress)))
      throw new TypeError("CracktroViz: progress must name a graph signal such as --split");
    if (currentScenes) currentScenes.forEach(validate);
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
      if (!Array.isArray(configs) || configs.length !== count)
        throw new TypeError("CracktroViz: update must preserve the configured state count");
      if (currentScenes) {
        configs.forEach(validate);
        currentScenes = layouts = configs;
        last = undefined;
        draw();
        return Promise.resolve();
      }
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
      // A poster is the slide's build-time baseline: restore it rather than leaving an empty host.
      if (view?.root.hasAttribute("data-cr-poster") && output.scenes) view.draw(output.scenes[0]);
      else view?.root.remove();
      view = layouts = job = pending = frame = last = failure = undefined;
    }
    function resume() {
      leave();
      active.set(host, load);
      const poster = [...host.children].find(node => node.localName === "svg" && node.hasAttribute("data-cr-poster"));
      view = painter(poster);
      if (!poster) host.append(view.root);
      if (currentScenes) layouts = currentScenes;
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

  const api = {
    engines, size, id, finite, integer, validate, interpolate, select, emphasize, stageTransition, milestones,
    hitTest, svg, compute, transform, mount, update, story,
  };
  globalThis.CracktroViz = api;
})();

export default globalThis.CracktroViz;
