import { card, cardSize, line, mark, noteFor, rect, route, text, width } from "./geometry.mjs";

// Cut between events, never through a note or self-call. Keep column order even on focused pages.
export function sequencePages(s) {
  const at = new Map(s.messages.map((m, i) => [m.id, i]));
  const pages = [];
  let rows = [], height = 152;
  for (const [i, m] of s.messages.entries()) {
    const notes = noteFor(s, m.id);
    const overlaps = r => at.get(r.from) <= i && at.get(r.to) >= i;
    const regions = s.regions.filter(overlaps);
    const label = [m.label, m.time].filter(x => x != null).join("  /  ");
    const h = 76 + (m.from === m.to ? 32 : 0) + 30 * (notes.length + (m.note ? 1 : 0));
    const headers = regions.filter(r => r.from === m.id);
    const participants = [m.from, m.to, ...s.activations.filter(overlaps).map(a => a.participant)];
    const used = new Set([...participants, ...rows.flatMap(r => r.participants)]);
    if (rows.length && (used.size > 6 || rows.length >= (s.pageSize ?? 7) || height + h + headers.length * 38 > s.frame.h - 20)) {
      pages.push(rows);
      rows = []; height = 152;
    }
    const top = rows.length ? headers : regions;
    height += top.length * 38;
    rows.push({ m, i, notes, label, y: height + 48, top, h, participants });
    height += h;
  }
  pages.push(rows);
  return pages.map(rows => {
    const used = new Set(rows.flatMap(r => r.participants));
    const columns = s.participants.filter(p => s.participants.length <= 6 || used.has(p.id));
    const sizes = columns.map(p => cardSize(s, p, 27));
    const gaps = sizes.slice(1).map((b, i) => (sizes[i].w + b.w) / 2 + 42);
    let left = sizes[0].w / 2 + 24, right = sizes.at(-1).w / 2 + 24;
    for (const { m, label, notes } of rows) {
      const [a, b] = [m.from, m.to].map(id => columns.findIndex(p => p.id === id)).sort((x, y) => x - y);
      const space = Math.max(width(label, 23), width(m.note ?? "", 20), ...notes.map(n => width(n.label, 20))) + 64;
      if (a === b && b === gaps.length) right = Math.max(right, space);
      else for (let j = a; j < Math.max(b, a + 1); j++) gaps[j] = Math.max(gaps[j], space / Math.max(1, b - a));
    }
    const min = left + right + gaps.reduce((a, b) => a + b, 0);
    const w = Math.max(s.frame.w, min), h = Math.max(s.frame.h, rows.at(-1).y + rows.at(-1).h - 18);
    const slack = (w - min) / Math.max(1, columns.length);
    left += slack / 2;
    const xs = new Map(columns.map((p, i) => [p.id, left + gaps.slice(0, i).reduce((x, g) => x + g + slack, 0)]));
    const marks = [], headers = [];
    for (const [i, p] of columns.entries()) {
      const cx = xs.get(p.id), { w: cw, h: ch } = sizes[i];
      headers.push(...card(s, p, { x: cx - cw / 2, y: 16, w: cw, h: ch, cx, cy: 16 + ch / 2, shape: "box" }, 27));
      marks.push(mark({ id: p.id }, "lifeline", [line("life", cx, ch + 16, cx, h - 18)]));
    }
    const range = r => rows.filter(row => at.get(r.from) <= row.i && row.i <= at.get(r.to));
    for (const r of s.regions) {
      const group = range(r);
      if (!group.length) continue;
      const first = group[0], last = group.at(-1);
      const y = first.y - 48 - (first.top.length - first.top.indexOf(r)) * 38;
      marks.push(mark(r, "region", [rect("band", 10, y, w - 20, last.y + last.h - 49 - y),
        text("caption", 30, y + 19, `${r.type.toUpperCase()}  /  ${r.label}`, 20, "start")]));
    }
    for (const a of s.activations) {
      const group = range(a);
      if (!group.length) continue;
      marks.push(mark(a, "activation", [rect("active-bar", xs.get(a.participant) - 7, group[0].y - 8, 14, group.at(-1).y - group[0].y + 16, 4)]));
    }
    marks.push(...headers);
    for (const { m, y, label, notes, i } of rows) {
      const x = xs.get(m.from), u = xs.get(m.to), self = x === u;
      const end = self ? y + 32 : y, turn = x + 90;
      const d = self ? `M${x},${y}L${turn},${y}L${turn},${end}L${x},${end}` : `M${x},${y}L${u},${y}`;
      const cx = self ? x + Math.max(width(label, 23), width(m.note ?? "", 20), ...notes.map(n => width(n.label, 20))) / 2 + 18 : (x + u) / 2;
      const parts = [...route(d, [self ? turn : x, end], [u, end]),
        text("edge-label", cx, y - 21, label, 23), text("ordinal", 32, y - 2, String(i + 1).padStart(2, "0"), 19)];
      if (m.note) parts.push(text("sub", cx, end + 23, m.note, 20));
      marks.push(mark(m, "message", parts));
      notes.forEach((a, j) => marks.push(mark(a, "annotation", [text("sub", cx, end + 23 + 30 * (j + (m.note ? 1 : 0)), a.label, 20)])));
    }
    return { frame: { w, h }, marks };
  });
}
