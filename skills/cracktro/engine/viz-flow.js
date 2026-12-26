// Weighted, directed ribbons. Geometry only; see visualizations/flow.md.
/** @import * as CracktroFlow from "./viz-flow.js" */
(() => {
  "use strict";

  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const COLORS = ["#0072b2", "#a04c00", "#007052", "#874e77", "#6352a0", "#a63c3a"];
  const KINDS = { sankey: "Sankey", alluvial: "Alluvial", "parallel-sets": "Parallel sets", chord: "Chord" };
  const MAX_STAGES = 16, MAX_RIBBONS = 1024;
  const SIDE = 32, ARC = 12;

  function text(s, name) {
    if (typeof s !== "string" || !s.trim() || s.length > 128)
      throw new TypeError(`${name} must be a nonempty string of at most 128 characters`);
    return s;
  }

  function list(items, name, limit) {
    if (!Array.isArray(items) || items.length > limit)
      throw new RangeError(`${name} must be an array of at most ${limit} items`);
    return items;
  }

  /** @param {CracktroFlow.Config} config */
  function read({ nodes, links, stages, paths, missing = "error", conservation = "report" }, cohorts) {
    if (missing !== "error" && missing !== "omit") throw new TypeError("Expected missing: error or omit");
    if (conservation !== "report" && conservation !== "strict") throw new TypeError("Expected conservation: report or strict");
    const byId = new Map(), ids = new Set(), rows = new Map(), ribbons = [];
    let omitted = 0;
    function add(id, label, stage) {
      if (byId.has(id)) throw new Error(`Duplicate node: ${id}`);
      if (byId.size >= 256) throw new RangeError("At most 256 flow nodes");
      const node = { id, label, stage, in: [], out: [], incoming: 0, outgoing: 0, fill: COLORS[byId.size % COLORS.length] };
      byId.set(id, node);
      return node;
    }
    if (cohorts) {
      if (links !== undefined || nodes !== undefined) throw new TypeError("Use stages and paths, not nodes or links");
      list(stages, "stages", MAX_STAGES);
      if (stages.length < 2 || new Set(stages).size !== stages.length) throw new Error("Expected at least two distinct stages");
      for (const stage of stages) text(stage, "stage");
    } else {
      if (paths !== undefined || stages !== undefined) throw new TypeError("Use links, not stages or paths");
      if (nodes !== undefined) for (const node of list(nodes, "nodes", 256)) {
        const id = text(node?.id, "node id");
        add(id, node.label === undefined ? id : text(node.label, "label"), 0);
      }
    }

    for (const row of list(cohorts ? paths : links, cohorts ? "paths" : "links", MAX_RIBBONS)) {
      const { id, value } = row;
      const categories = cohorts ? row.categories : [row.source, row.target];
      if (cohorts && (!Array.isArray(categories) || categories.length !== stages.length))
        throw new TypeError("Expected one category per stage");
      for (const s of categories) {
        if (cohorts && s === null) continue;
        text(s, cohorts ? "category" : "node id");
        if (nodes !== undefined && !byId.has(s)) throw new Error(`Unknown node: ${s}`);
      }
      if (value !== null && V.finite(value, "flow value") < 0) throw new RangeError("Flow values must be nonnegative");
      if (id !== undefined) {
        text(id, "row id");
        if (ids.has(id)) throw new Error(`Duplicate flow id: ${id}`);
        ids.add(id);
      }
      if (value === null || categories.includes(null)) {
        if (missing === "error" || conservation === "strict") throw new Error("Missing flow data; cannot establish conservation");
        omitted++;
        continue;
      }
      const key = V.id("flow", cohorts ? "path" : "link", ...(id === undefined ? categories : [id]));
      const previous = rows.get(key);
      rows.set(key, { categories, value: V.finite((previous?.value ?? 0) + value, "aggregate flow"), id });
    }
    if (cohorts && rows.size * (stages.length - 1) > MAX_RIBBONS) throw new RangeError(`At most ${MAX_RIBBONS} ribbons`);

    for (const [key, { categories, value, id }] of rows) {
      const path = categories.map((s, i) => {
        const key = cohorts ? V.id(stages[i], s) : s;
        return byId.get(key) || add(key, s, cohorts ? i : 0);
      });
      const names = path.map(n => cohorts ? `${stages[n.stage]}: ${n.label}` : n.label);
      const label = `${id === undefined ? "" : `${id}: `}${names.join(cohorts ? ", " : " to ")}: ${value}`;
      for (let i = 1; i < path.length; i++) {
        const source = path[i - 1], target = path[i];
        const edge = {
          id: cohorts ? V.id(key, stages[i - 1], stages[i]) : key, source, target, value,
          group: cohorts ? key : source.id, path, label, order: ribbons.length,
        };
        source.out.push(edge);
        target.in.push(edge);
        source.outgoing = V.finite(source.outgoing + value, "outgoing total");
        target.incoming = V.finite(target.incoming + value, "incoming total");
        ribbons.push(edge);
      }
    }
    const imbalances = [];
    for (const n of byId.values()) {
      n.net = n.incoming - n.outgoing;
      n.status = !n.in.length ? (n.out.length ? "source" : "isolated") : !n.out.length ? "sink"
        : Math.abs(n.net) <= 1e-9 * Math.max(n.incoming, n.outgoing) ? "balanced" : "unbalanced";
      if (n.status === "unbalanced") {
        if (conservation === "strict") throw new Error(`Unbalanced node ${n.id}: ${n.incoming} in, ${n.outgoing} out`);
        imbalances.push(n.id);
      }
      const name = cohorts ? `${stages[n.stage]}: ${n.label}` : n.label;
      n.description = `${name} (${n.status}): ${n.incoming} in, ${n.outgoing} out`;
    }
    return { nodes: [...byId.values()], ribbons, omitted, imbalances };
  }

  function layers(nodes, ribbons, stages) {
    let count = stages?.length || 1;
    if (!stages) {
      const queue = nodes.filter(n => !n.in.length);
      for (const n of nodes) n.pending = n.in.length;
      for (const n of queue) {
        count = Math.max(count, n.stage + 1);
        for (const { target } of n.out) {
          target.stage = Math.max(target.stage, n.stage + 1);
          if (!--target.pending) queue.push(target);
        }
      }
      if (queue.length !== nodes.length) throw new Error("Sankey requires an acyclic graph; use chord for cycles");
      if (count > MAX_STAGES) throw new RangeError(`At most ${MAX_STAGES} Sankey stages`);
      for (const n of nodes) if (n.in.length && !n.out.length) n.stage = count - 1;
    }
    const columns = Array.from({ length: count }, () => []);
    for (const n of nodes) columns[n.stage].push(n);
    // Reserve a real lane at each skipped column, not a curve through unrelated nodes.
    for (const e of ribbons) {
      e.route = [e.source];
      for (let stage = e.source.stage + 1; stage < e.target.stage; stage++) {
        const via = { stage, in: [e], out: [e], incoming: e.value, outgoing: e.value };
        columns[stage].push(via);
        e.route.push(via);
      }
      e.route.push(e.target);
    }
    return columns;
  }

  // Two ribbons cross when their ports alternate around a circle (or a column pair).
  // A Fenwick tree counts still-open ribbons that started after the one closing.
  function crossings(ports) {
    const open = new Map(), tree = new Int32Array(ports.length + 1);
    let count = 0;
    for (let i = 1; i <= ports.length; i++) {
      const e = ports[i - 1];
      if (!e.value) continue;
      const start = open.get(e);
      if (start) {
        count += open.size;
        for (let k = start; k; k -= k & -k) count -= tree[k];
        open.delete(e);
      } else open.set(e, i);
      for (let k = start || i; k < tree.length; k += k & -k) tree[k] += start ? -1 : 1;
    }
    return count;
  }

  function rank(column) {
    column.forEach((n, i) => { n.rank = i; });
  }

  function layeredCost(columns, cohorts) {
    columns.forEach(rank);
    function pathOrder(a, b) {
      for (let i = 0; i < a.path.length; i++) {
        const d = a.path[i].rank - b.path[i].rank;
        if (d) return d;
      }
      return a.order - b.order;
    }
    let count = 0;
    for (const [i, column] of columns.entries()) {
      for (const n of column) {
        // Cohorts must occupy the same slot entering and leaving a shared category.
        for (const [edges, stage] of [[n.in, i - 1], [n.out, i + 1]]) {
          edges.sort(cohorts ? pathOrder : (a, b) =>
            a.route[stage - a.source.stage].rank - b.route[stage - b.source.stage].rank || a.order - b.order);
        }
      }
      if (i) count += crossings(columns[i - 1].flatMap(n => n.out).concat(column.flatMap(n => n.in).reverse()));
    }
    return count;
  }

  function circularCost([nodes]) {
    rank(nodes);
    for (const n of nodes) {
      n.ports = [
        ...n.out.map(e => ({ e, other: e.target, side: "sourceStart" })),
        ...n.in.map(e => ({ e, other: e.source, side: "targetStart" })),
      ];
      const distance = p => (n.rank - p.other.rank + nodes.length) % nodes.length;
      n.ports.sort((a, b) => distance(a) - distance(b) ||
        (a.e.order - b.e.order) * (n.rank > a.other.rank ? -1 : 1));
    }
    return crossings(nodes.flatMap(n => n.ports.map(p => p.e)));
  }

  function minimize(columns, iterations, circular, cohorts) {
    const cost = circular ? circularCost : layeredCost;
    const before = cost(columns, cohorts);
    let after = before, best = columns;
    for (let pass = 0; pass < iterations && after; pass++) {
      columns = columns.map(col => col.slice());
      const backward = pass % 2, step = backward ? -1 : 1;
      const order = backward ? columns.slice().reverse() : columns;
      for (const [i, col] of order.entries()) {
        if (!circular && !i) continue;
        for (const n of col) {
          if (circular) {
            const total = V.finite(n.incoming + n.outgoing, "incident total");
            const mean = total ? n.ports.reduce((s, p) => s + p.e.value / total * p.other.rank, 0) : n.rank;
            n.score = (n.rank + mean) / 2;
          } else {
            const total = backward ? n.outgoing : n.incoming;
            const edges = backward ? n.out : n.in;
            n.score = total ? edges.reduce((s, e) =>
              s + e.value / total * e.route[n.stage - step - e.source.stage].rank, 0) : n.rank;
          }
        }
        col.sort((a, b) => a.score - b.score);
        rank(col);
      }
      const candidate = cost(columns, cohorts);
      if (candidate < after) { after = candidate; best = columns; }
    }
    if (columns !== best) cost(best, cohorts);
    return { columns: best, crossings: { before, after } };
  }

  function caption(labels, id, text, x, y, anchor, room, fill = "currentColor", angle = undefined) {
    if (text.length * 9 <= room) labels.push({
      id: V.id("flow", "caption", id), label: text, kind: "text", text, x, y, anchor, fontSize: 12, fill,
      ...(angle === undefined ? {} : { angles: [angle] }),
    });
  }

  function bands(scene, columns, stages, vertical) {
    const along = vertical ? scene.height : scene.width, across = vertical ? scene.width : scene.height;
    const header = !stages ? 0 : Math.min(across * 0.24, vertical ? 100 : 26);
    const run = along * 0.94, room = across * 0.94 - header;
    const bar = Math.min(vertical ? 22 : 16, run / (2 * columns.length));
    const pitch = columns.length > 1 ? (run - bar) / (columns.length - 1) : 0;
    const maxRows = Math.max(1, ...columns.map(col => col.length));
    const gap = Math.min(14, room * 0.4 / maxRows);
    const available = room - (maxRows - 1) * gap;
    const weight = n => Math.max(n.incoming, n.outgoing);
    const total = Math.max(0, ...columns.map(col => V.finite(col.reduce((s, n) => s + weight(n), 0), "column total")));
    const span = v => total ? v / total * available : 0;
    /** @type {CracktroViz.Mark[]} */
    const marks = [], labels = [];
    for (const [i, column] of columns.entries()) {
      const axis = along * 0.03 + i * pitch, last = i === columns.length - 1;
      if (stages && header >= 20 && pitch >= 20) {
        const id = V.id("stage", stages[i]);
        if (vertical) caption(labels, id, stages[i], across * 0.03, axis + bar / 2, "start", header - 6);
        else caption(labels, id, stages[i], axis + bar / 2, across * 0.03 + header / 2,
          !i ? "start" : last ? "end" : "middle", pitch / 2 - 4);
      }
      const used = column.reduce((s, n) => s + span(weight(n)), 0) + (column.length - 1) * gap;
      let start = across * 0.03 + header + (room - used) / 2;
      for (const n of column) {
        n.axis = axis;
        n.start = start;
        n.span = span(weight(n));
        start += n.span + gap;
        if (n.id === undefined) continue;
        for (const [edges, side] of [[n.in, "targetStart"], [n.out, "sourceStart"]]) {
          let cursor = n.start;
          for (const e of edges) {
            e[side] = cursor;
            e.span = span(e.value);
            cursor += e.span;
          }
        }
        const id = V.id("flow", "node", n.id);
        const rect = vertical ? { x: n.start, y: axis, width: n.span, height: bar }
          : { x: axis, y: n.start, width: bar, height: n.span };
        marks.push({ id, label: n.description, kind: "rect", ...rect, fill: n.fill, opacity: n.span ? 1 : 0 });
        if (vertical && bar >= 16)
          caption(labels, id, n.label, n.start + n.span / 2, axis + bar / 2, "middle", n.span - 8, "#ffffff");
        if (!vertical && n.span >= 16)
          caption(labels, id, n.label, last ? axis - 5 : axis + bar + 5, n.start + n.span / 2,
            last ? "end" : "start", (pitch - bar) / 2 - 8);
      }
    }
    // Adjacent bands must use the same piecewise-linear easing, including bypasses.
    const knots = columns.map(column => Math.min(SIDE, ...column.flatMap(n =>
      n.out.map(e => Math.floor(SIDE / (e.route.length - 1))))));
    function outline(e) {
      const legs = e.route.length - 1;
      /** @type {CracktroViz.Point[]} */
      const boundary = new Array(2 * SIDE);
      let k = 0;
      function add(x, y) {
        boundary[k] = vertical ? [y, x] : [x, y];
        boundary[boundary.length - 1 - k] = vertical ? [y + e.span, x] : [x, y + e.span];
        k++;
      }
      for (let i = 0; i < legs; i++) {
        const a = e.route[i], b = e.route[i + 1];
        const from = i ? a.start : e.sourceStart, to = i + 1 === legs ? e.targetStart : b.start;
        const count = knots[a.stage], samples = Math.floor(SIDE * (i + 1) / legs) - k;
        const at = t => vertical ? t : t * t * (3 - 2 * t);
        const point = (t, u) => add(a.axis + bar + (b.axis - a.axis - bar) * t, from + (to - from) * u);
        point(0, 0);
        for (let j = 1; j < count; j++) {
          const start = (j - 1) / (count - 1), end = j / (count - 1);
          // Subdivide the shared chord, not the curve, to keep the fixed vertex budget.
          const parts = Math.round(end * (samples - 1)) - Math.round(start * (samples - 1));
          for (let s = 1; s < parts; s++)
            point(start + (end - start) * (s / parts), at(start) + (at(end) - at(start)) * (s / parts));
          point(end, at(end));
        }
      }
      return { points: boundary };
    }
    return { marks, labels, outline };
  }

  function wheel({ width, height }, nodes) {
    const cx = width / 2, cy = height / 2, outer = Math.min(width * 0.36, height * 0.4);
    const inner = outer - Math.min(16, outer * 0.12);
    const gap = Math.min(0.055, Math.PI / (nodes.length || 1));
    const total = V.finite(nodes.reduce((s, n) => s + n.incoming + n.outgoing, 0), "chord total");
    const span = v => total ? v / total * (2 * Math.PI - nodes.length * gap) : 0;
    /** @returns {CracktroViz.Point} */
    const polar = (angle, r) => [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    /** @type {CracktroViz.Mark[]} */
    const marks = [], labels = [];
    let angle = -Math.PI / 2 + gap / 2;
    for (const n of nodes) {
      n.start = angle;
      n.span = span(n.incoming + n.outgoing);
      let cursor = angle;
      for (const { e, side } of n.ports) {
        e[side] = cursor;
        e.span = span(e.value);
        cursor += e.span;
      }
      const arc = Array.from({ length: SIDE + 1 }, (_, j) => angle + n.span * (j / SIDE));
      const angles = arc.concat(arc.slice().reverse());
      const id = V.id("flow", "node", n.id), mid = angle + n.span / 2;
      marks.push({ id, label: n.description, kind: "polygon", angles,
        points: angles.map((a, i) => polar(a, i <= SIDE ? outer : inner)),
        fill: n.fill, opacity: n.span ? 1 : 0 });
      if (outer >= 80 && n.span * outer >= 20) {
        const [x, y] = polar(mid, outer + 8);
        caption(labels, id, n.label, x, y, x < cx ? "end" : "start", Math.min(x, width - x) - 4, "currentColor", mid);
      }
      angle += n.span + gap;
    }
    function outline(e) {
      /** @type {CracktroViz.Point[]} */
      const points = [];
      const angles = [], turn = 2 * Math.PI;
      const head = Math.min(9, inner * 0.1, inner * e.span / 3);
      function curve(start, r, end, s) {
        const [x, y] = polar(start, r), [u, v] = polar(end, s);
        for (let i = 0; i < SIDE - ARC; i++) {
          const t = i / (SIDE - ARC), a = (1 - t) ** 2, b = t * t;
          const dx = (x - cx) * a + (u - cx) * b, dy = (y - cy) * a + (v - cy) * b;
          points.push([cx + dx, cy + dy]);
          // Keep the winding of the ports, even across atan2's branch cut.
          const theta = Math.atan2(dy, dx), reference = start + (end - start) * t;
          angles.push(theta + turn * Math.round((reference - theta) / turn));
        }
      }
      function port(start, inset) {
        for (let i = 0; i < ARC; i++) {
          const angle = start + e.span * (i / ARC);
          angles.push(angle);
          points.push(polar(angle, i === ARC / 2 ? inner : inner - inset));
        }
      }
      curve(e.sourceStart + e.span, inner, e.targetStart, inner - head);
      port(e.targetStart, head);
      curve(e.targetStart + e.span, inner - head, e.sourceStart, inner);
      port(e.sourceStart, 0);
      return { points, angles };
    }
    return { marks, labels, outline };
  }

  /** @param {CracktroFlow.Config} config @returns {CracktroFlow.Scene} */
  function layout(config) {
    const size = V.size(config);
    const { kind = "sankey", stages, iterations = 6 } = config;
    if (typeof kind !== "string" || !Object.hasOwn(KINDS, kind)) throw new TypeError("Unknown flow kind");
    V.integer(iterations, "iterations", 0, 16);
    const circular = kind === "chord", cohorts = kind === "alluvial" || kind === "parallel-sets";
    const { nodes, ribbons, omitted, imbalances } = read(config, cohorts);
    const initial = circular ? [nodes] : layers(nodes, ribbons, stages);
    const { columns, crossings } = minimize(initial, iterations, circular, cohorts);
    if (cohorts) initial[0].forEach((n, i) => { n.fill = COLORS[i % COLORS.length]; });
    const geometry = circular ? wheel(size, columns[0]) : bands(size, columns, stages, kind === "parallel-sets");
    /** @type {CracktroViz.Mark[]} */
    const marks = ribbons.map(e => ({
      id: e.id, label: e.label, group: e.group, kind: "polygon", topology: kind, ...geometry.outline(e),
      fill: e.path[0].fill, opacity: e.span ? 0.48 : 0,
    }));
    marks.push(...geometry.marks, ...geometry.labels);
    let summary = `${KINDS[kind]}: ${nodes.length} nodes, ${ribbons.length} ribbons.`;
    const largest = ribbons.reduce((best, e) => !best || e.value > best.value ? e : best, null);
    summary += largest?.value ? ` Largest observed ${cohorts ? "path" : "link"}: ${largest.label}.` : " No positive flow.";
    if (omitted) summary += ` ${omitted} missing rows omitted; balances cover observed data only.`;
    if (imbalances.length) summary += ` ${imbalances.length} unbalanced nodes.`;
    return {
      ...size, kind, marks, summary, crossings, omitted, imbalances,
      nodes: nodes.map(({ id, label, stage, incoming, outgoing, net, status, start, span }) =>
        ({ id, label, stage, incoming, outgoing, net, status, start, span })),
      ribbons: ribbons.map(({ id, group, source, target, value, sourceStart, targetStart, span }) =>
        ({ id, group, source: source.id, target: target.id, value, sourceStart, targetStart, span })),
    };
  }

  const api = { layout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.flow = api;
})();
