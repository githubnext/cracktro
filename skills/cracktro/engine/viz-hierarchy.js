// Portable tree partitions, tilings and packings. See visualizations/hierarchy.md.
/** @import * as CracktroHierarchy from "./viz-hierarchy.js" */
(() => {
  "use strict";
  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const LIMIT = 2048, TAU = 2 * Math.PI, GOLDEN = (Math.sqrt(5) - 1) / 2;
  const colors = ["#2285bd", "#d77727", "#269787", "#9463bb", "#bd5379", "#789c38"];
  const titles = { treemap: "Treemap", icicle: "Icicle", sunburst: "Sunburst", pack: "Circle packing", radial: "Radial tree" };

  /** @param {readonly CracktroHierarchy.Interval[]} [previous] */
  function history(previous = []) {
    if (!Array.isArray(previous) || previous.length > LIMIT)
      throw new RangeError(`previous must be an array of at most ${LIMIT} hierarchy nodes`);
    const entries = new Map();
    for (const item of previous) {
      if (typeof item?.id !== "string" || !item.id.trim() || entries.has(item.id) ||
          !(item.parent === null || typeof item.parent === "string"))
        throw new TypeError("Expected unique previous node IDs and their parent IDs");
      const { row, vertical, bearing } = item;
      if (row !== undefined || vertical !== undefined) {
        V.integer(row, "previous row", 0, LIMIT - 1);
        if (typeof vertical !== "boolean") throw new TypeError("Expected a previous row orientation");
      }
      if (bearing !== undefined) V.finite(bearing, "previous bearing");
      entries.set(item.id, { parent: item.parent, rank: entries.size, row, vertical, bearing });
    }
    return entries;
  }

  /** @param {CracktroHierarchy.PartitionConfig} config */
  function prepare({ root, focus, previous }, topology = false) {
    const old = history(previous), byId = new Map();
    function visit(source, parent, depth) {
      if (depth > 64) throw new RangeError("Hierarchy depth exceeds 64");
      if (byId.size === LIMIT) throw new RangeError(`Hierarchy exceeds ${LIMIT} nodes`);
      if (!source || typeof source !== "object" || Array.isArray(source))
        throw new TypeError("Expected a hierarchy node object");
      const { id, label = id, children = [], value = 1 } = source;
      if (typeof id !== "string" || !id.trim() || byId.has(id))
        throw new TypeError("Expected unique nonempty hierarchy IDs (duplicate or cycle)");
      if (typeof label !== "string" || !label.trim()) throw new TypeError(`Invalid label for ${id}`);
      if (!Array.isArray(children)) throw new TypeError(`Expected children array for ${id}`);
      if (V.finite(value, `Value of ${id}`) < 0) throw new RangeError(`Negative weight for ${id}`);
      const prior = old.get(id);
      // A previous focus has no sibling context; don't move it ahead of its siblings on roll-up.
      const node = { id, label, parent, value: Math.max(0, value), children: [], leaves: 1,
        prior: prior?.parent === parent && old.has(parent) ? prior : undefined };
      byId.set(id, node);
      for (const child of children) node.children.push(visit(child, id, depth + 1));
      if (children.length) {
        node.children.sort((a, b) => (a.prior?.rank ?? LIMIT) - (b.prior?.rank ?? LIMIT) ||
          b.value - a.value || (a.id < b.id ? -1 : 1));
        node.value = V.finite(node.children.reduce((s, c) => s + c.value, 0), `Total of ${id}`);
        node.leaves = node.children.reduce((s, c) => s + c.leaves, 0);
      }
      return node;
    }
    const tree = visit(root, null, 0);
    const target = focus === undefined ? tree : byId.get(focus);
    if (!target) throw new RangeError("Unknown hierarchy focus");
    const path = [];
    for (let n = target; n; n = byId.get(n.parent)) path.unshift(n.id);

    const nodes = [], items = [];
    const weight = n => topology ? n.leaves : n.value;
    let levels = 1;
    function divide(node, start, end, depth, color) {
      const { id, label, parent, value } = node;
      node.data = { id, label, parent, value, depth, start, end, markId: V.id("hierarchy", id) };
      node.color = color;
      nodes.push(node.data);
      items.push(node);
      if (end > start) levels = Math.max(levels, depth + 1);
      const total = weight(node);
      let sum = 0, cursor = start;
      for (const [i, child] of node.children.entries()) {
        sum += weight(child);
        const next = sum === total ? end : Math.min(end, start + (end - start) * (sum / total));
        divide(child, cursor, next, depth + 1, depth ? color : colors[i % colors.length]);
        cursor = next;
      }
    }
    divide(target, 0, weight(target) ? 1 : 0, 0, "#697b96");
    return { target, items, levels, result: { focus: target.id, path, nodes } };
  }

  // Lay each row against the short side until another child would worsen
  // the row's worst aspect ratio. A prior row instead keeps its membership and axis.
  function tile(node, x, y, width, height) {
    if (!(width > 0 && height > 0)) return;
    node.shape = { kind: "rect", x, y, width, height };
    const children = node.children.filter(c => c.value / node.value > 0);
    const weights = children.map(c => c.value / node.value);
    const remaining = [];
    remaining[children.length] = 0;
    for (let i = children.length - 1; i >= 0; i--) remaining[i] = remaining[i + 1] + weights[i];
    for (let i = 0, row = 0; i < children.length && width > 0 && height > 0; row++) {
      const prior = children[i].prior;
      const vertical = prior?.vertical ?? width >= height;
      const along = vertical ? height : width, across = vertical ? width : height;
      let j = i, sum = 0, low = Infinity, high = 0, worst = Infinity;
      while (j < children.length && children[j].prior?.row === prior?.row) {
        const w = weights[j], next = sum + w;
        low = Math.min(low, w);
        high = Math.max(high, w);
        const thickness = across * (next / remaining[i]);
        const score = Math.max(thickness / (along * (low / next)), along * (high / next) / thickness);
        if (prior?.row === undefined && score > worst) break;
        worst = score;
        sum = next;
        j++;
      }
      const size = j === children.length ? across : across * Math.min(1, sum / remaining[i]);
      let offset = 0, used = 0;
      for (; i < j; i++) {
        const child = children[i];
        child.data.row = row;
        child.data.vertical = vertical;
        used += weights[i];
        const edge = i + 1 === j ? along : along * (used / sum);
        if (vertical) tile(child, x, y + offset, size, edge - offset);
        else tile(child, x + offset, y, edge - offset, size);
        offset = edge;
      }
      if (vertical) { x += size; width -= size; }
      else { y += size; height -= size; }
    }
  }

  // On a ray, the farthest exit from all expanded sibling disks is a
  // collision-free center. Rotate the candidate rays to avoid fixed spokes.
  function pack(node) {
    const children = node.children.filter(c => c.value > 0);
    if (!children.length) {
      node.r = Math.sqrt(node.value);
      return node.r;
    }
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const [i, child] of children.entries()) {
      const r = pack(child), saved = child.prior?.bearing;
      let best = Infinity;
      for (let j = 0; j < (saved === undefined && i ? 12 : 1); j++) {
        const angle = saved ?? TAU * (j + (Math.max(0, i - 1) * GOLDEN) % 1) / 12;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        let distance = 0;
        for (let k = 0; k < i && distance < best; k++) {
          const c = children[k], gap = c.r + r;
          const side = (c.x * dy - c.y * dx) / gap;
          if (Math.abs(side) < 1)
            distance = Math.max(distance, c.x * dx + c.y * dy + gap * Math.sqrt(1 - side * side));
        }
        if (distance < best) {
          best = distance;
          child.x = distance * dx;
          child.y = distance * dy;
          child.data.bearing = angle;
        }
      }
      left = Math.min(left, child.x - r); right = Math.max(right, child.x + r);
      top = Math.min(top, child.y - r); bottom = Math.max(bottom, child.y + r);
    }
    const x = (left + right) / 2, y = (top + bottom) / 2;
    node.r = 0;
    for (const c of children) {
      c.x -= x;
      c.y -= y;
      node.r = Math.max(node.r, Math.hypot(c.x, c.y) + c.r);
    }
    return node.r;
  }

  /** @param {CracktroHierarchy.Config} config */
  function layout(config) {
    const { view = "treemap" } = config;
    if (typeof view !== "string" || !Object.hasOwn(titles, view))
      throw new RangeError("Unknown hierarchy view");
    const { width, height } = V.size(config);
    // Independent story states still need the overview's strip orientations on zoom.
    if (view === "treemap" && config.focus !== undefined && config.previous === undefined) {
      const overview = prepare({ root: config.root });
      if (overview.target.value) tile(overview.target, 0, 0, width, height);
      config = { ...config, previous: overview.result.nodes };
    }
    const { target, items, levels, result } = prepare(config, view === "radial");
    const radius = Math.min(width, height) / 2;
    const angle = turn => TAU * turn - Math.PI / 2;
    const polar = (turn, r) => [width / 2 + r * Math.sin(TAU * turn), height / 2 - r * Math.cos(TAU * turn)];
    const marks = [], links = [], frames = [], labels = [];
    function caption(node, x, y, w, h) {
      const textWidth = 14 * node.label.length + 6;
      // Without a rectangle height, w is the diameter of an inscribed disk.
      if (h === undefined ? Math.hypot(textWidth, 22) > w : w < textWidth || h < 22) return;
      labels.push({ kind: "text", id: V.id("hierarchy-label", node.id), label: node.label,
        text: node.label, x, y, anchor: "middle", fontSize: 14, fill: "#000",
        ...(view === "sunburst" ? { angles: [angle((node.data.start + node.data.end) / 2)] } : {}) });
    }
    if (view === "treemap" && target.value) tile(target, 0, 0, width, height);
    if (view === "pack" && target.value) {
      const scale = pack(target);
      function place(node, x, y) {
        node.shape = { kind: "circle", x, y, r: radius * (node.r / scale) };
        for (const c of node.children) if (c.value)
          place(c, x + radius * (c.x / scale), y + radius * (c.y / scale));
      }
      place(target, width / 2, height / 2);
    }
    if (view === "radial") {
      const dot = Math.min(6, radius / (3 * levels)), step = (radius - dot) / Math.max(1, levels - 1);
      function branch(node, from) {
        const { start, end, depth } = node.data, turn = (start + end) / 2;
        const [x, y] = polar(turn, depth * step);
        const r = depth ? Math.min(dot, depth * step * Math.sin(Math.PI * Math.min(0.5, end - start))) : dot;
        node.shape = { kind: "circle", x, y, r, angles: [angle(turn)] };
        if (from) {
          const points = [[from.shape.x, from.shape.y]];
          const a = (from.data.start + from.data.end) / 2;
          const angles = [angle(a)];
          for (let i = 0; i <= 12; i++) {
            const t = depth === 1 ? turn : a + (turn - a) * (i / 12);
            angles.push(angle(t));
            points.push(polar(t, depth === 1 ? step * ((i + 1) / 14) : (depth - .5) * step));
          }
          angles.push(angle(turn));
          points.push([x, y]);
          links.push({ kind: "polyline", id: V.id("hierarchy-link", from.id, node.id), points, angles,
            label: `${from.label} to ${node.label}`, stroke: node.color, fill: "none" });
        }
        for (const child of node.children) branch(child, node);
      }
      branch(target, null);
    }
    for (const node of items) {
      const { start, end, depth, markId } = node.data;
      if (end > start && view === "icicle") {
        node.shape = { kind: "rect", x: width * start, width: width * end - width * start,
          y: height * (depth / levels), height: height / levels };
      }
      if (end > start && view === "sunburst") {
        const steps = 48;
        const chord = Math.cos(Math.PI * (end - start) / steps);
        const outer = radius * ((depth + 1) / levels);
        const inner = radius * (depth / levels) / chord;
        const arc = Array.from({ length: steps + 1 }, (_, i) => start + (end - start) * (i / steps));
        const turns = arc.concat(arc.slice().reverse());
        node.shape = { kind: "polygon", angles: turns.map(angle),
          points: turns.map((turn, i) => polar(turn, i <= steps ? outer : inner)) };
        // Fit an upright label inside the sector, clear of its chord and both radial edges.
        const middle = depth ? (outer * chord + inner) / 2 : 0;
        const space = depth ? Math.min(middle - inner, middle * Math.sin(Math.PI * Math.min(.5, end - start))) : outer * chord;
        const [x, y] = polar((start + end) / 2, middle);
        caption(node, x, y, 2 * space);
      }
      const s = node.shape;
      if (!s) continue;
      const mark = { ...s, id: markId, group: node.parent ?? node.id, label: `${node.label}: ${node.value}`,
        fill: node.color, stroke: view === "sunburst" && end - start === 1 ? "none" : "#f6f8fa" };
      if (view === "treemap" && node.children.length) {
        frames.push({ ...mark, fill: "none", strokeWidth: Math.min(3, s.width / 4, s.height / 4) });
      } else {
        if (view === "pack" && node.children.length) mark.opacity = 0.22;
        marks.push(mark);
        if (s.kind === "rect") caption(node, s.x + s.width / 2, s.y + s.height / 2, s.width, s.height);
        if (view === "pack" && !node.children.length) caption(node, s.x, s.y, 2 * s.r);
      }
    }
    const leaves = target.leaves === 1 ? "1 leaf" : `${target.leaves} leaves`;
    const { summary = `${titles[view]} of ${target.label}: ${target.value} across ${leaves}` +
      (marks.length ? "." : ". No positive weights.") } = config;
    return V.validate({ width, height, view, ...result, summary, marks: links.concat(marks, frames.reverse(), labels) });
  }

  const api = { partition: config => prepare(config).result, layout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.hierarchy = api;
})();
