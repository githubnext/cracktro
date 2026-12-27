// cracktro-runtime: sketch.js
// A sketch is an output of the slide graph, not another time source.
import { geometry, brushes } from "./sketch-geometry.js";
import { annotate } from "./sketch-annotations.js";
import { illustration, behaviors } from "./sketch-illustrations.js";
import { prediction } from "./sketch-prediction.js";
import { value } from "./sketch-value.js";

const unit = n => {
  if (!Number.isFinite(n)) throw new TypeError("CracktroSketch: expected finite progress");
  return Math.max(0, Math.min(1, n));
};
const bound = x => typeof x === "function" || (typeof x === "string" && x.startsWith("--"));
const ink = "var(--diagram-ink, var(--gh-ink, currentColor))";
let clipId = 0;

// Preserve the actual endpoint (including the last bit of a measurement).
function mix(a, b, t) {
  if (Number.isFinite(a) && Number.isFinite(b)) return t === 1 ? b : a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length)
    return t === 0 ? a : t === 1 ? b : a.map((v, i) => mix(v, b[i], t));
  throw new TypeError("CracktroSketch: morph requires numeric fields or matching point arrays");
}

// Pose bindings and interpolation may return fresh arrays on an unrelated graph revision.
function unchanged(a, b) {
  return a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
    a.every((v, i) => unchanged(v, b[i])));
}

// Split a single cue among strokes. Pause is expressed in the same units as weights.
export function sequence(progress, weights, pause = 0) {
  if (!weights.length || !weights.every(w => Number.isFinite(w) && w > 0) || !Number.isFinite(pause) || pause < 0)
    throw new RangeError("CracktroSketch: expected positive durations and nonnegative pen lift");
  let at = unit(progress) * (weights.reduce((a, b) => a + b) + pause * (weights.length - 1));
  return weights.map(w => {
    const fraction = progress === 1 ? 1 : unit(at / w);
    at -= w + pause;
    return fraction;
  });
}

// Copies keep the source coordinates. Only their presentation transforms move.
export function distribute(shape, offsets, progress = 1) {
  return offsets.map(([x, y], i) => ({
    ...shape, id: `${shape.id}.${i}`,
    ...(shape.domId && { domId: `${shape.domId}-${i}` }),
    ...(shape.key && { key: `${shape.key}-${i}` }),
    transform(frame) {
      const t = unit(value(progress, frame));
      return `translate(${t * x} ${t * y}) ${value(shape.transform, frame) ?? ""}`;
    },
  }));
}

// Consume the layout engines' exact geometry, not copies of their layout logic.
export function fromMark(mark, style = {}) {
  const { id, kind, x, y, width, height, r, points, x1, y1, x2, y2 } = mark;
  const props = { color: mark.stroke, weight: mark.strokeWidth, opacity: mark.opacity, ...style, id };
  switch (kind) {
    case "line": return { ...props, kind, points: [[x1, y1], [x2, y2]] };
    case "circle": return { ...props, kind: "ellipse", cx: x, cy: y, rx: r, ry: r };
    case "rect": return { ...props, kind, x, y, width, height };
    case "polyline": case "polygon": return { ...props, kind: "polyline", points, closed: kind === "polygon" };
    default: throw new TypeError(`CracktroSketch: keep ${kind} in the native visualization`);
  }
}

export function connector(mark, style = {}) {
  const wire = mark.parts.find(([tag, attrs]) => tag === "path" && attrs.class?.split(/\s+/).includes("wire"));
  if (!wire) throw new TypeError(`CracktroSketch: no routed wire on ${mark.id}`);
  return { ...style, id: mark.id, kind: "path", d: wire[1].d };
}

function prepare(shape, options, group) {
  const { id, anchors = {}, key = id, members, domId, construction, transform, opacity = 1,
    progress = 1, erase = 0, shade = 1, retrace = 0, pause = 0, morph, role, ...spec } = shape;
  if (domId) group.id = domId;
  group.dataset.key = key;
  if (members) group.dataset.members = members.join(" ");
  group.dataset.sketch = id;
  spec.id = id;
  spec.seed ??= options.seed ?? 0;
  spec.brush ??= options.brush ?? "pencil";
  if (!spec.color && !["correction", "highlighter"].includes(spec.brush))
    spec.color = options.tokens?.colors?.[role] ?? options.tokens?.ink ?? ink;
  const bindings = Object.entries(spec).filter(([, v]) => bound(v));
  const targets = Object.entries(morph?.to ?? {});
  const path = () => group.ownerDocument.createElementNS(group.namespaceURI, "path");
  const canonical = path();
  canonical.dataset.canonical = "";
  canonical.setAttribute("fill", "none");
  canonical.setAttribute("stroke", "transparent");
  canonical.setAttribute("pointer-events", "stroke");
  group.append(canonical);
  const paths = [];
  let last, lengths, lastProgress, lastShade, lastTrace, named, clip, previousPose, previousAlpha;
  function build(next) {
    const { d: outline, strokes } = geometry(next);
    canonical.setAttribute("d", outline);
    canonical.setAttribute("stroke-width", next.weight ?? brushes[next.brush].weight);
    if (strokes.some(s => s.role === "fill" && !s.fill)) {
      if (!clip) {
        clip = group.ownerDocument.createElementNS(group.namespaceURI, "clipPath");
        clip.id = `cr-sketch-clip-${++clipId}`;
        clip.append(path());
        group.append(clip);
      }
      clip.firstChild.setAttribute("d", outline);
    }
    for (const part of paths) part.trace?.remove();
    // Give the shaft and head separate lengths so a long arrow doesn't pop in at once.
    const layers = next.kind === "arrow" && !(next.broken ?? brushes[next.brush].broken)
      ? strokes.flatMap(stroke => stroke.d.split(/(?=M)/).map(d => ({ ...stroke, d }))) : strokes;
    while (paths.length > layers.length) paths.pop().el.remove();
    layers.forEach((stroke, i) => {
      const el = paths[i]?.el ?? path();
      if (!paths[i]) group.append(el);
      el.removeAttribute("stroke-dasharray");
      const { d, width, color, fill, role } = stroke;
      for (const [name, val] of Object.entries({ d, fill: fill ?? "none", stroke: color, "stroke-width": width,
        "stroke-linecap": "round", "stroke-linejoin": "round", "pointer-events": "none", "data-ink": role }))
        el.setAttribute(name, val);
      if (role === "fill" && !fill) el.setAttribute("clip-path", `url(#${clip.id})`);
      else el.removeAttribute("clip-path");
      paths[i] = { el, stroke };
    });
    last = next;
    lengths = lastProgress = undefined;
  }
  function render(frame) {
    named = value(anchors, frame);
    if (!last || bindings.length || morph) {
      const next = { ...spec };
      for (const [name, v] of bindings) next[name] = value(v, frame);
      if (morph) {
        const t = unit(value(morph.progress, frame));
        for (const [field, to] of targets) {
          const start = next[field] ?? brushes[next.brush]?.[field] ?? (field === "fillOpacity" ? 1 : undefined);
          next[field] = mix(start, value(to, frame), t);
        }
      }
      if (!last || Object.keys(next).some(k => !unchanged(next[k], last[k]))) build(next);
    }
    const pose = value(transform, frame) ?? "";
    const alpha = unit(value(opacity, frame)) * (construction ? unit(value(options.scaffolding ?? 1, frame)) : 1);
    if (previousPose !== pose) group.setAttribute("transform", pose);
    if (previousAlpha !== alpha) group.setAttribute("opacity", alpha);
    previousPose = pose;
    previousAlpha = alpha;
    const p = unit(value(progress, frame)) * (1 - unit(value(erase, frame)));
    const tone = unit(value(shade, frame)), trace = unit(value(retrace, frame));
    const hit = p && alpha ? (last.fill && last.fill !== "none" ? "all" : "stroke") : "none";
    if (canonical.getAttribute("pointer-events") !== hit) canonical.setAttribute("pointer-events", hit);
    if (p === lastProgress && tone === lastShade && trace === lastTrace) return;
    lastProgress = p;
    lastShade = tone;
    lastTrace = trace;
    const partial = (p > 0 && p < 1) || (trace > 0 && trace < 1);
    if (partial && paths.length) lengths ??= paths.map(part => Math.max(.001, part.length ??= part.el.getTotalLength()));
    const phases = partial && paths.length ? sequence(p, lengths, pause) : null;
    const passes = partial && paths.length && trace ? sequence(trace, lengths, pause) : null;
    paths.forEach((part, i) => {
      const fill = part.stroke.role === "fill";
      const amount = (phases?.[i] ?? p) * (fill ? tone : 1);
      reveal(part, part.el, amount);
      if (!fill && (trace || part.trace)) {
        if (!part.trace) {
          part.trace = part.el.cloneNode(false);
          part.trace.setAttribute("stroke-width", part.stroke.width * 1.6);
          group.append(part.trace);
        }
        reveal(part, part.trace, Math.min(amount, passes?.[i] ?? trace));
      }
    });
  }
  function anchor(name = "center") {
    if (!last) throw new Error(`CracktroSketch: sample ${id} before reading anchors`);
    const { x, y, width, height } = canonical.getBBox();
    const at = name => canonical.getPointAtLength(name === "start" ? 0 : canonical.getTotalLength());
    const point = Object.hasOwn(named, name) ? new DOMPoint(...named[name])
      : name === "start" || name === "end" ? at(name)
      : name === "center" ? new DOMPoint(x + width / 2, y + height / 2) : null;
    if (!point) throw new Error(`CracktroSketch: unknown anchor ${id}.${name}`);
    const matrix = group.ownerSVGElement.getCTM()?.inverse().multiply(group.getCTM());
    const result = matrix ? point.matrixTransform(matrix) : point;
    return { x: result.x, y: result.y };
  }
  return { render, anchor, canonical };
}

function reveal(part, el, amount) {
  const { stroke } = part;
  el.setAttribute("opacity", stroke.opacity * (stroke.fill ? amount : Number(amount > 0)));
  // SVG restarts dash patterns at each M. Reveal individual hatch rows,
  // dots and broken contours in pen order instead of drawing all at once.
  if (amount > 0 && amount < 1 && !stroke.fill && /[Mm].*[Mm]/s.test(stroke.d)) {
    part.length ??= el.getTotalLength();
    const moves = part.moves ??= [...stroke.d.matchAll(/[Mm]/g)].map(m => m.index);
    el.setAttribute("d", stroke.d.slice(0, moves[Math.ceil(amount * moves.length)]));
  } else if (amount > 0 && amount < 1 && !stroke.fill) {
    const length = part.length ??= el.getTotalLength();
    el.setAttribute("stroke-dasharray", `${length * amount} ${length}`);
  } else {
    if (part.moves) el.setAttribute("d", stroke.d);
    el.removeAttribute("stroke-dasharray");
  }
}

// Advisory review, not a visual-quality score. Call on the active, scaled slide.
export function check(svg, shapes, frame) {
  const warnings = [];
  for (const shape of shapes) {
    const { id, roughness, seed, construction, ambient, uncertainty, role } = shape;
    const rough = value(roughness, frame) ?? brushes[value(shape.brush ?? "pencil", frame)]?.roughness;
    if (rough > 2 || (role === "evidence" && rough > 0)) warnings.push(`${id}: roughness can move a reading`);
    if (bound(seed)) warnings.push(`${id}: varying seed can jitter on replay`);
    if (ambient && (construction || role === "evidence")) warnings.push(`${id}: remove decorative motion from reference marks`);
    if (uncertainty && !shape.legend) warnings.push(`${id}: explain uncertainty with a labeled interval, not texture alone`);
  }
  const boxes = [];
  for (const el of svg.querySelectorAll("text, [data-annotation]")) {
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height || !el.checkVisibility({ opacityProperty: true })) continue;
    if (el.localName === "text") {
      if (rect.height < 12) warnings.push(`${el.textContent}: label below 12 screen pixels`);
    } else {
      for (const [id, b] of boxes)
        if (rect.left < b.right && rect.right > b.left && rect.top < b.bottom && rect.bottom > b.top)
          warnings.push(`${id} and ${el.dataset.annotation}: check overlapping annotations`);
      boxes.push([el.dataset.annotation, rect]);
    }
  }
  return warnings;
}

export function scene(svg, shapes, options = {}) {
  if (svg?.localName !== "svg") throw new TypeError("CracktroSketch: expected an SVG host");
  const marks = new Map();
  const root = svg.ownerDocument.createElementNS(svg.namespaceURI, "g");
  for (const shape of shapes) {
    if (typeof shape.id !== "string" || !shape.id || marks.has(shape.id))
      throw new TypeError(`CracktroSketch: missing or duplicate id ${shape.id}`);
    const group = root.cloneNode(false);
    marks.set(shape.id, prepare(shape, options, group));
    root.append(group);
  }
  svg.append(root);
  function mark(id) {
    if (!marks.has(id)) throw new Error(`CracktroSketch: unknown mark ${id}`);
    return marks.get(id);
  }
  return {
    render(frame) { for (const item of marks.values()) item.render(frame); },
    anchor: (id, name) => mark(id).anchor(name),
    path: id => mark(id).canonical,
    destroy() { root.remove(); marks.clear(); },
  };
}

export function mount(host, { shapes, annotations = [], ...options }) {
  let drawing, last;
  const notes = [];
  function leave() {
    for (const note of notes.splice(0)) note.destroy();
    drawing?.destroy();
    drawing = last = undefined;
  }
  function enter() {
    leave();
    drawing = scene(host, shapes, options);
    const resolve = target => typeof target === "string" ? drawing.path(target) : target;
    for (const note of annotations)
      notes.push(annotate(host, { ...note, target: resolve(note.target), to: resolve(note.to) }));
  }
  function tick(_, frame) {
    if (last !== frame) drawing.render(frame);
    last = frame;
    for (const note of notes) note.render(frame);
  }
  return { enter, resume: enter, leave, tick, remaining: () => 0,
    still() { if (last) tick(0, last); } };
}

export const CracktroSketch = Object.freeze({
  geometry, brushes, scene, sequence, distribute, fromMark, connector, mount, annotate, illustration, behaviors, prediction, check,
});
if (typeof window !== "undefined") window.CracktroSketch = CracktroSketch;
