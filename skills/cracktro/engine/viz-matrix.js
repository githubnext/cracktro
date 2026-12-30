// Portable matrix, dendrogram and directed-network endpoints. See visualizations/matrix.md.
import V from "./viz.js";
import Plot from "./viz-plot.js";

const engine = (() => {
  "use strict";
  const MAX_AXIS = 1024, MAX_CELLS = 16384, MAX_CLUSTER = 128;

  function axis(ids, length, name) {
    if (ids === undefined && length !== undefined)
      return Array.from({ length }, (_, i) => String(i + 1));
    if (!Array.isArray(ids) || (length !== undefined && ids.length !== length))
      throw new TypeError(`${name} must supply one ID per item`);
    V.integer(ids.length, name, 1, MAX_AXIS);
    const seen = new Set();
    for (const id of ids) {
      if (typeof id !== "string" || !id.trim() || id.length > 80 || seen.has(id))
        throw new TypeError(`${name} requires distinct nonempty IDs of at most 80 characters`);
      seen.add(id);
    }
    return ids.slice();
  }

  function shape(grid, name) {
    if (!Array.isArray(grid) || !Array.isArray(grid[0]))
      throw new TypeError(`${name} must be a nonempty rectangular array`);
    const n = V.integer(grid.length, `${name} rows`, 1, MAX_AXIS);
    const p = V.integer(grid[0].length, `${name} columns`, 1, MAX_AXIS);
    for (const row of grid) if (!Array.isArray(row) || row.length !== p)
      throw new TypeError(`${name} must be rectangular`);
    return [n, p];
  }

  function euclidean(a, b) {
    return V.finite(Math.hypot(...a.map((x, k) => x - b[k])), "Euclidean distance");
  }

  function centered(row) {
    const low = Math.min(...row), high = Math.max(...row);
    if (low === high) return null;
    // Remove large offsets before scaling; halve the endpoints to avoid overflow.
    const mid = low / 2 + high / 2, scale = Math.max(high - mid, mid - low);
    const scaled = row.map(x => (x - mid) / scale);
    const mean = scaled.reduce((sum, x) => sum + x, 0) / row.length;
    const values = scaled.map(x => x - mean);
    return { values, squares: values.reduce((sum, x) => sum + x * x, 0) };
  }

  const METRICS = ["euclidean", "sbd", "dtw"];

  /** Distance options apply only to distance matrices built from vectors. */
  function measure({ metric, window, normalize, vectors }, kind) {
    const given = [metric, window, normalize].some(v => v !== undefined);
    if (given && (kind !== "distance" || vectors === undefined))
      throw new TypeError("metric, window and normalize require kind distance with vectors");
    if (kind !== "distance" || vectors === undefined) return null;
    metric ??= "euclidean";
    if (!METRICS.includes(metric)) throw new TypeError(`metric must be one of ${METRICS.join(", ")}`);
    if (window !== undefined && metric !== "dtw") throw new TypeError("window requires metric dtw");
    if (normalize !== undefined && (typeof normalize !== "boolean" || metric === "euclidean"))
      throw new TypeError("normalize must be a boolean and applies to sbd and dtw");
    return { metric, window, normalize: normalize ?? true };
  }

  function pairwise(vectors, kind, measured) {
    const [n] = shape(vectors, "vectors");
    V.integer(n * n, "pairwise cells", 1, MAX_CELLS);
    for (const row of vectors) for (const x of row) V.finite(x, "vector component");
    const data = kind === "correlation" ? vectors.map(centered) : vectors;
    const grid = data.map(() => Array(n));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      const a = data[i], b = data[j];
      let value;
      if (kind === "distance" && measured.metric === "euclidean") value = euclidean(a, b);
      else if (kind === "distance") {
        const options = { method: measured.metric, normalize: measured.normalize };
        if (measured.metric === "dtw" && measured.window !== undefined) options.window = measured.window;
        value = i === j ? 0 : Plot.alignSeries(a, b, options).distance;
      }
      else if (!a || !b) value = null;
      else if (i === j) value = 1;
      else {
        const dot = a.values.reduce((sum, x, k) => sum + x * b.values[k], 0);
        value = Math.max(-1, Math.min(1, dot / Math.sqrt(a.squares * b.squares)));
      }
      grid[i][j] = grid[j][i] = value;
    }
    return grid;
  }

  function read({ values, entries, vectors, rows, columns, metric, window, normalize }, kind) {
    const pairs = kind === "correlation" || kind === "distance";
    if ([values, entries, vectors].filter(v => v !== undefined).length !== 1)
      throw new TypeError("Supply exactly one of values, entries or vectors");
    const measured = measure({ metric, window, normalize, vectors }, kind);
    if (vectors !== undefined) {
      if (!pairs) throw new TypeError("vectors require correlation or distance");
      values = pairwise(vectors, kind, measured);
    }
    let n, p;
    if (entries !== undefined) {
      if (pairs || !Array.isArray(entries)) throw new TypeError("Expected sparse matrix or network entries");
      V.integer(entries.length, "entries", 0, MAX_CELLS);
    } else {
      [n, p] = shape(values, "values");
      V.integer(n * p, "cells", 1, MAX_CELLS);
    }
    rows = axis(rows, n, "rows");
    if (kind !== "matrix") {
      if (p !== n || columns !== undefined) throw new TypeError(`${kind} requires square data; use rows for both axes`);
      columns = rows;
    } else columns = axis(columns, p, "columns");

    const cells = [], allowMissing = kind === "matrix" || (kind === "correlation" && vectors !== undefined);
    function add(row, column, value) {
      if (!allowMissing || value !== null) V.finite(value, "cell value");
      const id = V.id("cell", row, column);
      cells.push({ id, row, column, value: value === 0 ? 0 : value });
      return id;
    }
    if (entries !== undefined) {
      const r = new Set(rows), c = new Set(columns), seen = new Set();
      for (const entry of entries) {
        if (!Array.isArray(entry) || (entry.length !== 2 && entry.length !== 3) ||
            !r.has(entry[0]) || !c.has(entry[1])) throw new TypeError("Invalid sparse entry or unknown row/column ID");
        const id = add(entry[0], entry[1], entry.length === 2 ? 1 : entry[2]);
        if (seen.has(id)) throw new TypeError(`Duplicate entry ${id}`);
        seen.add(id);
      }
    } else {
      for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) {
        const v = values[i][j];
        add(rows[i], columns[j], v);
        if (pairs && vectors === undefined) {
          const invalid = kind === "distance" ? v < 0 || (i === j && v !== 0) : Math.abs(v) > 1 || (i === j && v !== 1);
          if (invalid || v !== values[j][i]) throw new RangeError(`Invalid ${kind} matrix: check symmetry, diagonal and range`);
        }
      }
    }
    return { rows, columns, cells, metric: measured?.metric };
  }

  function hierarchy(names, metric) {
    const d = names.map(() => new Float64Array(names.length));
    for (let i = 0; i < names.length; i++) for (let j = 0; j < i; j++)
      d[i][j] = d[j][i] = metric(i, j);
    const active = names.map((name, slot) => ({ slot, members: [name] })), tree = [];
    while (active.length > 1) {
      // Weighted updates can put equal linkage distances a few ulps apart.
      let a, b, distance = Infinity;
      for (let i = 0; i < active.length; i++) for (let j = i + 1; j < active.length; j++) {
        const candidate = d[active[i].slot][active[j].slot];
        if (candidate < distance * (1 - 2 * Number.EPSILON)) { a = i; b = j; distance = candidate; }
      }
      const { slot: i, members: left } = active[a], { slot: j, members: right } = active[b];
      tree.push({ left, right, distance });
      // Average linkage is an average over leaf pairs, not over two clusters.
      const weight = right.length / (left.length + right.length);
      for (const { slot: k } of active) if (k !== i && k !== j)
        d[i][k] = d[k][i] = d[i][k] + (d[j][k] - d[i][k]) * weight;
      active[a].members = left.concat(right);
      active.splice(b, 1);
    }
    return { order: active[0].members, tree };
  }

  const index = names => new Map(names.map((name, i) => [name, i]));

  // Tarjan emits sink components first: dependencies precede their consumers.
  function components(rows, cells) {
    const edges = new Map(rows.map(id => [id, []])), rank = index(rows);
    for (const { row, column, value } of cells) if (value !== 0) edges.get(row).push(column);
    const visited = new Map(), open = new Set(), stack = [], blocks = [];
    function visit(id) {
      const start = visited.size;
      visited.set(id, start);
      stack.push(id);
      open.add(id);
      let low = start;
      for (const target of edges.get(id)) {
        if (!visited.has(target)) low = Math.min(low, visit(target));
        else if (open.has(target)) low = Math.min(low, visited.get(target));
      }
      if (low === start) {
        const block = [];
        do {
          const member = stack.pop();
          open.delete(member);
          block.push(member);
        } while (block.at(-1) !== id);
        blocks.push(block.sort((a, b) => rank.get(a) - rank.get(b)));
      }
      return low;
    }
    for (const row of rows) if (!visited.has(row)) visit(row);
    return blocks;
  }

  function permutation(ids, names, name) {
    const result = axis(ids, names.length, name), known = new Set(names);
    if (result.some(id => !known.has(id))) throw new TypeError(`${name} must be a permutation of the input IDs`);
    return result;
  }

  function arrange({ rows, columns, cells }, kind, order, directed) {
    let rowOrder = rows, columnOrder = columns, rowTree = [], columnTree = [], blocks = [];
    if (order === "cluster") {
      V.integer(Math.max(rows.length, columns.length), "cluster axis", 1, MAX_CLUSTER);
      const r = index(rows), c = index(columns);
      const grid = rows.map(() => new Float64Array(columns.length));
      for (const { row, column, value } of cells) {
        if (value === null) throw new TypeError("Clustering requires complete data; a cell is undefined");
        grid[r.get(row)][c.get(column)] = value;
      }
      const metric = (i, j) => {
        if (kind === "distance") return grid[i][j];
        if (kind === "correlation") return 1 - grid[i][j];
        return euclidean(grid[i], grid[j]);
      };
      ({ order: rowOrder, tree: rowTree } = hierarchy(rows, metric));
      if (kind === "matrix") {
        const transposed = columns.map((_, j) => grid.map(row => row[j]));
        ({ order: columnOrder, tree: columnTree } = hierarchy(columns, (i, j) => euclidean(transposed[i], transposed[j])));
      } else {
        columnOrder = rowOrder;
        columnTree = rowTree;
      }
    } else if (order === "blocks") {
      if (!directed) throw new TypeError("Block ordering requires adjacency or dependency data");
      blocks = components(rows, cells);
      rowOrder = columnOrder = blocks.flat();
    } else if (order !== "input") {
      if (!order || typeof order !== "object" || (order.rows === undefined && order.columns === undefined))
        throw new TypeError("Expected input, cluster, blocks or a row/column permutation");
      if (order.rows !== undefined) rowOrder = permutation(order.rows, rows, "order.rows");
      if (order.columns !== undefined) columnOrder = permutation(order.columns, columns, "order.columns");
      else if (kind !== "matrix") columnOrder = rowOrder;
    }
    return { rowOrder, columnOrder, rowTree, columnTree, blocks };
  }

  function axisMarks(scene, row, names, tree, start, step, edge) {
    const { marks, width, height } = scene, group = row ? "row" : "column";
    const ends = new Map();
    names.forEach((name, i) => {
      const pos = start + step * (i + .5);
      ends.set(name, [pos, 0]);
      const fontSize = row ? Math.min(15, step * .7, width * .125 / name.length)
        : Math.min(15, height * .06, step * .9 / name.length);
      marks.push({ id: V.id(group, name), group, kind: "text", label: `${group}: ${name}`, text: name,
        x: row ? edge - width * .01 : pos, y: row ? pos : edge - height * .045,
        anchor: row ? "end" : "middle", fontSize, fill: "currentColor" });
    });
    const peak = tree.at(-1)?.distance || 1;
    const point = (p, d) => row ? [edge - width * (.15 + .16 * (d / peak)), p]
      : [p, edge - height * (.09 + .18 * (d / peak))];
    for (const { left, right, distance } of tree) {
      const [a, da] = ends.get(left[0]), [b, db] = ends.get(right[0]);
      marks.push({ id: V.id(group, "merge", ...left, ...right), group: "branch", kind: "polyline",
        label: `${group} merge: ${left.join(", ")} with ${right.join(", ")} at ${distance}`,
        points: [point(a, da), point(a, distance), point(b, distance), point(b, db)],
        stroke: "currentColor", strokeWidth: Math.min(1.5, step / 5), fill: "none" });
      ends.set(left[0], [a + (b - a) / 2, distance]);
    }
  }

  function style({ id, row, column, value }, kind, maxAbs) {
    let relation = "by";
    if (kind === "dependency") relation = value ? "depends on" : "does not depend on";
    if (kind === "adjacency") relation = value ? "points to" : "has no link to";
    return { id, group: "cell", label: `${row} ${relation} ${column}: ${value ?? "undefined"}`,
      fill: value === null ? "#b8c1cc" : value === 0 ? "#e9eff5" : value < 0 ? "#923600" : "#00578d",
      opacity: value ? .15 + .85 * (Math.abs(value) / maxAbs) : 1 };
  }

  function matrix(scene, directed) {
    const { width, height, kind, marks, rowOrder, columnOrder, rowTree, columnTree, blocks } = scene;
    const rows = index(rowOrder), columns = index(columnOrder);
    const w = width * (rowTree.length ? .64 : .82), h = height * (columnTree.length ? .67 : .87);
    const gw = kind === "matrix" ? w : Math.min(w, h), gh = kind === "matrix" ? h : gw;
    const left = width * .98 - w + (w - gw) / 2, top = height * .98 - h + (h - gh) / 2;
    const dx = gw / columns.size, dy = gh / rows.size, gap = Math.min(1, dx * .04, dy * .04);
    marks.push({ id: V.id("grid"), kind: "rect", label: "Matrix grid; omitted cells are zero",
      x: left, y: top, width: gw, height: gh, fill: "#e9eff5" });
    axisMarks(scene, true, rowOrder, rowTree, top, dy, left);
    axisMarks(scene, false, columnOrder, columnTree, left, dx, top);
    for (const cell of scene.cells) {
      const { row, column, value } = cell, paint = style(cell, kind, scene.maxAbs);
      const x = left + dx * columns.get(column) + gap, y = top + dy * rows.get(row) + gap;
      const w = dx - 2 * gap, h = dy - 2 * gap, cx = x + w / 2, cy = y + h / 2;
      // Eight perimeter samples correspond to the arrow vertices in network view.
      if (directed) marks.push({ ...paint, kind: "polygon", points: [
        [x, y], [cx, y], [x + w, y], [x + w, cy], [x + w, y + h], [cx, y + h], [x, y + h], [x, cy],
      ] });
      else marks.push({ ...paint, kind: "rect", x, y, width: w, height: h });
      const text = value === null ? "?" : Number.isInteger(value) ? String(value) : value.toPrecision(3);
      const fontSize = Math.min(16, h * .55, w * .88 / text.length);
      if (fontSize >= 9 && (!directed || value !== 0))
        marks.push({ id: V.id("value", row, column), group: "value", kind: "text", label: paint.label,
          text, x: cx, y: cy, fontSize, anchor: "middle", fill: value && paint.opacity > .75 ? "#fff" : "#000" });
    }
    for (const block of blocks) if (block.length > 1) {
      const i = rows.get(block[0]);
      marks.push({ id: V.id("block", ...block), group: "block", kind: "rect",
        label: `Mutually reachable: ${block.join(", ")}`, x: left + i * dx, y: top + i * dy,
        width: dx * block.length, height: dy * block.length, stroke: "#111827", strokeWidth: 2 * gap, fill: "none" });
    }
  }

  function network(scene) {
    const { width, height, kind, marks, rowOrder } = scene, n = rowOrder.length;
    const size = Math.min(width, height), r = n === 1 ? .068 : Math.min(.068, .14 * Math.sin(Math.PI / n));
    const project = (x, y) => [width / 2 + size * x, height / 2 + size * y];
    const nodes = new Map(rowOrder.map((id, i) => {
      const angle = 2 * Math.PI * i / n;
      return [id, n === 1 ? [0, 0] : [.32 * Math.sin(angle), -.32 * Math.cos(angle)]];
    }));
    for (const cell of scene.cells) {
      if (!cell.value) continue;
      const [x, y] = nodes.get(cell.row), [u, v] = nodes.get(cell.column);
      let points;
      if (cell.row === cell.column) {
        points = [[-.8, -.45], [-1.15, -1.65], [0, -2.35], [1.15, -1.65], [.8, -.45], [.86, -1.53], [0, -1.97], [-.86, -1.53]]
          .map(([a, b]) => project(x + r * a, y + r * b));
      } else {
        // Offset each directed shaft to its right, separating reciprocal edges.
        const length = Math.hypot(u - x, v - y), dx = (u - x) / length, dy = (v - y) / length;
        const point = (a, b) => project(x + a * dx - b * dy, y + a * dy + b * dx);
        const base = length - 2 * r;
        points = [point(0, .3 * r), point(base, .3 * r), point(base, 0), point(length - .9 * r, .45 * r),
          point(base, .9 * r), point(base, .6 * r), point(0, .6 * r), point(0, .45 * r)];
      }
      marks.push({ ...style(cell, kind, scene.maxAbs), kind: "polygon", points });
    }
    for (const [name, pos] of nodes) {
      const [x, y] = project(...pos);
      marks.push({ id: V.id("node", name), group: "node", label: `Node: ${name}`, kind: "circle",
        x, y, r: r * size, fill: "#142b43" });
      marks.push({ id: V.id("row", name), group: "row", label: `Node: ${name}`, kind: "text", text: name,
        x, y, anchor: "middle", fontSize: Math.min(15, r * size, r * size * 2 / name.length), fill: "#fff" });
    }
  }

  function layout(config) {
    const size = V.size(config), { kind = "matrix", view = "matrix", order = "input" } = config;
    const directed = kind === "adjacency" || kind === "dependency";
    if (!directed && !["matrix", "correlation", "distance"].includes(kind)) throw new TypeError("Unknown matrix kind");
    if (view !== "matrix" && !(view === "network" && directed))
      throw new TypeError("Expected matrix view or an adjacency/dependency network");
    const data = read(config, kind), { rows, columns, cells } = data;
    const arranged = arrange(data, kind, order, directed);
    let maxAbs = kind === "correlation" ? 1 : 0, missing = 0, nonzero = 0;
    for (const { value } of cells) {
      if (value === null) missing++;
      else if (value !== 0) { nonzero++; maxAbs = Math.max(maxAbs, Math.abs(value)); }
    }
    let summary = view === "network" ? `${kind} network: ${rows.length} nodes, ${nonzero} directed links.`
      : `${rows.length} by ${columns.length} ${kind === "matrix" ? "" : kind + " "}matrix.`;
    if (kind === "dependency") summary += " The source depends on the target.";
    if (directed && view === "matrix") summary += " Rows are sources, columns are targets.";
    if (data.metric) summary += ` Metric: ${data.metric}.`;
    if (order === "cluster") summary += " Average-linkage order.";
    if (order === "blocks") summary += ` ${arranged.blocks.length} strongly connected components, sinks first.`;
    if (missing) summary += ` ${missing} undefined cells.`;
    summary += nonzero ? ` Blue positive, orange negative, intensity up to ${maxAbs}.` : " No nonzero entries.";
    if (config.summary !== undefined) {
      if (typeof config.summary !== "string" || !config.summary.trim()) throw new TypeError("Expected a nonempty summary");
      summary = config.summary;
    }
    const scene = { ...size, ...arranged, kind, view, summary, cells, maxAbs, marks: [] };
    if (data.metric) scene.metric = data.metric;
    if (view === "network") network(scene);
    else matrix(scene, directed);
    return scene;
  }

  return { layout };
})();

export default engine;
