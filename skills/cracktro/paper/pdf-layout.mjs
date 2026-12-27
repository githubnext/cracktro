import { AnnotationMode, OPS, Util } from "pdfjs-dist/legacy/build/pdf.mjs";

const caption = /^(fig(?:ure)?\.?|table|chart)\s+([A-Z]?\d+(?:\.\d+)*[a-z]?|[IVXLCDM]+)(?=\s*[:.|–—-]|\s*\n|$)/i;
const round = x => Math.round(x * 100) / 100;
const width = b => b[2] - b[0];
const height = b => b[3] - b[1];
const shared = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
const overlaps = (a, b) => shared(a, b) > 0 && a[1] < b[3] && b[1] < a[3];
const contains = (a, b) => a[0] <= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] >= b[3];

function union(a, b) {
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
}

function clip([x, y, end, foot], view, pad = 0) {
  return [Math.max(0, x - pad), Math.max(0, y - pad),
    Math.min(view.width, end + pad), Math.min(view.height, foot + pad)].map(round);
}

function project(box, matrix) {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  Util.axialAlignedBoundingBox(box, matrix, bounds);
  return bounds.map(round);
}

function textRuns({ items, styles }, view) {
  const runs = [];
  let overlays = 0;
  for (const item of items) {
    if (!item.str.trim()) continue;
    // TeX can draw a symbol such as ≠ as a zero-width glyph over another one.
    if (!(item.width > 0)) {
      overlays++;
      continue;
    }
    const m = Util.transform(view.transform, item.transform);
    const font = styles[item.fontName];
    // Some embedded fonts report zero or non-finite ascent and descent.
    const descent = Number.isFinite(font.descent) ? font.descent : 0;
    const ascent = Number.isFinite(font.ascent) && font.ascent > descent ? font.ascent : descent + 1;
    const size = Math.hypot(m[2], m[3]);
    const length = Math.hypot(m[0], m[1]);
    if (!size || !length) continue;
    const box = font.vertical
      ? [descent, -item.height * view.userUnit / size, ascent, 0]
      : [0, descent, item.width * view.userUnit / length, ascent];
    const bbox = clip(project(box, m), view);
    if (width(bbox) > 0 && height(bbox) > 0) {
      runs.push({ text: item.str.trim(), bbox, size, baseline: m[5], horizontal: !font.vertical && Math.abs(m[1]) < 0.01 });
    }
  }
  return { runs, overlays };
}

// Preserve content-stream order across columns, joining adjacent style runs
// before looking for captions. A wrapped "Figure 2. Although ..." inside a
// paragraph must not become a second caption.
function paragraphs(runs) {
  const lines = [];
  for (const run of runs) {
    const last = lines.at(-1);
    const gap = last && run.bbox[0] - last.bbox[2];
    if (last?.horizontal && run.horizontal && Math.abs(last.baseline - run.baseline) < 1
        && gap >= -1 && gap < run.size * 1.5) {
      last.text += (gap > run.size * 0.12 ? " " : "") + run.text;
      last.bbox = union(last.bbox, run.bbox);
    } else {
      lines.push({ ...run });
    }
  }
  const blocks = [];
  let prior;
  for (const line of lines) {
    const block = blocks.at(-1);
    if (prior?.horizontal && line.horizontal && Math.abs(prior.size - line.size) < 0.3
        && line.baseline - prior.baseline > 0.6 * line.size && line.baseline - prior.baseline < 1.55 * line.size
        && Math.abs(block.bbox[0] - line.bbox[0]) <= line.size * 1.2
        && shared(block.bbox, line.bbox) > 0) {
      block.text += "\n" + line.text;
      block.bbox = union(block.bbox, line.bbox);
    } else {
      blocks.push({ text: line.text, bbox: line.bbox });
    }
    prior = line;
  }
  return blocks;
}

// PDF.js 6 packs moveTo, lineTo and closePath in the drawing buffer.
// Ignore curved paths rather than treating their bounding boxes as rules.
function pathSegments(data, matrix) {
  const segments = [];
  let first, point;
  for (let i = 0; i < data.length;) {
    const op = data[i++];
    if (op !== 0 && op !== 1 && op !== 4) return [];
    const next = op === 4 ? first : [data[i++], data[i++]];
    if (op !== 4) Util.applyTransform(next, matrix);
    if (op === 0) first = next;
    else if (point && next) segments.push(union([...point, ...point], [...next, ...next]).map(round));
    point = next;
  }
  return segments;
}

function graphics({ fnArray, argsArray }, view) {
  const stack = [], frames = [], rules = [];
  let matrix = view.transform, depth = 0, group, paths = 0;
  function frame(method, box) {
    if (!box || depth) return;
    const bbox = clip(project(box, matrix), view);
    if (width(bbox) >= view.width * 0.12 && height(bbox) >= 20 && height(bbox) < view.height * 0.95) {
      frames.push({ method, bbox });
    }
  }
  for (const [i, op] of fnArray.entries()) {
    const args = argsArray[i];
    switch (op) {
      case OPS.save: stack.push(matrix); break;
      case OPS.restore: matrix = stack.pop(); break;
      case OPS.transform: matrix = Util.transform(matrix, args); break;
      case OPS.beginGroup: group = args[0]; break;
      case OPS.paintFormXObjectBegin:
        stack.push(matrix);
        if (args[0]) matrix = Util.transform(matrix, args[0]);
        // A transparency group carries the outer form's clipping box.
        frame("figure", args[1] ?? group?.bbox);
        depth++;
        group = undefined;
        break;
      case OPS.paintFormXObjectEnd:
        depth--;
        matrix = stack.pop();
        break;
      case OPS.paintImageXObject:
      case OPS.paintInlineImageXObject:
        frame("image", [0, 0, 1, 1]);
        break;
      case OPS.constructPath: {
        if (depth || !args[2]) break;
        paths++;
        const edges = pathSegments(args[1][0], matrix);
        const straight = edges.filter(e => width(e) < 1 || height(e) < 1);
        if (straight.length === 4 && edges.length === 4) frame("rect", args[2]);
        for (const edge of straight) if (width(edge) + height(edge) >= 4) rules.push(edge);
        break;
      }
    }
  }
  const merged = [];
  for (const frame of frames.sort((a, b) => a.method.localeCompare(b.method)
    || Math.round(a.bbox[0]) - Math.round(b.bbox[0]) || a.bbox[1] - b.bbox[1])) {
    const last = merged.at(-1);
    const a = last?.bbox, b = frame.bbox;
    if (last?.method === "figure" && frame.method === "figure"
        && Math.abs(a[0] - b[0]) < 1 && Math.abs(a[2] - b[2]) < 1 && b[1] - a[3] >= -1 && b[1] - a[3] <= 6) {
      a[3] = b[3];
    } else merged.push(frame);
  }
  return { frames: merged, rules, paths };
}

function matchFrame(cap, frames, table) {
  const matches = [];
  for (const frame of frames) {
    const b = frame.bbox;
    const overlap = shared(cap, b);
    if (overlap < 0.5 * Math.min(width(cap), width(b))) continue;
    const below = b[1] >= cap[3] - 2;
    const gap = below ? b[1] - cap[3] : cap[1] - b[3];
    if (gap >= -2 && gap <= 48) {
      matches.push({ frame, wrongSide: below !== table, rect: frame.method === "rect", gap: Math.abs(gap), overlap });
    }
  }
  return matches.sort((a, b) => a.wrongSide - b.wrongSide || a.rect - b.rect
    || a.gap - b.gap || b.overlap - a.overlap)[0]?.frame;
}

function context(cap, blocks, view, tableSpans) {
  let top = 0, bottom = view.height;
  for (const { text, bbox } of blocks) {
    if (shared(cap, bbox) <= 0 || text.length < 80 || width(bbox) < 0.75 * width(cap)) continue;
    if (bbox[3] <= cap[1]) top = Math.max(top, bbox[3]);
    if (bbox[1] >= cap[3]) bottom = Math.min(bottom, bbox[1]);
  }
  if (!tableSpans) return [0, top, view.width, cap[3]];
  // Repeated horizontal rules can bound a column even without a cell grid.
  // Don't borrow a span from another column or across the next paragraph.
  const span = matchFrame(cap, tableSpans.filter(({ bbox: b }) => b[0] <= cap[0] + 1 && b[2] >= cap[2] - 1
    && b[1] >= cap[3] - 2 && b[3] <= bottom), true);
  const fallback = [0, cap[1], view.width, bottom];
  if (!span || span.extraColumn) return fallback;
  let box = union(cap, span.bbox);
  if (span.trailingContent) {
    const note = blocks.filter(b => b.bbox[1] >= span.bbox[3] && shared(span.bbox, b.bbox) > 0)
      .sort((a, b) => a.bbox[1] - b.bbox[1])[0];
    if (!note || note.bbox[1] - box[3] > 8 || caption.test(note.text)) return fallback;
  }
  if (blocks.some(({ bbox }) => overlaps(box, bbox) && (bbox[0] < box[0] - 1 || bbox[2] > box[2] + 1))) return fallback;
  // A long note directly under the last rule can itself look like prose.
  for (const { bbox, text } of blocks.filter(b => b.bbox[1] >= span.bbox[3] && shared(span.bbox, b.bbox) > 0)
    .sort((a, b) => a.bbox[1] - b.bbox[1])) {
    if (bbox[1] - box[3] > 8) return fallback;
    if (caption.test(text)) break;
    box = union(box, bbox);
  }
  return box;
}

function tableLayout(runs, box) {
  const lines = [];
  for (const run of runs.filter(r => contains(box, r.bbox)).sort((a, b) => a.baseline - b.baseline)) {
    if (!lines.length || run.baseline - lines.at(-1)[0].baseline > 2) lines.push([]);
    lines.at(-1).push(run);
  }
  return lines.map(line => {
    let text = "", right = box[0];
    for (const run of line.sort((a, b) => a.bbox[0] - b.bbox[0])) {
      const col = Math.round((run.bbox[0] - box[0]) / 5);
      const gap = run.bbox[0] - right;
      const spaces = gap > run.size * 0.12 ? Math.max(1, col - text.length) : 0;
      text += " ".repeat(Math.min(spaces, 160)) + run.text;
      right = run.bbox[2];
    }
    return text;
  }).join("\n");
}

// Only infer cells for closed, fully ruled grids. Partial rules and spanning
// cells retain positioned text and a composite crop instead of invented cells.
function tableFrames(rules, runs) {
  const horizontal = rules.filter(e => height(e) < 1);
  const vertical = rules.filter(e => width(e) < 1);
  const groups = new Map();
  for (const [x, y, end] of horizontal) {
    const key = `${Math.round(x)}:${Math.round(end)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(y);
  }
  const unique = values => values.sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 1);
  const grids = [], spans = [];
  for (const [key, lines] of groups) {
    const ys = unique(lines);
    if (ys.length < 3) continue;
    const [left, right] = key.split(":").map(Number);
    const gaps = ys.slice(1).map((y, i) => y - ys[i]);
    const sortedGaps = [...gaps].sort((a, b) => a - b);
    const medianGap = sortedGaps[Math.floor(sortedGaps.length / 2)];
    const clusters = [];
    let cluster = [ys[0]];
    for (let i = 1; i < ys.length; i++) {
      const y = ys[i], previous = ys[i - 1];
      const captionBetween = runs.some(run => caption.test(run.text)
        && shared(run.bbox, [left, 0, right, 0]) > 0
        && (run.bbox[1] + run.bbox[3]) / 2 > previous
        && (run.bbox[1] + run.bbox[3]) / 2 < y);
      const unusuallyLargeGap = gaps[i - 1] > Math.max(8, medianGap * 2.5);
      if ((captionBetween || unusuallyLargeGap) && cluster.length >= 3 && ys.length - i >= 3) {
        clusters.push(cluster);
        cluster = [];
      }
      cluster.push(y);
    }
    clusters.push(cluster);
    for (const tableYs of clusters) {
      if (tableYs.length < 3) continue;
      const bbox = [left, tableYs[0], right, tableYs.at(-1)];
      const rowRuns = runs.filter(({ bbox: b }) => {
        const y = (b[1] + b[3]) / 2;
        return y >= bbox[1] && y <= bbox[3];
      });
      const rowAnchors = rowRuns.filter(({ bbox: b }) => (b[0] + b[2]) / 2 >= left - 1
        && (b[0] + b[2]) / 2 <= right + 1).map(({ bbox: b }) => (b[1] + b[3]) / 2);
      const outsideRuns = rowRuns.filter(({ bbox: b }) => (b[0] < left - 1 || b[2] > right + 1)
        && rowAnchors.some(y => Math.abs(y - (b[1] + b[3]) / 2) <= 2));
      const extraColumn = outsideRuns.some((run, i) => outsideRuns.slice(i + 1).some(other =>
        Math.abs(run.bbox[0] - other.bbox[0]) < 20
        && Math.abs((run.bbox[1] + run.bbox[3]) - (other.bbox[1] + other.bbox[3])) > 2));
      const nextCaption = runs.filter(run => caption.test(run.text)
        && shared(run.bbox, bbox) > 0
        && (run.bbox[1] + run.bbox[3]) / 2 > bbox[3])
        .reduce((next, run) => Math.min(next, (run.bbox[1] + run.bbox[3]) / 2), Infinity);
      const trailingContent = runs.some(({ bbox: b }) => {
        const y = (b[1] + b[3]) / 2;
        return b[1] > bbox[3] + 10 && y < nextCaption && shared(bbox, b) > 0;
      });
      spans.push({ bbox, extraColumn, trailingContent });
      if (vertical.length < 3) continue;
      const xs = unique(vertical.filter(([x, y, , end]) => x >= left - 1 && x <= right + 1
        && y <= tableYs[0] + 1 && end >= tableYs.at(-1) - 1).map(e => e[0]));
      if (xs.length < 3 || xs[0] > left + 1 || xs.at(-1) < right - 1 || xs.length * tableYs.length > 10000) continue;
      const rows = tableYs.slice(1).map(() => xs.slice(1).map(() => ""));
      for (const { text, bbox: [x, y, end, foot] } of runs) {
        const col = xs.findIndex(v => v > (x + end) / 2) - 1;
        const row = tableYs.findIndex(v => v > (y + foot) / 2) - 1;
        if (row >= 0 && col >= 0) rows[row][col] += (rows[row][col] ? " " : "") + text;
      }
      grids.push({ method: "grid", bbox, rows });
    }
  }
  return { grids, spans };
}

export async function layout(page, view, warnings) {
  const { runs, overlays } = textRuns(await page.getTextContent(), view);
  if (overlays) warnings.push(`${overlays} zero-width overlay glyph(s) omitted from text; a symbol such as ≠ may read as =. Verify visually.`);
  const blocks = paragraphs(runs);
  const { frames, rules, paths } = graphics(await page.getOperatorList({ annotationMode: AnnotationMode.DISABLE }), view);
  const visuals = [];
  let tables;
  for (const block of blocks) {
    const match = caption.exec(block.text);
    if (!match) continue;
    const cap = block.bbox, label = match[0], table = match[1].toLowerCase() === "table";
    if (table) tables ??= tableFrames(rules, runs);
    const frame = (table && matchFrame(cap, tables.grids, true)) || matchFrame(cap, frames, table);
    if (!frame) warnings.push(`${label}: no nearby frame; check context against full page.`);
    let region = union(cap, frame?.bbox ?? context(cap, blocks, view, table && tables.spans));
    // Panel titles can be separate native text just above a bitmap.
    if (frame?.method === "image" && !table) {
      for (const { bbox } of blocks) {
        const gap = frame.bbox[1] - bbox[3];
        if (gap >= 0 && gap <= 5 && height(bbox) <= 20 && shared(region, bbox) > 0) region = union(region, bbox);
      }
    }
    const bbox = clip(region, view, 5);
    const visual = { label, caption: block.text, captionBBox: cap, method: frame?.method ?? "context", bbox };
    if (frame?.rows) visual.rows = frame.rows;
    if (table) visual.layout = tableLayout(runs, bbox);
    visuals.push(visual);
  }
  for (const { method, bbox } of frames) {
    if (method === "rect" || width(bbox) < view.width * 0.2 || height(bbox) < 50
        || visuals.some(v => overlaps(v.bbox, bbox))) continue;
    warnings.push("Uncaptioned graphic; check extent and attribution on the page.");
    visuals.push({ method, bbox: clip(bbox, view, 5) });
  }
  if (!visuals.length && (frames.length || paths > 10)) warnings.push("Graphics without a recognized caption; inspect the page.");
  return { blocks, visuals };
}

export function groupLabels(blocks, visuals) {
  const prose = [], labels = [];
  for (const block of blocks) {
    const figure = visuals.find(v => v.method === "figure" && block.bbox !== v.captionBBox && contains(v.bbox, block.bbox));
    if (figure) labels.push({ ...block, visual: figure.image });
    else prose.push(block);
  }
  return prose.concat(labels.sort((a, b) => a.visual.localeCompare(b.visual)
    || a.bbox[1] - b.bbox[1] || a.bbox[0] - b.bbox[0] || a.text.localeCompare(b.text)));
}
