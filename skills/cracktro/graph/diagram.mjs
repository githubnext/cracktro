#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Lays out a diagram with the vendored MSAGL at authoring time and returns plain coordinates in slide pixels, so a slide
// can draw boxes, routed edges and arrowheads as static markup with no graph.js, worker or MSAGL at view time.
// See diagram-layout.md.
//
//   node graph/diagram.mjs <spec.json> [--emit json|layout|js|svg] [--out <file>] [--prefix <class>]
//
// --emit json (default) prints the full `cracktro-diagram` result; layout prints only node boxes and edge routes as a
// JS object literal, for a slide that draws its own cards and connectors; js prints a ready-made CracktroDeck `s(...)`
// SVG expression; svg writes a standalone preview to look at before baking.
//
// Spec: { title, placement: "auto" | "fixed", clusters: [{ id, label, parent? }], nodes: [id | { id, label, icon, state, iconMode, shape, group, parent, x, y, w, h, step, lit, class }],
//         edges: [[source, target, label?] | { source, target, label, step, lit, class, directed }], directed,
//         options: { algorithm, routing, direction, nodeSep, layerSep, shape, padding, minWidth, minHeight, simplify, edgePadding, edgeSeparation,
//                    arrowLength, fontSize, charWidth, lineHeight },
//         frame: { w, h, pad, maxScale, minFont, align } }
// Shapes: box, round, circle, diamond, point; "ellipse" is drawn as round. Labels may contain "\n".
// Sizes in options are slide pixels at scale 1; the result is scaled down to fit the frame.
// With placement: "fixed", give every node its rectangular bounds (top-left x/y, w/h). Only edges are routed
// (bundled by default); no movement, scaling or centering. Preview with svg and bake with layout.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Graph, msagl } from "./layout.mjs";
import icons from "../icons/registry.js";

export const FORMAT = "cracktro-diagram";
export const VERSION = 1;
export const DEFAULTS = {
  frame: { w: 1600, h: 720, pad: 8, maxScale: 1, minFont: 18, align: "center" },
  options: { fontSize: 24, charWidth: 0.6, lineHeight: 1.2, padding: 16 },
};
const LAYOUT_KEYS = ["algorithm", "routing", "direction", "nodeSep", "layerSep", "shape", "padding", "minWidth", "minHeight", "simplify", "arrowLength", "edgePadding", "edgeSeparation", "fontSize"];
const r1 = v => Math.round(v * 10) / 10;
const iconRoom = px => 1.35 * px;

/** Label box estimate: the widest line at `charWidth` em per character, `lineHeight` em per line. */
export function measureText(text, px, { charWidth = 0.6, lineHeight = 1.2 } = {}) {
  const lines = String(text).split("\n");
  return { w: Math.max(...lines.map(l => l.length)) * px * charWidth, h: lines.length * px * lineHeight };
}

/** Rewrites M/L/C/Z path data (the subset graph.js emits) through `f([x, y]) -> [x, y]`. */
export function mapPath(d, f) {
  const out = [], re = /([MLCZ])([^MLCZ]*)/g;
  let m;
  while ((m = re.exec(d || ""))) {
    const v = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    const pts = [];
    for (let i = 0; i + 1 < v.length; i += 2) pts.push(f([v[i], v[i + 1]]).map(r1).join(","));
    out.push(m[1] + pts.join(" "));
  }
  return out.join("");
}

/** Chevron head `M wing L apex L wing` with its apex at `tip`, pointing along base -> tip (arrows.md). */
export function arrowHead(base, tip, size, spread = 60) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], n = Math.hypot(dx, dy) || 1, h = (spread / 2) * Math.PI / 180;
  const bx = -dx / n, by = -dy / n;
  const wing = a => [tip[0] + size * (bx * Math.cos(a) - by * Math.sin(a)), tip[1] + size * (bx * Math.sin(a) + by * Math.cos(a))].map(r1).join(",");
  return `M${wing(-h)}L${tip.map(r1).join(",")}L${wing(h)}`;
}

/** Absolute M/L/C/Z path data -> SVG command arrays: ["M", x, y], ["L", x, y], ["C", x1, y1, x2, y2, x, y], ["Z"]. */
export function pathSegments(d) {
  const out = [], re = /([MLCZ])([^MLCZ]*)/g, size = { M: 2, L: 2, C: 6, Z: 0 };
  let m;
  while ((m = re.exec(d || ""))) {
    const v = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [], n = size[m[1]];
    if (!n) { out.push([m[1]]); continue; }
    // Repeated coordinate groups after one command letter are implicit repeats (M continues as L).
    for (let i = 0; i + n <= v.length; i += n) out.push([i && m[1] === "M" ? "L" : m[1], ...v.slice(i, i + n)]);
  }
  return out;
}

/** Polyline of SVG command arrays, with cubics flattened into `steps` chords. */
export function flatten(segs, steps = 32) {
  const out = [];
  let cur = null, first = null;
  for (const [c, ...v] of segs) {
    if (c === "M") { cur = first = [v[0], v[1]]; out.push(cur); continue; }
    if (!cur) continue;
    if (c === "Z") { cur = first; out.push(cur); continue; }
    if (c === "L") { cur = [v[0], v[1]]; out.push(cur); continue; }
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t, a = u * u * u, b = 3 * u * u * t, q = 3 * u * t * t, e = t * t * t;
      out.push([a * cur[0] + b * v[0] + q * v[2] + e * v[4], a * cur[1] + b * v[1] + q * v[3] + e * v[5]]);
    }
    cur = [v[4], v[5]];
  }
  return out;
}

/** Arc length of SVG command arrays, with cubics flattened into `steps` chords. */
export function pathLength(segs, steps = 32) {
  const pts = flatten(segs, steps);
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

/** The point `frac` (0..1) of the way along the path by arc length, and the direction of travel there in SVG degrees. */
export function pointAlong(segs, frac = 0.5) {
  const pts = flatten(segs);
  const total = pathLength(segs);
  let want = total * Math.min(1, Math.max(0, frac));
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!l) continue;
    if (want <= l || i === pts.length - 1) {
      const t = Math.min(1, want / l);
      return { at: [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)], angle: r1(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI) + 0 };
    }
    want -= l;
  }
  return { at: (pts[0] || [0, 0]).map(r1), angle: 0 };
}

/**
 * SVG routing for one edge from its path data: start, middle and end points, the direction of travel at each in SVG
 * degrees (0 = +x, clockwise, y down; ready for rotate() or a marker's orient), the arc length for stroke-dasharray
 * draw-on reveals, and the command arrays.
 */
export function edgeRoute(d) {
  const segments = pathSegments(d), pts = [];
  for (const [c, ...v] of segments) if (c === "C") pts.push([v[0], v[1]], [v[2], v[3]], [v[4], v[5]]); else if (v.length) pts.push([v[0], v[1]]);
  const dir = (from, to) => r1(Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI) + 0;
  const start = pts[0], end = pts[pts.length - 1];
  // Tangents use the nearest distinct control point (cubic control points can coincide with their end points).
  const after = pts.find(q => q[0] !== start[0] || q[1] !== start[1]) || start;
  const before = [...pts].reverse().find(q => q[0] !== end[0] || q[1] !== end[1]) || end;
  const mid = pointAlong(segments, 0.5);
  return { start: start.map(r1), mid: mid.at, end: end.map(r1), startAngle: dir(start, after), midAngle: mid.angle, endAngle: dir(before, end), length: r1(pathLength(segments)), segments: segments.map(([c, ...v]) => [c, ...v.map(r1)]) };
}

// A lit field (a step or a list of steps) as the space-separated list reveal() reads from data-lit.
const litSteps = v => (Array.isArray(v) ? v : [v]).join(" ");
export const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// Allow boundary rounding for intersections, or expand the obstacle for a clearance check.
export function crossesBox(a, b, { x, y, w, h }, clearance = 0) {
  const inset = clearance > 0 ? -clearance : Math.min(1, w / 4, h / 4);
  let lo = 0, hi = 1;
  for (const [i, min, max] of [[0, x + inset, x + w - inset], [1, y + inset, y + h - inset]]) {
    const d = b[i] - a[i];
    if (!d) {
      if (a[i] <= min || a[i] >= max) return false;
      continue;
    }
    const t = (min - a[i]) / d, u = (max - a[i]) / d;
    lo = Math.max(lo, Math.min(t, u));
    hi = Math.min(hi, Math.max(t, u));
  }
  return lo < hi;
}

/**
 * Spec (see the header) -> { format, version, title, frame, viewBox, scale, fontSize, edgeFontSize, lineHeight, box,
 * nodes: [{ id, label, lines, shape, x, y, w, h, cx, cy, rx?, group?, parent?, class?, step?, lit? }],
 * edges: [{ source, target, d, shaft, head?, start, end, startAngle, endAngle, length, segments, label?, lx?, ly?,
 * class?, step?, lit? }], clusters: [{ id, parent?, label, x, y, w, h }], groups: [{ group, x, y, w, h }],
 * engine, diagnostics }. All coordinates are slide pixels inside the frame (0, 0)-(frame.w, frame.h).
 * `measure(text, px) -> { w, h }` replaces the character estimate (for example a canvas measure in a browser).
 */
export function layoutDiagram(spec, { measure } = {}) {
  if (!spec || typeof spec !== "object") throw new Error("diagram: spec must be an object");
  const placement = spec.placement ?? "auto";
  if (!["auto", "fixed"].includes(placement)) throw new Error(`diagram: unknown placement ${placement}`);
  const fixed = placement === "fixed";
  const frame = { ...DEFAULTS.frame, ...spec.frame };
  const options = { ...DEFAULTS.options, ...spec.options };
  if (!(frame.w > 0 && frame.h > 0)) throw new Error("diagram: frame.w and frame.h must be positive");
  if (fixed && ![frame.w, frame.h].every(Number.isFinite)) throw new Error("fixed routing: frame.w and frame.h must be finite numbers");
  const fontSize = options.fontSize;
  const opts = {};
  if (fixed && options.fixedShapes === true) opts.fixedShapes = true;
  for (const k of LAYOUT_KEYS) if (options[k] != null) opts[k] = options[k];
  if (opts.arrowLength == null) opts.arrowLength = r1(fontSize * 0.6);
  if (fixed && opts.edgeSeparation == null) opts.edgeSeparation = 2;
  // MSAGL's defaults suit 14px labels; slides need room in proportion to the label size.
  if (opts.nodeSep == null) opts.nodeSep = r1(fontSize);
  if (opts.layerSep == null) opts.layerSep = r1(fontSize * 2.5);
  opts.measure = measure || ((text, px) => measureText(text, px, options));

  // normalize() keeps only layout fields; carry step and class through by id (nodes) and by order (edges).
  const extras = new Map();
  for (const n of spec.nodes || []) if (n && typeof n === "object" && n.id != null) extras.set(String(n.id), n);
  const edgeIn = (spec.edges || []).map(e => Array.isArray(e) ? { source: e[0], target: e[1], label: e[2] } : e || {})
    .filter(e => e.source != null && e.source !== "" && e.target != null && e.target !== "");
  // Ellipses look clumsy on slides; draw them as rounded boxes (pills) instead.
  const diagnostics = [];
  const noEllipse = (shape, where) => { if (shape !== "ellipse") return shape; diagnostics.push(`${where}: ellipse drawn as round (avoid ellipses on slides)`); return "round"; };
  if (opts.shape) opts.shape = noEllipse(opts.shape, "options.shape");
  const nodesIn = spec.nodes?.map(n => {
    if (!n || typeof n !== "object") return n;
    const node = !fixed && n.shape ? { ...n, shape: noEllipse(n.shape, `node ${n.id}`) } : n;
    if (node.icon == null) return node;
    // These diagrams keep the entire label inside the shape, unlike graph media nodes.
    const { icon, ...box } = node;
    icons.tree(icon, { state: node.state, mode: node.iconMode });
    if (!fixed) {
      box.label = String(node.label ?? node.id);
      Graph.sizeNodes({ nodes: [box], edges: [] }, { ...opts, measure(text, px) {
        const m = opts.measure(text, px);
        return { w: m.w + iconRoom(px), h: Math.max(m.h, px) };
      } });
    }
    return box;
  });
  if (fixed && spec.clusters?.length) throw new Error("fixed placement does not support clusters; use automatic placement");
  const L = fixed
    ? Graph.routeFixedSync(msagl(), { nodes: nodesIn, edges: spec.edges, directed: spec.directed }, opts)
    : Graph.layoutSync(msagl(), { nodes: nodesIn ?? [], clusters: spec.clusters, edges: spec.edges || [], directed: spec.directed }, opts);
  diagnostics.push(...L.diagnostics);
  if (!spec.title) diagnostics.push("no title: give the diagram a title for its accessible name");
  const pad = frame.pad || 0, bb = L.bbox;
  const room = { w: frame.w - 2 * pad, h: frame.h - 2 * pad };
  const scale = Math.min(frame.maxScale ?? 1, bb.w > 0 ? room.w / bb.w : Infinity, bb.h > 0 ? room.h / bb.h : Infinity);
  const k = !fixed && isFinite(scale) ? scale : 1;
  const ox = fixed ? bb.x : pad + (frame.align === "start" ? 0 : (room.w - bb.w * k) / 2);
  const oy = fixed ? bb.y : pad + (frame.align === "start" ? 0 : (room.h - bb.h * k) / 2);
  const at = fixed ? p => p : ([x, y]) => [ox + (x - bb.x) * k, oy + (y - bb.y) * k];
  if (fixed && (bb.x < 0 || bb.y < 0 || bb.x + bb.w > frame.w || bb.y + bb.h > frame.h)) {
    diagnostics.push("fixed bounds or routes extend outside the frame and may clip: verify the viewBox and artwork bounds");
  }
  if (fontSize * k < frame.minFont) diagnostics.push(`labels shrink to ${r1(fontSize * k)}px (below minFont ${frame.minFont}px) to fit ${frame.w}x${frame.h}: split the diagram, shorten labels or switch direction`);

  const nodes = L.nodes.map(n => {
    const [cx, cy] = at([n.x, n.y]), w = n.w * k, h = n.h * k;
    const o = { id: n.id, label: n.label, lines: String(n.label).split("\n"), shape: n.shape, x: r1(cx - w / 2), y: r1(cy - h / 2), w: r1(w), h: r1(h), cx: r1(cx), cy: r1(cy) };
    const x = extras.get(n.id);
    if (fixed) Object.assign(o, { x: x.x, y: x.y, w: x.w, h: x.h, cx, cy });
    if (x?.icon != null) {
      o.icon = x.icon;
      if (x.state != null) o.state = x.state;
      if (x.iconMode != null) o.iconMode = x.iconMode;
      const label = opts.measure(o.label, fontSize);
      o.iconX = r1(cx - (label.w + iconRoom(fontSize)) * k / 2);
      if (o.w + .1 < (label.w + iconRoom(fontSize)) * k || o.h + .1 < Math.max(fontSize, label.h) * k)
        diagnostics.push(`node ${n.id}: increase the box size to fit icon and label`);
    }
    if (!fixed && n.shape === "box") o.rx = r1(3 * k);
    if (n.shape === "round") o.rx = r1(Math.min(n.h / 2, 12) * k);
    if (n.group != null) o.group = n.group;
    if (n.parent != null) o.parent = n.parent;
    if (x?.class) o.class = String(x.class);
    if (x?.step != null) o.step = x.step;
    if (x?.lit != null) o.lit = litSteps(x.lit);
    return o;
  });
  const edges = L.edges.map((e, i) => {
    const o = { source: e.source, target: e.target };
    if (e.arrow) {
      const base = at([e.arrow[0], e.arrow[1]]), tip = at([e.arrow[2], e.arrow[3]]);
      o.shaft = mapPath(e.d, at);
      o.d = o.shaft + `L${tip.map(r1).join(",")}`;
      o.head = arrowHead(base, tip, opts.arrowLength * k);
    } else o.d = o.shaft = mapPath(e.d, at);
    Object.assign(o, edgeRoute(o.d));
    if (e.label) { o.label = e.label; if (e.lx != null) [o.lx, o.ly] = at([e.lx, e.ly]).map(r1); }
    if (e.group != null) o.group = e.group;
    const x = edgeIn[i];
    if (x?.class) o.class = String(x.class);
    if (x?.step != null) o.step = x.step;
    if (x?.lit != null) o.lit = litSteps(x.lit);
    return o;
  });
  const clusters = (L.clusters || []).map(c => {
    const [x, y] = at([c.x, c.y]);
    const o = { id: c.id, label: c.label, x: r1(x), y: r1(y), w: r1(c.w * k), h: r1(c.h * k) };
    if (c.parent != null) o.parent = c.parent;
    return o;
  });

  // Routes that cut through another card (the engine separately reports edges MSAGL left unrouted, which it draws as
  // straight centre lines); a slide must not show either.
  const inside = (p, n) => p[0] > n.x + 1 && p[0] < n.x + n.w - 1 && p[1] > n.y + 1 && p[1] < n.y + n.h - 1;
  for (const e of edges) {
    const pts = flatten(e.segments, fixed ? 32 : 8);
    const hit = nodes.find(n => n.id !== e.source && n.id !== e.target &&
      (fixed ? pts.some((p, i) => i > 0 && crossesBox(pts[i - 1], p, n)) : pts.some(p => inside(p, n))));
    if (hit) diagnostics.push(`edge ${e.source} -> ${e.target} passes through node ${hit.id}: ${fixed ? "check the box bounds, adjust clearances or try routing spline" : "lower edgePadding, widen nodeSep/layerSep or try routing spline"}`);
  }

  const groups = [], gpad = fontSize * k * 0.5;
  for (const g of [...new Set(nodes.filter(n => n.group != null).map(n => n.group))]) {
    const ns = nodes.filter(n => n.group === g);
    const x0 = Math.min(...ns.map(n => n.x)) - gpad, y0 = Math.min(...ns.map(n => n.y)) - gpad;
    const x1 = Math.max(...ns.map(n => n.x + n.w)) + gpad, y1 = Math.max(...ns.map(n => n.y + n.h)) + gpad;
    groups.push({ group: g, x: r1(x0), y: r1(y0), w: r1(x1 - x0), h: r1(y1 - y0) });
  }
  for (const g of groups) {
    const intruder = nodes.find(n => n.group !== g.group && overlaps(g, n));
    if (intruder) diagnostics.push(`group ${g.group}: its box overlaps node ${intruder.id}; do not frame this group, or tint its nodes instead`);
  }

  return {
    format: FORMAT, version: VERSION, title: spec.title || "", frame: { w: frame.w, h: frame.h }, viewBox: `0 0 ${frame.w} ${frame.h}`,
    scale: Math.round(k * 1000) / 1000, fontSize: r1(fontSize * k), edgeFontSize: r1(fontSize * 0.85 * k), lineHeight: options.lineHeight,
    box: { x: r1(ox), y: r1(oy), w: r1(bb.w * k), h: r1(bb.h * k) },
    nodes, edges, clusters, groups,
    engine: { name: "msagl", version: L.engine.version, algorithm: L.engine.algorithm, routing: L.engine.routing }, diagnostics,
  };
}

// ------------------------------------------------------------------------------------------------------- emitters
const slug = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const cls = (...c) => c.filter(Boolean).join(" ");

/** One node's shape as [tag, attrs]. */
export function shapeOf(n) {
  if (n.shape === "circle" || n.shape === "point") return ["circle", { cx: n.cx, cy: n.cy, r: r1(Math.max(n.w, n.h) / 2) }];
  if (n.shape === "diamond") return ["polygon", { points: `${n.cx},${n.y} ${r1(n.x + n.w)},${n.cy} ${n.cx},${r1(n.y + n.h)} ${n.x},${n.cy}` }];
  return ["rect", { x: n.x, y: n.y, width: n.w, height: n.h, rx: n.rx || 0 }];
}
/** Text lines centred on (x, y) as [{ x, y, text }]. */
function textLines(lines, x, y, px, lh) {
  const step = px * lh;
  return lines.map((t, i) => ({ x, y: r1(y + (i - (lines.length - 1) / 2) * step), text: t }));
}

/** Abstract element tree shared by the js and svg emitters: [tag, attrs, ...children | text]. */
export function tree(D, prefix = "dia") {
  const p = prefix;
  const step = o => ({ ...(o.step != null ? { "data-step": o.step } : {}), ...(o.lit ? { "data-lit": o.lit } : {}) });
  const clusters = (D.clusters || []).map(c => ["g", { class: `${p}-cluster`, "data-id": c.id },
    ["rect", { x: c.x, y: c.y, width: c.w, height: c.h, rx: 6 }],
    ...(c.label ? [["text", { class: `${p}-cluster-label`, x: c.x + 8, y: c.y + 13 }, c.label]] : [])]);
  const edges = D.edges.map(e => {
    // --len (the arc length) lets slide CSS draw the edge on with stroke-dasharray.
    const kids = [["path", { class: `${p}-e`, d: e.d, style: `--len: ${e.length}` }]];
    if (e.head) kids.push(["path", { class: `${p}-h`, d: e.head }]);
    if (e.label && e.lx != null) for (const l of textLines(String(e.label).split("\n"), e.lx, e.ly, D.edgeFontSize, D.lineHeight)) kids.push(["text", { class: `${p}-el`, x: l.x, y: l.y }, l.text]);
    return ["g", { class: cls(`${p}-edge`, e.class), "data-from": e.source, "data-to": e.target, ...step(e) }, ...kids];
  });
  const sources = new Set();
  const nodes = D.nodes.map(n => {
    const [tag, a] = shapeOf(n);
    const kids = [[tag, { class: `${p}-s`, ...a }]];
    let center = n.cx;
    if (n.icon && n.shape !== "point") {
      const size = D.fontSize;
      const svg = icons.tree(n.icon, { size, state: n.state, mode: n.iconMode, label: "" });
      sources.add(svg[1]["data-icon-source"]);
      kids.push(["g", { class: `${p}-icon`, transform: `translate(${n.iconX} ${r1(n.cy - size / 2)})`,
        "aria-hidden": "true" }, svg]);
      center = r1(center + iconRoom(size) / 2);
    }
    if (n.shape !== "point") for (const l of textLines(n.lines, center, n.cy, D.fontSize, D.lineHeight)) kids.push(["text", { class: `${p}-t`, x: l.x, y: l.y }, l.text]);
    return ["g", { class: cls(`${p}-node`, n.group != null && `${p}-g-${slug(n.group)}`, n.class), "data-id": n.id, ...step(n) }, ...kids];
  });
  return ["svg", { class: p, viewBox: D.viewBox, role: "img", "aria-label": D.title || "Diagram" },
    ...(sources.size ? [["metadata", {}, icons.notices(sources)]] : []),
    ...(clusters.length ? [["g", { class: `${p}-clusters` }, ...clusters]] : []),
    ["g", { class: `${p}-edges` }, ...edges], ["g", { class: `${p}-nodes` }, ...nodes]];
}

const key = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
/** A static `s(...)` expression (CracktroDeck.s) to paste into a slide's build(); `source` names the spec in its header. */
export function toJs(D, prefix = "dia", source = "") {
  const emit = (node, ind) => {
    if (typeof node === "string") return JSON.stringify(node);
    const [tag, attrs, ...kids] = node;
    const a = `{ ${Object.entries(attrs).map(([k, v]) => `${key(k)}: ${JSON.stringify(v)}`).join(", ")} }`;
    if (!kids.length) return `s(${JSON.stringify(tag)}, ${a})`;
    if (kids.every(c => typeof c === "string")) return `s(${JSON.stringify(tag)}, ${a}, ${kids.map(c => emit(c)).join(", ")})`;
    const pad = "  ".repeat(ind + 1);
    return `s(${JSON.stringify(tag)}, ${a},\n${kids.map(c => pad + emit(c, ind + 1)).join(",\n")})`;
  };
  return `// cracktro-diagram: ${D.engine.algorithm}/${D.engine.routing}, scale ${D.scale}, labels ${D.fontSize}px; generated by graph/diagram.mjs${source ? ` from ${source}` : ""}; edit the spec and re-run, never the coordinates\n${emit(tree(D, prefix), 0)}\n`;
}

/**
 * Positions and routes only, as a JS object literal to paste into a slide's build(): the slide draws its own cards,
 * connectors and labels from it. nodes: { [id]: { x, y, w, h, cx, cy, step?, class? } }; edges: [{ from, to, d, head?,
 * length, start, mid, end, startAngle, midAngle, endAngle, label?, step?, class? }], clusters: [{ id, parent?, label, x, y, w, h }] in a w x h frame.
 */
export function toLayout(D, source = "") {
  const lit = o => `{ ${Object.entries(o).map(([k, v]) => `${key(k)}: ${JSON.stringify(v)}`).join(", ")} }`;
  const pick = (o, ks) => Object.fromEntries(ks.filter(k => o[k] != null).map(k => [k, o[k]]));
  const nodes = D.nodes.map(n => `    ${key(n.id)}: ${lit(pick(n, ["x", "y", "w", "h", "cx", "cy", "step", "class", "icon", "state", "iconMode"]))},`);
  const edges = D.edges.map(e => `    ${lit({ from: e.source, to: e.target, ...pick(e, ["d", "head", "length", "start", "mid", "end", "startAngle", "midAngle", "endAngle", "label", "step", "class"]) })},`);
  const clusters = (D.clusters || []).map(c => `    ${lit(pick(c, ["id", "parent", "label", "x", "y", "w", "h"]))},`);
  return `// cracktro-layout: ${D.engine.algorithm}/${D.engine.routing}, scale ${D.scale}; generated by graph/diagram.mjs${source ? ` from ${source}` : ""}; edit the spec and re-run, never the coordinates
` +
    `{
  w: ${D.frame.w},
  h: ${D.frame.h},
  nodes: {
${nodes.join("\n")}
  },
  edges: [
${edges.join("\n")}
  ],
${clusters.length ? `  clusters: [\n${clusters.join("\n")}\n  ],\n` : ""}}
`;
}

const esc = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A standalone SVG preview with default styling (a file to look at, not slide markup). */
export function toSvg(D, prefix = "dia") {
  const p = prefix;
  const css = `.${p}{background:#0d1117;font-family:ui-sans-serif,system-ui,sans-serif}.${p}-e{fill:none;stroke:#8b949e;stroke-width:2}.${p}-h{fill:none;stroke:#8b949e;stroke-width:2;stroke-linejoin:round}` +
    `.${p}-cluster rect{fill:#161b22;fill-opacity:.3;stroke:#8b949e;stroke-opacity:.7;stroke-width:1.5;stroke-dasharray:6 4}.${p}-cluster-label{fill:#e6edf3;font-size:12px}` +
    `.${p}-s{fill:#161b22;stroke:#58a6ff;stroke-width:2}.${p}-icon{color:#58a6ff}.${p}-t{fill:#e6edf3;font-size:${D.fontSize}px;text-anchor:middle;dominant-baseline:central}` +
    `.${p}-el{fill:#8b949e;font-size:${D.edgeFontSize}px;text-anchor:middle;dominant-baseline:central}`;
  const emit = node => {
    if (typeof node === "string") return esc(node);
    const [tag, attrs, ...kids] = node;
    const a = Object.entries(attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
    return kids.length ? `<${tag}${a}>${kids.map(emit).join("")}</${tag}>` : `<${tag}${a}/>`;
  };
  const [, attrs, ...kids] = tree(D, prefix);
  return emit(["svg", { xmlns: "http://www.w3.org/2000/svg", width: D.frame.w, height: D.frame.h, ...attrs }, ["style", {}, css], ...kids]) + "\n";
}

// ------------------------------------------------------------------------------------------------------------ cli
export function parseArgs(argv) {
  const o = { emit: "json", prefix: "dia" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") o.help = true;
    else if (a === "--out" || a === "-o" || a === "--emit" || a === "--prefix") {
      const v = argv[++i];
      if (v == null) throw new Error(`${a} needs a value`);
      o[a === "-o" ? "out" : a.slice(2)] = v;
    } else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else if (!o.input) o.input = a;
    else throw new Error(`unexpected argument ${a}`);
  }
  if (!["json", "layout", "js", "svg"].includes(o.emit)) throw new Error(`--emit must be json, layout, js or svg, not ${o.emit}`);
  if (!/^[a-z][a-z0-9-]*$/i.test(o.prefix)) throw new Error("--prefix must be a CSS class name");
  return o;
}

export function run(argv = process.argv.slice(2), log = console.log, warn = console.error) {
  const o = parseArgs(argv);
  if (o.help || !o.input) { log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter(l => l.startsWith("//")).map(l => l.slice(3)).join("\n")); return o.help ? 0 : 2; }
  const D = layoutDiagram(JSON.parse(readFileSync(o.input, "utf8")));
  const data = o.emit === "layout" ? toLayout(D, o.input) : o.emit === "js" ? toJs(D, o.prefix, o.input) : o.emit === "svg" ? toSvg(D, o.prefix) : JSON.stringify(D, null, 1) + "\n";
  if (o.out) writeFileSync(o.out, data); else process.stdout.write(data);
  warn(`cracktro: diagram ${D.nodes.length} nodes, ${D.edges.length} edges (${D.engine.algorithm}, ${D.engine.routing}), scale ${D.scale}, labels ${D.fontSize}px${o.out ? ` -> ${o.out}` : ""}`);
  for (const d of D.diagnostics) warn(`cracktro: ${d}`);
  return 0;
}

if (isMain(import.meta.url)) {
  try { process.exitCode = run(); } catch (err) { console.error(`cracktro: ${err.message}`); process.exitCode = 1; }
}
