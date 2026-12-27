import { geometry } from "./sketch-geometry.js";
import { value } from "./sketch-value.js";

// DOM rectangles use viewport pixels, not deck pixels or SVG viewBox units.
function localPoint(m, x, y) {
  return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
}

function localRect(matrix, { left, right, top, bottom }) {
  const corners = [
    localPoint(matrix, left, top), localPoint(matrix, right, top),
    localPoint(matrix, left, bottom), localPoint(matrix, right, bottom),
  ];
  const x = Math.min(...corners.map(p => p.x)), y = Math.min(...corners.map(p => p.y));
  return { x, y, width: Math.max(...corners.map(p => p.x)) - x,
    height: Math.max(...corners.map(p => p.y)) - y };
}

function measure(svg, target, watch, multiline) {
  if (target == null) return [];
  const projected = target.host && "point" in target;
  if (!projected && typeof target.getBoundingClientRect !== "function") {
    if (Array.isArray(target)) target = { x: target[0], y: target[1] };
    const { x, y, width = 0, height = 0 } = target;
    if (![x, y, width, height].every(Number.isFinite) || width < 0 || height < 0)
      throw new TypeError("Expected a DOM element, Range or finite sketch bounds");
    return [{ x, y, width, height }];
  }
  const node = projected ? target.host : target.commonAncestorContainer ?? target;
  const element = node.nodeType === 1 ? node : node.parentElement;
  if (element) {
    watch.add(element);
    if (element.parentElement) watch.add(element.parentElement);
    if (element.isConnected === false || target.collapsed) return [];
  }
  const screen = svg.getScreenCTM();
  if (!screen || !Number.isFinite(screen.a) || screen.a * screen.d === screen.b * screen.c) return [];
  const matrix = screen.inverse();
  if (projected) {
    // Cracktro3D.project returns canvas-local CSS pixels or null outside the frustum.
    const { host, point } = target;
    if (!point || !host.clientWidth || !host.clientHeight) return [];
    const box = host.getBoundingClientRect();
    const { x, y } = localPoint(matrix, box.left + point[0] * box.width / host.clientWidth,
      box.top + point[1] * box.height / host.clientHeight);
    return Number.isFinite(x + y) ? [{ x, y, width: 0, height: 0 }] : [];
  }
  const rects = multiline && target.getClientRects
    ? [...target.getClientRects()] : [target.getBoundingClientRect()];
  return rects.filter(r => r.width || r.height).map(r => localRect(matrix, r));
}

function unit(binding, frame) {
  const n = value(binding, frame);
  if (!Number.isFinite(n)) throw new RangeError("Expected a finite annotation signal");
  return Math.min(1, Math.max(0, n));
}

// Frame samples cover animated poses. Re-measure the last sample on reflow
// while the graph is paused, ignoring mutations produced by annotations.
function tracking(svg, refresh) {
  const doc = svg.ownerDocument, win = doc.defaultView;
  let observed = new Set();
  const resize = win?.ResizeObserver && new win.ResizeObserver(refresh);
  const changes = win?.MutationObserver && new win.MutationObserver(records => {
    if (records.some(r => !r.target.closest?.("[data-annotation]"))) refresh();
  });
  return watch => {
    if (watch.size) watch.add(svg.ownerSVGElement ?? svg);
    if (watch.size === observed.size && [...watch].every(node => observed.has(node))) return;
    if (!observed.size || !watch.size) {
      const listen = watch.size ? "addEventListener" : "removeEventListener";
      win?.[listen]("resize", refresh);
      doc[listen]("scroll", refresh, true);
      doc.fonts?.[listen]("loadingdone", refresh);
    }
    resize?.disconnect();
    changes?.disconnect();
    for (const node of watch) {
      resize?.observe(node);
      changes?.observe(node, {
        childList: true, subtree: true, characterData: true,
        attributeFilter: ["class", "style", "hidden", "transform", "viewBox", "x", "y", "cx", "cy", "d"],
      });
    }
    observed = watch;
  };
}

function append(parent, name, attributes) {
  const node = parent.ownerDocument.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, val] of Object.entries(attributes)) node.setAttribute(key, val);
  parent.append(node);
  return node;
}

const inline = new Set(["underline", "highlight", "strike", "correction"]);
const kinds = new Set([...inline, "cross", "circle", "box", "bracket", "check",
  "arrow", "connector", "comparison", "callout", "margin", "measurement", "uncertainty"]);

const center = b => [b.x + b.width / 2, b.y + b.height / 2];

// Intersect the ray between two centers with the edge of each semantic target.
function edge(box, towards, gap) {
  const [x, y] = center(box);
  if (!box.width && !box.height) return [x, y];
  const dx = towards[0] - x, dy = towards[1] - y;
  const t = Math.max(Math.abs(dx) / (box.width / 2 + gap), Math.abs(dy) / (box.height / 2 + gap));
  return t > 1 ? [x + dx / t, y + dy / t] : [x, y];
}

function draw(el, spec, boxes, end, text) {
  const { kind, id, seed, color, weight, padding = 5 } = spec;
  const quantitative = kind === "measurement" || kind === "uncertainty";
  const brush = spec.brush ?? (quantitative ? "pen" : kind === "highlight" ? "highlighter" : "correction");
  const roughness = spec.roughness ?? (quantitative ? 0 : undefined);
  let index = 0;
  function mark(kind, shape) {
    const { strokes } = geometry({ id: `${id}:${index++}`, kind, brush, weight, color, seed, roughness,
      overshoot: 0, ...shape });
    for (const s of strokes) append(el, "path", {
      d: s.d, stroke: s.color, "stroke-width": s.width, opacity: s.opacity, fill: "none",
      pathLength: 1, "stroke-dasharray": 1,
    });
  }
  const line = (a, b) => mark("line", { points: [a, b] });

  let label = end ? center(end) : [boxes[0].x, boxes[0].y - padding - 5];
  let align;
  for (const box of boxes) {
    const [cx, cy] = center(box);
    const l = box.x - padding, t = box.y - padding;
    const r = box.x + box.width + padding, b = box.y + box.height + padding;
    switch (kind) {
      case "underline":
        line([l, b], [r, b]);
        break;
      case "highlight":
        mark("line", { points: [[l, cy], [r, cy]], weight: weight ?? (box.height || 12) });
        break;
      case "strike":
      case "correction":
        line([l, cy + 1], [r, cy - 1]);
        if (kind === "correction" && box === boxes[0])
          mark("polyline", { points: [[l - 5, t + 5], [l, t - 4], [l + 5, t + 5]] });
        break;
      case "cross":
        line([l, t], [r, b]);
        line([l, b], [r, t]);
        break;
      case "check": {
        const [x, y] = box.width || box.height ? [r + 8, t] : [cx, cy];
        mark("polyline", { points: [[x - 9, y], [x - 3, y + 7], [x + 11, y - 10]] });
        break;
      }
      case "box":
        mark("rect", { x: l, y: t, width: r - l, height: b - t });
        break;
      case "circle":
        mark("ellipse", { cx, cy, rx: (r - l) / 2, ry: (b - t) / 2 });
        break;
      case "bracket":
        mark("polyline", { points: [[l + 8, t], [l, t], [l, b], [l + 8, b]] });
        mark("polyline", { points: [[r - 8, t], [r, t], [r, b], [r - 8, b]] });
        break;
      case "arrow":
      case "connector":
      case "margin":
      case "callout": {
        if (!end) label = [r + 48, kind === "margin" ? cy : t - 36];
        const start = edge(box, label, padding);
        const finish = end ? edge(end, [cx, cy], padding) : label;
        if (kind === "connector" || kind === "margin") line(start, finish);
        else if (start[0] !== finish[0] || start[1] !== finish[1])
          mark("arrow", { points: kind === "arrow" ? [start, finish] : [finish, start] });
        if (kind === "connector" || kind === "arrow") {
          label = [(start[0] + finish[0]) / 2, (start[1] + finish[1]) / 2 - 6];
          align = "middle";
        } else label = [label[0] + (label[0] < cx ? -6 : 6), label[1]];
        break;
      }
      case "comparison": {
        const [x, y] = center(end);
        const dx = x - cx, dy = y - cy, length = Math.hypot(dx, dy) || 1;
        const k = (spec.bend ?? Math.min(100, length * .6)) / length;
        const control = [cx + dx / 2 + dy * k, cy + dy / 2 - dx * k];
        const a = edge(box, control, padding), b = edge(end, control, padding);
        mark("curve", { points: [a, control, b] });
        label = [(a[0] + 2 * control[0] + b[0]) / 4, (a[1] + 2 * control[1] + b[1]) / 4 - 6];
        align = "middle";
        break;
      }
      case "measurement":
      case "uncertainty": {
        const interval = kind === "uncertainty";
        const vertical = interval && box.height > 0;
        const y = interval ? cy : t;
        const a = end ? [cx, cy] : vertical ? [cx, box.y] : [box.x, y];
        const z = end ? center(end) : vertical ? [cx, box.y + box.height] : [box.x + box.width, y];
        const dx = z[0] - a[0], dy = z[1] - a[1], length = Math.hypot(dx, dy) || 1;
        const u = -dy * 6 / length, v = dx * 6 / length;
        line(a, z);
        for (const [x, y] of [a, z]) line([x - u, y - v], [x + u, y + v]);
        const mx = a[0] + dx / 2, my = a[1] + dy / 2;
        if (interval) mark("ellipse", { cx: mx, cy: my, rx: 4, ry: 4 });
        align = Math.abs(dy) > Math.abs(dx) ? "start" : "middle";
        label = align === "start" ? [mx + 10, my] : [mx, my - 10];
        break;
      }
    }
  }
  if (text) append(el, "text", {
    x: label[0], y: label[1], fill: color ?? "currentColor", "font-size": spec.fontSize ?? 18,
    "text-anchor": align ?? (label[0] < boxes[0].x ? "end" : "start"),
  }).textContent = text;
}

export function annotate(svg, spec) {
  const { id, kind, target, to, progress = 1, opacity = 1 } = spec;
  if (typeof id !== "string" || !id || !kinds.has(kind) || target === undefined)
    throw new TypeError("Expected annotation id, kind and target");
  if (["arrow", "connector", "comparison"].includes(kind) && to === undefined)
    throw new TypeError(`Expected a second target (to) for ${kind}`);
  const el = append(svg, "g", {
    "data-annotation": id, "pointer-events": "none", "stroke-linecap": "round",
    "stroke-linejoin": "round", display: "none",
    ...(spec.text ? { role: "img" } : { "aria-hidden": "true" }),
  });
  let lastFrame, lastShape, destroyed = false;
  const track = tracking(svg, () => { if (lastFrame) render(lastFrame); });

  function render(frame = {}) {
    if (destroyed) return;
    lastFrame = frame;
    const amount = unit(progress, frame), alpha = unit(opacity, frame);
    const watch = new Set();
    const boxes = measure(svg, value(target, frame), watch, inline.has(kind));
    const [end] = measure(svg, value(to, frame), watch, false);
    track(watch);

    if (!boxes.length || (to !== undefined && !end) || !amount || !alpha) {
      el.setAttribute("display", "none");
      return;
    }
    const text = typeof spec.text === "function" ? spec.text(frame) : spec.text;
    const shape = JSON.stringify([boxes, end, text]);
    if (shape !== lastShape) {
      el.replaceChildren();
      draw(el, spec, boxes, end, text);
      if (spec.text) el.setAttribute("aria-label", text ?? "");
      lastShape = shape;
    }
    el.setAttribute("opacity", alpha);
    el.setAttribute("stroke-dashoffset", 1 - amount);
    el.removeAttribute("display");
  }

  function destroy() {
    destroyed = true;
    lastFrame = null;
    track(new Set());
    el.remove();
  }
  return { render, destroy, el };
}
