import { arrowHead, crossesBox, flatten, layoutDiagram, measureText, overlaps, pathSegments, pointAlong, shapeOf } from "../graph/diagram.mjs";
import { diagnostic } from "./spec.mjs";
import { Graph } from "../graph/layout.mjs";

// A small, closed drawing vocabulary. Never serialize executable renderers or DOM attributes from input.
export const width = (value, size) => measureText(String(value).replace(/[^\u0000-\u00ff]/gu, "MM"), size, { charWidth: .64 }).w;
export const rect = (cls, x, y, w, h, rx = 8) => ["rect", { class: cls, x, y, width: w, height: h, rx }];
export const path = (cls, d) => ["path", { class: cls, d }];
export const text = (cls, x, y, value, size = 22, anchor = "middle") =>
  ["text", { class: cls, x, y, "font-size": size, "text-anchor": anchor }, String(value)];
export const line = (cls, x, y, u, v) => path(cls, `M${x},${y}L${u},${v}`);
export const mark = (item, kind, parts, extra) => ({ ...item, kind, parts, ...extra });
export const route = (d, base, tip, size = 13) => [path("wire", d), path("head", arrowHead(base, tip, size))];
export const noteFor = (s, id) => s.annotations.filter(a => a.target === id);
const icons = { agent: "copilot", actor: "person", external: "globe", gateway: "shieldCheck", tool: "package",
  repository: "repo", module: "file", parallel: "branch", approval: "check", terminal: "check" };

export function cardSize(s, n, font) {
  const lines = [n.label, n.sublabel ?? n.role, ...noteFor(s, n.id).map(a => a.label)];
  const diamond = n.role === "decision" || n.shape === "diamond";
  const w = Math.max(6 * font, ...lines.map((l, i) => width(l, i ? font * .74 : font))) + 2 * font;
  const size = { w: n.w ?? Math.round(w * (diamond ? 1.5 : 1)), h: n.h ?? Math.round(font * ((diamond ? 5.6 : 3.8) + lines.length - 2)) };
  if (n.shape === "circle") size.w = size.h = Math.max(size.w, size.h);
  return size;
}

export function card(s, item, box, font) {
  const { x, y, w, h, cx, cy, shape } = box;
  const notes = noteFor(s, item.id);
  const mid = cy - notes.length * font / 2;
  const icon = item.icon ?? icons[item.role];
  const [tag, attrs] = shapeOf({ ...box, rx: shape === "round" ? box.rx : Math.min(h / 4, font * .52) });
  const parts = [[tag, { ...attrs, class: "plate" }]];
  if (icon) {
    const labelWidth = Math.max(width(item.label, font), width(item.sublabel ?? item.role, font * .74));
    const left = Math.max(x + font * .27, cx - labelWidth / 2 - font * .8);
    parts.push(["icon", { name: icon, x: left + font / 2, y: mid, size: font,
      ...item.state && { state: item.state }, ...item.iconMode && { mode: item.iconMode } }]);
  }
  const center = cx + (icon ? font * .52 : 0);
  parts.push(text("label", center, mid - font * .46, item.label, font),
    text("sub", center, mid + font * .68, item.sublabel ?? item.role, font * .74));
  return [mark(item, "card", parts, { box: { x, y, w, h }, shape }),
    ...notes.map((a, i) => mark(a, "annotation", [text("sub", cx, mid + (1.65 + i) * font, a.label, font * .73)]))];
}

// Cluster extents in LR MSAGL can overlap neighbouring ranks. Reserve real card space for
// each subtree first, then ask the same solver to route across the expanded leaf boxes.
function groupedLayout(s, nodes, edges, options) {
  const { fontSize } = options;
  // Leave a routing corridor between the cards and the group outline, below the caption.
  const gutter = Math.max(25, options.edgePadding + 22), header = Math.max(34, fontSize * 1.2);
  const all = [...s.containers, ...nodes];
  function pack(parent) {
    const children = all.filter(n => n.parent === parent);
    if (!children.length) throw new Error(`Empty group ${parent}`);
    const owners = new Map(), subtrees = new Map();
    const boxes = children.map(n => {
      if (nodes.includes(n)) { owners.set(n.id, n.id); return { ...n, parent: undefined }; }
      const sub = pack(n.id);
      for (const item of sub.nodes) owners.set(item.id, n.id);
      subtrees.set(n.id, sub);
      return { id: n.id, w: Math.max(sub.w, width(n.label, fontSize * .68)) + 2 * gutter, h: sub.h + 2 * gutter + header };
    });
    const local = edges.map(e => ({ source: owners.get(e.source), target: owners.get(e.target) }))
      .filter(e => e.source && e.target && e.source !== e.target);
    const d = layoutDiagram({ title: s.title, nodes: boxes, edges: local, options: { ...options, routing: "none" },
      frame: { w: 100000, h: 100000, maxScale: 1, align: "start", pad: 0 } });
    const result = { w: d.box.w, h: d.box.h, nodes: [], groups: [] };
    for (const box of d.nodes) {
      const sub = subtrees.get(box.id);
      if (!sub) { result.nodes.push(box); continue; }
      result.groups.push(box);
      for (const field of ["nodes", "groups"]) for (const inner of sub[field])
        result[field].push({ ...inner, x: box.x + (box.w - sub.w) / 2 + inner.x, y: box.y + header + gutter + inner.y });
    }
    return result;
  }
  const packed = pack(undefined);
  const { w, h } = s.frame;
  const k = Math.min(1.35, (w - 60) / packed.w, (h - 60) / packed.h);
  const fit = b => ({ id: b.id, shape: b.shape, x: (w - packed.w * k) / 2 + b.x * k, y: (h - packed.h * k) / 2 + b.y * k,
    w: b.w * k, h: b.h * k, label: all.find(n => n.id === b.id).label });
  const d = layoutDiagram({ title: s.title, nodes: packed.nodes.map(fit), edges, placement: "fixed", frame: s.frame,
    options: { ...options, fontSize: fontSize * k } });
  d.clusters = packed.groups.map(fit);
  const lanes = d.clusters.filter(c => s.lanes.some(l => l.id === c.id && !l.parent));
  if (lanes.length > 1 && lanes.length === s.containers.filter(c => !c.parent).length && nodes.every(n => n.parent)) {
    const horizontal = ["TB", "BT"].includes(options.direction);
    const disjoint = lanes.every((a, i) => lanes.slice(i + 1).every(b => horizontal ?
      a.y + a.h <= b.y || b.y + b.h <= a.y : a.x + a.w <= b.x || b.x + b.w <= a.x));
    if (disjoint) for (const c of lanes) Object.assign(c, horizontal ? { x: 24, w: w - 48 } : { y: 24, h: h - 48 });
  }
  return d;
}

export function graphPage(s, diagnostics) {
  // MSAGL smooths the padded obstacle corners; keep a small reserve for bends and rounding.
  const edgePadding = s.options?.edgePadding ?? 24;
  const corridor = 3 * edgePadding;
  const options = { direction: s.family === "tree" ? "TB" : "LR", routing: "spline",
    fontSize: 30, layerSep: Math.max(corridor, s.containers.length ? 94 : s.family === "tree" ? 78 : 134),
    nodeSep: Math.max(corridor, 82), edgeSeparation: 18,
    ...s.options, edgePadding: edgePadding + 2, fixedShapes: true };
  const nodes = s.nodes.map(n => ({
    id: n.id, label: n.label, parent: n.group ?? n.lane ?? (s.family !== "tree" ? n.parent : undefined),
    shape: n.shape ?? (n.role === "decision" ? "diamond" : n.role === "terminal" ? "round" : "box"),
    x: n.x, y: n.y, ...cardSize(s, n, options.fontSize),
  }));
  const edges = s.edges.map(e => ({ source: e.from, target: e.to,
    label: e.label ?? (["retry", "failure", "cancellation"].includes(e.type) ? e.type : undefined) }));
  const loop = edges.some(e => e.source === e.target);
  const layout = settings => layoutDiagram({ title: s.title, placement: s.placement,
    frame: { pad: loop ? 94 : 26, maxScale: 1.35, ...s.frame }, nodes, edges, clusters: s.containers, options: settings });
  let d = s.containers.length && s.placement !== "fixed" ? groupedLayout(s, nodes, edges, options) : layout(options);
  // Auto placement fits the result after routing. Compensate if fitting consumed the requested gap.
  const tooClose = diagram => diagram.edges.some(e => nearCard(e.source, e.target, flatten(e.segments), diagram.nodes, edgePadding));
  if (d.scale > 0 && d.scale < 1 && tooClose(d)) {
    const retry = layout({ ...options, edgePadding: Math.ceil(options.edgePadding / d.scale) });
    if (!tooClose(retry)) d = retry;
  }
  for (const m of d.diagnostics) diagnostics.push(diagnostic("layout", "graph", m, "Increase separation, change direction or split", "warning"));
  const marks = [];
  for (const c of d.clusters) {
    const group = s.containers.find(g => g.id === c.id);
    marks.push(mark(group, "boundary", [rect("frame", c.x, c.y, c.w, c.h, 18),
      text("caption", c.x + 14, c.y + .7 * d.fontSize, c.label, d.fontSize * .68, "start")], { box: c }));
  }
  for (const [i, e] of d.edges.entries()) {
    const item = s.edges[i];
    // Bundling can flatten a self-link almost entirely into the lower border.
    if (e.source === e.target) {
      const n = d.nodes.find(n => n.id === e.source);
      const x = n.cx - n.w / 5, u = n.cx + n.w / 5, y = n.y + n.h, v = y + 42;
      const parts = route(`M${x},${y}L${x},${v}L${u},${v}L${u},${y}`, [u, v], [u, y]);
      if (e.label) parts.push(text("edge-label", n.cx, v + 24, e.label, d.edgeFontSize * .9));
      marks.push(mark(item, "edge", parts));
      continue;
    }
    const parts = [path("wire", e.d)];
    if (e.head) parts.push(path("head", e.head));
    if (e.label && e.lx != null) parts.push(text("edge-label", e.lx, e.ly, e.label, d.edgeFontSize * .9));
    marks.push(mark(item, "edge", parts));
  }
  for (const n of d.nodes) marks.push(...card(s, s.nodes.find(x => x.id === n.id), n, d.fontSize));
  return { marks, engine: d.engine, frame: d.frame, edgePadding };
}

// MSAGL may choose a different number of bends. Correspond by arc length, not SVG command index.
export function pairLayouts(page, alternate) {
  const byId = new Map(alternate.marks.map(m => [m.id, m]));
  for (const m of page.marks) {
    const other = byId.get(m.id);
    if (!other || other.parts.length !== m.parts.length) throw new Error(`Unmatched layout mark ${m.id}`);
    m.alternate = m.parts.map(([tag, a], i) => {
      const [second, b] = other.parts[i];
      if (tag !== second || a.class !== b.class) throw new Error(`Incompatible layout parts on ${m.id}`);
      const target = { ...b };
      if (tag === "path") {
        const route = d => {
          const segments = pathSegments(d);
          return a.class === "head" ? flatten(segments) : Array.from({ length: 33 }, (_, j) => pointAlong(segments, j / 32).at);
        };
        target.samples = [route(a.d), route(b.d)];
      }
      if (tag === "polygon") target.samples = [a, b].map(p => p.points.split(" ").map(pair => pair.split(",").map(Number)));
      return target;
    });
  }
}

// A single tour frame must fit both ends of any graph-driven layout change.
function markBounds(m) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const include = (x, y, w = 0, h = 0) => {
    left = Math.min(left, x); top = Math.min(top, y);
    right = Math.max(right, x + w); bottom = Math.max(bottom, y + h);
  };
  for (const [i, [tag, attrs, value]] of m.parts.entries()) {
    for (const a of m.alternate ? [attrs, m.alternate[i]] : [attrs]) {
      if (tag === "path") for (const [x, y] of flatten(pathSegments(a.d))) include(x, y);
      if (tag === "polygon") for (const pair of a.points.split(" ")) include(...pair.split(",").map(Number));
      if (tag === "circle") include(a.cx - a.r, a.cy - a.r, 2 * a.r, 2 * a.r);
      if (tag === "rect") include(a.x, a.y, a.width, a.height);
      if (tag === "text") {
        const h = a["font-size"], w = width(value, h);
        include(a.x - (a["text-anchor"] === "middle" ? w / 2 : 0), a.y - h / 2, w, h);
      }
    }
  }
  return { left, top, right, bottom };
}

export function tourCamera(page) {
  const { w, h } = page.frame;
  const bounds = new Map(page.marks.map(m => [m.id, markBounds(m)]));
  return (focus, hidden, zoom = 1.8) => {
    if (!focus.size) return;
    const boxes = [...focus].map(id => bounds.get(id));
    const x = Math.min(...boxes.map(b => b.left)), y = Math.min(...boxes.map(b => b.top));
    const box = { x, y, w: Math.max(...boxes.map(b => b.right)) - x, h: Math.max(...boxes.map(b => b.bottom)) - y };
    const c = Graph.fitCamera(box, w, h, 64, zoom);
    if (c.k <= 1) return;
    const cw = w / c.k, ch = h / c.k;
    const left = Math.max(0, Math.min(w - cw, c.x - cw / 2)), top = Math.max(0, Math.min(h - ch, c.y - ch / 2));
    for (const [id, b] of bounds) {
      if (!focus.has(id) && (b.left < left || b.top < top || b.right > left + cw || b.bottom > top + ch))
        hidden.add(id);
    }
    return [left, top, cw, ch];
  };
}

function intersects(a, b, c, d) {
  const side = ([x, y], [u, v], [p, q]) => (u - x) * (q - y) - (v - y) * (p - x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

function nearCard(from, to, points, cards, padding) {
  return cards.find(b => b.id !== from && b.id !== to &&
    points.some((p, j) => j && crossesBox(points[j - 1], p, b, padding)));
}

export function inspectGeometry({ marks, frame, edgePadding }, diagnostics) {
  const cards = [], labels = [], wires = [];
  const report = (code, id, reason, repair) => diagnostics.push(diagnostic(code, id, reason, repair, "warning"));
  const split = "Shorten labels, enlarge the frame or split the view";
  const reroute = "Increase layerSep/nodeSep, reorder participants or change routing";
  const inside = b => b.x >= -1 && b.y >= -1 && b.x + b.w <= frame.w + 1 && b.y + b.h <= frame.h + 1;
  const scale = Math.min(1680 / frame.w, 720 / frame.h);
  let minFont = Infinity;
  for (const { id, parts, box, kind, from, to } of marks) {
    if (box && !inside(box)) report("clip", id, "Box outside view", split);
    if (kind === "card") {
      for (const b of cards) if (overlaps(b, box)) report("node-overlap", id, `Overlaps ${b.id}`, reroute);
      cards.push({ id, ...box });
    }
    let iconRight;
    for (const [tag, a, value] of parts) {
      if (tag === "icon") iconRight = a.x + a.size / 2;
      if (tag === "text") {
        const h = a["font-size"], w = width(value, h);
        minFont = Math.min(minFont, h * scale);
        const b = { id, x: a.x - (a["text-anchor"] === "middle" ? w / 2 : a["text-anchor"] === "end" ? w : 0), y: a.y - h / 2, w, h };
        if (b.x < iconRight) report("label-overlap", id, `Label may obscure icon: ${value}`, split);
        if (!inside(b) || box && (b.x < box.x || b.x + w > box.x + box.w || b.y < box.y || b.y + h > box.y + box.h))
          report("clip", id, `Label may overflow: ${value}`, split);
        const hit = labels.find(l => overlaps(b, l));
        if (hit) report("label-overlap", id, `Label may obscure ${hit.id}`, split);
        labels.push(b);
      } else if (tag === "path" && a.class === "wire") {
        const points = flatten(pathSegments(a.d), edgePadding ? 32 : 12);
        if (points.some(([x, y]) => !inside({ x, y, w: 0, h: 0 }))) report("clip", id, "Clipped route", reroute);
        wires.push({ id, from, to, points });
      }
    }
  }
  if (minFont < 18) report("readability", "frame", `Projected text ${minFont.toFixed(1)}px below 18px`, split);
  if (cards.length > 14 || wires.length > 20 || labels.length > 42) report("density", "frame", "Dense presentation", split);
  for (const [i, e] of wires.entries()) {
    const hit = [...cards, ...labels].find(b => b.id !== e.id && b.id !== e.from && b.id !== e.to &&
      e.points.some((p, j) => j && crossesBox(e.points[j - 1], p, b)));
    if (hit) report("obstruction", e.id, `Connector crosses ${hit.id}`, reroute);
    else if (edgePadding) {
      const near = nearCard(e.from, e.to, e.points, cards, edgePadding);
      if (near) report("clearance", e.id, `Connector enters the ${edgePadding}px margin around ${near.id}`,
        "Widen nodeSep/layerSep, move fixed boxes apart or use spline routing");
    }
    for (const f of wires.slice(0, i)) {
      if (e.points.length && f.points.length && e.to === f.to && e.points.at(-1).every((v, k) => Math.abs(f.points.at(-1)[k] - v) < 10))
        report("ambiguous", e.id, `Shared corridor with ${f.id}`, "Separate strands or label distinct paths");
      else if (e.points.some((p, j) => j && f.points.some((q, k) => k && intersects(e.points[j - 1], p, f.points[k - 1], q))))
        report("crossing", e.id, `Crosses ${f.id}`, reroute);
    }
  }
}
