import Explorer from "../engine/uas-explorer.js";
import { line, mark, noteFor, path, rect, route, text, width } from "./geometry.mjs";
import { list } from "./spec.mjs";

function ticks(start, end, count) {
  const step = (end - start) / count, base = 10 ** Math.floor(Math.log10(step));
  const spacing = base * [1, 2, 5, 10].find(n => n * base >= step);
  const first = Math.ceil(start / spacing);
  return Array.from({ length: count + 1 }, (_, i) => +((first + i) * spacing).toPrecision(15)).filter(t => t <= end);
}

export function timePage(s, domain = s.domain) {
  const items = s.spans ?? s.events;
  const min = Math.min(...items.map(x => x.start)), max = Math.max(...items.map(x => x.end ?? x.start));
  const [start, end] = domain ?? [min, max === min ? min + 1 : max];
  const visible = items.filter(x => (x.end ?? x.start) >= start && x.start <= end);
  if (!visible.length) throw new Error("Time window has no events or spans");
  const unit = s.unit ?? "ms";
  const byId = new Map(items.map(x => [x.id, x]));
  const depth = x => x?.parent ? 1 + depth(byId.get(x.parent)) : 0;
  const lanes = new Map(s.lanes?.map(l => [l.id, l]));
  const tracks = new Map();
  for (const x of visible) {
    const key = x.lane ?? x.track ?? "Events";
    if (!tracks.has(key)) tracks.set(key, []);
    tracks.get(key).push(x);
  }
  const w = Math.max(940, s.frame.w);
  const bases = new Set(visible.map(x => x.timing));
  const names = s.spans ? visible.map(x => Math.max(width(x.label, 24), ...noteFor(s, x.id).map(a => width(a.label, 19))) +
    depth(x) * 24 + (bases.size > 1 ? 150 : 0)) :
    [...tracks.keys()].map(key => width(lanes.get(key)?.label ?? key, 22));
  const left = Math.max(200, ...names) + 60, right = w - 176;
  if (right - left < 300) throw new Error("Track labels leave no time axis; shorten labels or widen the frame");
  const px = Explorer.scale([start, end], [left, right]);
  const xAt = t => px(Math.max(start, Math.min(end, t)));
  const xAtLabel = new Map(), yAt = new Map(), marks = [], guides = [], wires = [];
  const origin = Math.abs(start) > 1e8 ? start : 0;
  const format = t => `${+t.toPrecision(6)} ${unit}`;
  const basis = [...bases].join(" / ");
  guides.push(text("caption", 22, 30, `${basis.toUpperCase()}${origin ? `  /  + from ${origin} ${unit}` : ""}`, 20, "start"));
  if (visible.some(x => x.critical)) guides.push(text("caption", w - 24, 30, "Underlined: critical path", 20, "end"));
  let y = 112;
  const rowHeight = Math.min(100, Math.max(64, (s.frame.h - y - 20) / visible.length));
  if (s.spans) {
    const children = new Map();
    for (const x of items) {
      if (!children.has(x.parent)) children.set(x.parent, []);
      children.get(x.parent).push(x);
    }
    function visit(parent) {
      for (const x of children.get(parent) ?? []) {
        if (visible.includes(x)) {
          yAt.set(x.id, y + rowHeight / 2);
          y += rowHeight + noteFor(s, x.id).length * 26;
        }
        visit(x.id);
      }
    }
    visit(undefined);
  } else for (const [key, xs] of tracks) {
    xs.sort((a, b) => a.start - b.start);
    const intervals = xs.map(x => {
      const half = Math.max(width(x.label, 23), bases.size > 1 ? width(x.timing, 18) : 0, ...noteFor(s, x.id).map(a => width(a.label, 19))) / 2 + 14;
      const from = xAt(x.start), to = xAt(x.end ?? x.start);
      const cx = Math.max(left + half, Math.min(w - half, (from + to) / 2));
      return { a: Math.min(from - 12, cx - half), b: Math.max(to + 12, cx + half), cx };
    });
    // Include the projected label (not just the measured interval) in row packing.
    const order = intervals.map((v, i) => ({ ...v, i })).sort((a, b) => a.a - b.a);
    const { rows, count } = Explorer.packRows(order, Infinity);
    const stride = Math.max(rowHeight, bases.size > 1 ? 86 : 68, (s.frame.h - 156) / tracks.size / count) +
      26 * Math.max(0, ...xs.map(x => noteFor(s, x.id).length));
    const lane = lanes.get(key) ?? { label: key };
    marks.push(mark(lane, "lane", [text("label", 22, y + stride / 2, lane.label, 22, "start")]));
    for (const [j, entry] of order.entries()) {
      const x = xs[entry.i];
      yAt.set(x.id, y + rows[j] * stride + stride / 2 + 14);
      xAtLabel.set(x.id, entry.cx);
    }
    y += stride * count;
    guides.push(line("rule", 20, y, w - 20, y));
  }
  const h = Math.max(s.frame.h, y + 28);
  for (const t of ticks(start - origin, end - origin, Math.max(2, Math.floor((right - left) / 152)))) {
    const x = px(t + origin);
    guides.push(line("rule", x, 90, x, h - 24), text("sub", x, 68, format(t), 20));
  }
  for (const x of visible) {
    const a = xAt(x.start), b = xAt(x.end ?? x.start), cy = yAt.get(x.id);
    const cx = s.spans ? 22 + depth(x) * 24 : xAtLabel.get(x.id);
    const parts = [];
    if (s.spans) {
      parts.push(text("label", cx, cy, x.label, 24, "start"), text("sub", w - 16, cy, format(x.end - x.start), 21, "end"));
      if (depth(x)) parts.push(path("nest", `M${cx - 17},${cy - 15}L${cx - 17},${cy}L${cx - 6},${cy}`));
      // Route nearer rows to the innermost ports so farther arrivals don't cross them.
      const distance = id => Math.abs(cy - yAt.get(id));
      const deps = [...new Set(list(x.dependsOn))].filter(id => yAt.has(id) && byId.get(id).end >= start && x.start >= start)
        .sort((p, q) => distance(p) - distance(q));
      let above = 0, below = 0;
      for (const id of deps) {
        const u = px(byId.get(id).end), v = yAt.get(id), sign = Math.sign(cy - v);
        const port = a + 14 * (sign > 0 ? above++ : below++), tip = cy - sign * (a === b ? 11 : 16);
        const mid = v + sign * rowHeight / 2;
        if (port > b) parts.push(line("nest", port - 14, tip, port, tip));
        wires.push(mark({ id: `dependency:${id}->${x.id}`, from: id, to: x.id }, "dependency",
          route(`M${u},${v}L${u},${mid}L${port},${mid}L${port},${tip}`, [port, mid], [port, tip], 10)));
      }
    } else parts.push(text("label", cx, cy - 28, x.label, 23));
    if (a === b) parts.push(path("point", `M${a},${cy - 11}L${a + 11},${cy}L${a},${cy + 11}L${a - 11},${cy}Z`));
    else parts.push(rect("bar", a, cy - (s.spans ? 16 : 7), b - a, s.spans ? 32 : 14, 6));
    if (x.critical) parts.push(line("critical", a, cy + 22, b, cy + 22));
    if (bases.size > 1) parts.push(text("basis", s.spans ? left - 22 : cx, s.spans ? cy : cy + 21, x.timing, 18, s.spans ? "end" : "middle"));
    marks.push(mark(x, s.spans ? "span" : "event", parts, { description: x.description ?? `${x.timing}: ${x.start}${x.end == null ? "" : ` to ${x.end}`} ${unit}` }));
    const noteY = cy + (!s.spans && bases.size > 1 ? 48 : 30);
    noteFor(s, x.id).forEach((n, i) => marks.push(mark(n, "annotation", [text("sub", cx, noteY + i * 26, n.label, 19, s.spans ? "start" : "middle")])));
  }
  return { frame: { w, h }, marks: [mark({}, "axis", guides), ...wires, ...marks],
    axis: { start, end, left, right, top: 85, bottom: h - 24 } };
}
