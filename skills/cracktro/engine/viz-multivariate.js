// Portable profiles, scatterplot matrices, star glyphs and discrete graphical-model transforms. See visualizations/multivariate.md.
import V from "./viz.js";
import P from "./viz-plot.js";

const engine = (() => {
  "use strict";

  const MAX_MARKS = 50_000;

  function project(axis, value, range) {
    return P.linear(axis.domain, range).position(value);
  }
  function invert(axis, position, range) {
    const scale = P.linear(axis.domain, range);
    const value = scale.invert(position);
    if (axis.observations === undefined) return value;
    if (!Array.isArray(axis.observations) || axis.observations.length > 10_000)
      throw new RangeError("Expected at most 10,000 axis observations");
    // A pixel round trip can fall just outside an inclusive brush.
    let closest;
    for (const v of axis.observations) if (scale.position(v) === position &&
        (closest === undefined || Math.abs(v - value) < Math.abs(closest - value))) closest = v;
    return closest ?? value;
  }

  function identity(item, kind) {
    const id = item?.id, label = item?.label === undefined ? id : item.label;
    if (typeof id !== "string" || !id.trim() || typeof label !== "string" || !label.trim())
      throw new TypeError(`${kind} id and label must be nonempty strings`);
    return { id, label };
  }

  function table({ axes: fields, rows: input, order, filters = {} }, view) {
    if (!Array.isArray(fields) || !Array.isArray(input)) throw new TypeError("Expected axes and rows arrays");
    V.integer(fields.length, "axis count", view === "glyphs" ? 3 : 2, 64);
    V.integer(input.length, "row count", 1, 10_000);
    const byId = new Map();
    for (const field of fields) {
      const spec = typeof field === "string" ? { id: field } : field;
      const axis = identity(spec, "Axis");
      if (byId.has(axis.id)) throw new RangeError(`Duplicate axis: ${axis.id}`);
      byId.set(axis.id, { ...axis, domain: spec.domain });
    }
    const ids = order === undefined ? [...byId.keys()] : order;
    if (!Array.isArray(ids) || ids.length !== fields.length || new Set(ids).size !== fields.length)
      throw new RangeError("Axis order must be a permutation of all axis ids");
    const axes = Array.from(ids, id => {
      if (!byId.has(id)) throw new RangeError(`Unknown axis in order: ${id}`);
      return byId.get(id);
    });

    if (!filters || typeof filters !== "object" || Array.isArray(filters))
      throw new TypeError("Expected filters keyed by axis id");
    const brushes = new Map(Object.entries(filters));
    for (const [id, range] of brushes) {
      if (!byId.has(id)) throw new RangeError(`Unknown filter axis: ${id}`);
      if (!Array.isArray(range) || range.length !== 2 || !Number.isFinite(range[0]) ||
          !Number.isFinite(range[1]) || range[0] > range[1])
        throw new RangeError(`Filter ${id} needs finite [low, high] bounds`);
    }

    const rowIds = new Set();
    const records = Array.from(input, row => {
      const record = identity(row, "Row");
      if (rowIds.has(record.id)) throw new RangeError(`Duplicate row: ${record.id}`);
      rowIds.add(record.id);
      if (!row.values || typeof row.values !== "object" || Array.isArray(row.values))
        throw new TypeError(`Row ${record.id} needs values keyed by axis id`);
      const values = axes.map(({ id }) => V.finite(Object.hasOwn(row.values, id) ? row.values[id] : undefined,
        `Row ${record.id}, axis ${id}`));
      return { ...record, values };
    });

    // Infer and validate against the entire table, so brushing cannot move the scales.
    const scales = axes.map((axis, i) => {
      const scale = P.linear(axis.domain === undefined ? P.domain(records.map(row => row.values[i])) : axis.domain);
      axis.domain = scale.domain;
      const [a, b] = axis.domain;
      if (records.some(row => row.values[i] < Math.min(a, b) || row.values[i] > Math.max(a, b)))
        throw new RangeError(`Values outside domain of axis ${axis.id}`);
      return scale;
    });
    const colors = rowIds.size <= 6 ? P.categorical([...rowIds].sort()) : null;
    const rows = records.filter(row => axes.every(({ id }, i) => {
      const bounds = brushes.get(id);
      return !bounds || (row.values[i] >= bounds[0] && row.values[i] <= bounds[1]);
    })).map(row => ({
      ...row, color: colors ? colors.position(row.id) : "#2186b4",
      normalized: row.values.map((value, i) => scales[i].position(value)),
    }));
    const limits = axes.filter(a => brushes.has(a.id)).map(a => `${a.label} ${brushes.get(a.id).join(" to ")}`);
    axes.forEach((axis, i) => { axis.observations = [...new Set(rows.map(row => row.values[i]))]; });
    return { axes, rows, limits };
  }

  function text(id, x, y, content, width, size, label = content) {
    return { kind: "text", id, label, x, y, text: content, anchor: "middle", fill: "currentColor",
      fontSize: Math.min(size, width / (content.length * .7)) };
  }

  function profile(marks, kind, axes, row, points, r) {
    const values = axes.map((axis, i) => `${axis.label} ${row.values[i]}`);
    marks.push({ ...P.line(V.id("profile", row.id), points), kind, group: row.id, pointIds: axes.map(axis => axis.id),
      label: `${row.label}: ${values.join(", ")}`, stroke: row.color, strokeWidth: Math.min(2, r), fill: "none" });
    points.forEach((point, i) => marks.push({
      ...P.dot(V.id("value", row.id, axes[i].id), point, r), group: row.id,
      label: `${row.label}: ${values[i]}`, fill: row.color,
    }));
  }

  function parallel({ width, height }, fields, rows) {
    const d = fields.length, marks = [];
    V.integer(4 * d + rows.length * (d + 1), "parallel mark count", 0, MAX_MARKS);
    const horizontal = P.point(fields.map(axis => axis.id), [width * .1, width * .9]);
    const vertical = P.linear([0, 1], [height * .87, height * .18]), yRange = vertical.range;
    const space = Math.min(width * .18, horizontal.step * .9), size = Math.min(15, height * .05);
    const axes = fields.map(axis => {
      const { id, label, domain } = axis, x = horizontal.position(id);
      marks.push({ ...P.interval(V.id("axis", id), [x, yRange[0]], [x, yRange[1]]),
        label: `${label}: ${domain[0]} to ${domain[1]}`, stroke: "currentColor", opacity: .55 });
      marks.push(text(V.id("name", id), x, height * .07, label, space, size));
      domain.forEach((v, i) => marks.push(text(V.id("end", id, i), x, height * (i ? .14 : .95),
        String(v), space, size * .85, `${label}: ${v}`)));
      return { ...axis, x };
    });
    for (const row of rows) {
      const points = axes.map(({ x }, i) => [x, vertical.position(row.normalized[i])]);
      profile(marks, "polyline", axes, row, points, Math.min(3.5, space * .1, height * .04));
    }
    return { axes, rows, yRange, marks };
  }

  function matrix({ width, height }, fields, rows) {
    const d = fields.length, marks = [], w = width / d, h = height / d;
    V.integer(d * (d - 1) * (rows.length + 1) + 2 * d, "matrix mark count", 0, MAX_MARKS);
    const r = Math.min(3.5, w * .05, h * .05);
    const axes = fields.map((axis, i) => ({
      ...axis, xRange: [(i + .12) * w, (i + .88) * w], yRange: [(i + .88) * h, (i + .12) * h],
    }));
    const xs = axes.map(axis => P.linear(axis.domain, axis.xRange));
    const ys = axes.map(axis => P.linear(axis.domain, axis.yRange));
    axes.forEach((x, i) => axes.forEach((y, j) => {
      if (i === j) {
        marks.push(text(V.id("name", x.id), (i + .5) * w, (i + .46) * h, x.label, w * .9, Math.min(15, h * .17)),
          text(V.id("domain", x.id), (i + .5) * w, (i + .65) * h, x.domain.join(" to "), w * .9,
            Math.min(13, h * .14), `${x.label}: ${x.domain.join(" to ")}`));
        return;
      }
      const panel = P.rectangle(V.id("panel", x.id, y.id), [x.xRange[0] - 2 * r, y.yRange[1] - 2 * r],
        [x.xRange[1] + 2 * r, y.yRange[0] + 2 * r]);
      marks.push({ ...panel, label: `${y.label} versus ${x.label}`, stroke: "currentColor", fill: "none", opacity: .4 });
      const pair = P.cartesian(xs[i], ys[j]);
      for (const row of rows) {
        const point = pair.project([row.values[i], row.values[j]]);
        marks.push({ ...P.dot(V.id("pair", row.id, x.id, y.id), point, r), group: row.id,
          label: `${row.label}: ${x.label} ${row.values[i]}, ${y.label} ${row.values[j]}`, fill: row.color });
      }
    }));
    return { axes, rows, marks };
  }

  function glyphs({ width, height }, fields, rows) {
    const d = fields.length, marks = [];
    V.integer(rows.length * (3 * d + 2), "glyph mark count", 0, MAX_MARKS);
    const axes = fields.map((axis, i) => ({ ...axis, angle: i * 2 * Math.PI / d - Math.PI / 2 }));
    if (!rows.length) {
      marks.push(text(V.id("empty"), width / 2, height / 2, "No matching rows", width, Math.min(15, height * .5)));
      return { axes, rows, radius: 0, marks };
    }
    const bands = Math.max(1, Math.round(Math.sqrt(rows.length * (height / width))));
    const columns = Math.max(1, Math.min(1000, Math.ceil(rows.length / bands)));
    const cells = P.facet(rows, "id", { width, height, columns });
    const { width: w, height: h } = cells[0], radius = Math.min(w, h) * .3;
    const profiles = cells.map(({ x, y, data: [row] }) => {
      /** @type {CracktroViz.Point} */
      const center = [x + w * .5, y + h * .45];
      const polar = P.polar(center);
      const points = axes.map(({ id, label, angle }, i) => {
        const end = polar.project([radius, angle]), [u, v] = polar.project([radius * 1.23, angle]);
        marks.push({ ...P.interval(V.id("spoke", row.id, id), center, end), group: row.id,
          label: `${row.label}: ${label} axis`, stroke: "currentColor", opacity: .4 });
        marks.push({ ...text(V.id("spoke-name", row.id, id), u, v, label, w * .24, Math.min(13, h * .055)),
          group: row.id });
        return polar.project([radius * row.normalized[i], angle]);
      });
      profile(marks, "polygon", axes, row, points, Math.min(3.5, radius * .1));
      marks.push({ ...text(V.id("row", row.id), center[0], y + h * .95, row.label, w * .9, Math.min(15, h * .08)),
        group: row.id });
      return { ...row, center };
    });
    return { axes, rows: profiles, radius, marks };
  }

  function layout(config) {
    const { view = "parallel" } = config;
    if (!["parallel", "matrix", "glyphs"].includes(view)) throw new RangeError("Unknown multivariate view");
    const size = V.size(config), { axes, rows, limits } = table(config, view);
    const draw = view === "parallel" ? parallel : view === "matrix" ? matrix : glyphs;
    const title = view === "parallel" ? "Parallel coordinates" : view === "matrix" ? "Scatterplot matrix" : "Star glyphs";
    const total = config.rows.length;
    const domains = axes.map(a => `${a.label} (${a.domain.join(" to ")})`).join(", ");
    const summary = `${title}: ${rows.length} of ${total} rows. ${domains}.` +
      (limits.length ? ` Filters: ${limits.join(", ")}.` : "");
    return { ...size, view, total, summary, ...draw(size, axes, rows) };
  }

  // ---- Discrete distributions and graphical-model transforms ----
  // Exact tables on one thread. Noise and sampling are seeded teaching simulations, not private releases.

  const MAX_ROWS = 10_000, MAX_ATTRIBUTES = 32, MAX_CELLS = 65_536, MAX_MARGINAL = 12, MAX_COLUMNS = 1_024;
  const MAX_QUERIES = 1_000, MAX_CANDIDATES = 1_000, GUARANTEE = "illustrative-educational-only";
  const PREPARED = new WeakSet();

  const rank = value => typeof value === "number" ? 0 : typeof value === "string" ? 1 : 2;
  const compareValues = (a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
  function scalar(value, where) {
    if ((typeof value === "number" && Number.isFinite(value)) || typeof value === "string" || typeof value === "boolean")
      return value;
    throw new TypeError(`${where} must be a finite number, string or boolean; missing values are rejected`);
  }
  function names(list, what, min, max) {
    if (!Array.isArray(list)) throw new TypeError(`${what} must be an array of attribute names`);
    V.integer(list.length, `${what} count`, min, max);
    if (new Set(list).size !== list.length) throw new RangeError(`${what} must not repeat an attribute`);
    for (const name of list) if (typeof name !== "string" || !name) throw new TypeError(`${what} must be nonempty strings`);
    return list;
  }
  function positive(value, what) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new RangeError(`${what} must be a positive finite number`);
    return value;
  }
  function seeded(seed = 1) {
    if (!Number.isSafeInteger(seed)) throw new RangeError("seed must be a safe integer");
    let a = seed >>> 0;
    // Mulberry32 mapped to the open interval (0, 1).
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) + .5) / 4294967296;
    };
  }
  function laplace(next, scale) {
    const u = next() - .5;
    return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u)) || 0;
  }
  const own = (object, key) => object !== null && typeof object === "object" && Object.hasOwn(object, key);

  /** Validates a row table or Dataset once and returns integer-coded columns. */
  function prepare(data) {
    if (PREPARED.has(data)) return data;
    if (!data || typeof data !== "object") throw new TypeError("Expected a discrete table or dataset");
    let n, source, keys;
    if (Array.isArray(data.columns)) {
      V.integer(data.columns.length, "column count", 1, MAX_COLUMNS);
      const byName = new Map();
      for (const column of data.columns) {
        if (!column || typeof column.name !== "string" || !column.name) throw new TypeError("Dataset columns need nonempty names");
        if (byName.has(column.name)) throw new RangeError(`Duplicate column: ${column.name}`);
        const kinds = ["labels", "values", "booleans"].filter(kind => Array.isArray(column[kind]));
        if (kinds.length !== 1) throw new TypeError(`Column ${column.name} needs exactly one of labels, values or booleans`);
        if (Array.isArray(column.missing) && column.missing.length)
          throw new RangeError(`Column ${column.name} has missing values; impute or drop them first`);
        const list = column[kinds[0]];
        n ??= list.length;
        if (list.length !== n) throw new RangeError("Dataset columns must have equal length");
        V.integer(n, "row count", 1, MAX_ROWS);
        byName.set(column.name, list);
      }
      keys = data.attributes ?? [...byName.keys()].filter(name => name !== data.individual);
      source = name => {
        if (!byName.has(name)) throw new RangeError(`Unknown attribute: ${name}`);
        return byName.get(name);
      };
    } else if (Array.isArray(data.rows)) {
      n = data.rows.length;
      V.integer(n, "row count", 1, MAX_ROWS);
      const ids = new Set();
      for (const row of data.rows) {
        if (!row || typeof row.id !== "string" || !row.id.trim()) throw new TypeError("Row ids must be nonempty strings");
        if (ids.has(row.id)) throw new RangeError(`Duplicate row: ${row.id}`);
        ids.add(row.id);
        if (!row.values || typeof row.values !== "object" || Array.isArray(row.values))
          throw new TypeError(`Row ${row.id} needs values keyed by attribute`);
      }
      keys = data.attributes ?? Object.keys(data.rows[0].values);
      source = name => data.rows.map(row => {
        if (!own(row.values, name)) throw new RangeError(`Row ${row.id} is missing ${name}`);
        return row.values[name];
      });
    } else throw new TypeError("Expected rows or Dataset columns");
    const attributes = names(keys, "attributes", 1, MAX_ATTRIBUTES);
    const domains = [], codes = [], lookups = [];
    for (const name of attributes) {
      const values = Array.from(source(name), (value, r) => scalar(value, `${name}[${r}]`));
      let domain = own(data.domains, name) ? data.domains[name] : undefined;
      if (domain === undefined) domain = [...new Set(values)].sort(compareValues);
      else {
        if (!Array.isArray(domain)) throw new TypeError(`Domain of ${name} must be an array`);
        domain = Array.from(domain, (value, i) => scalar(value, `${name} domain[${i}]`));
      }
      V.integer(domain.length, `${name} domain size`, 1, MAX_CELLS);
      const lookup = new Map(domain.map((value, i) => [value, i]));
      if (lookup.size !== domain.length) throw new RangeError(`Domain of ${name} repeats a value`);
      domains.push(domain);
      lookups.push(lookup);
      codes.push(Int32Array.from(values, value => {
        if (!lookup.has(value)) throw new RangeError(`Value ${JSON.stringify(value)} is outside the domain of ${name}`);
        return lookup.get(value);
      }));
    }
    const prepared = { attributes, domains, lookups, codes, n, index: new Map(attributes.map((name, i) => [name, i])) };
    PREPARED.add(prepared);
    return prepared;
  }
  function resolve(p, list, what, min, max) {
    return names(list, what, min, max).map(name => {
      if (!p.index.has(name)) throw new RangeError(`Unknown attribute: ${name}`);
      return p.index.get(name);
    });
  }
  function product(dims) {
    let size = 1;
    for (const dim of dims) {
      size *= dim;
      if (size > MAX_CELLS) throw new RangeError(`A table would materialize more than ${MAX_CELLS} cells`);
    }
    return size;
  }
  function counts(p, ixs) {
    const dims = ixs.map(i => p.domains[i].length), table = new Float64Array(product(dims));
    for (let r = 0; r < p.n; r++) {
      let cell = 0;
      for (let j = 0; j < ixs.length; j++) cell = cell * dims[j] + p.codes[ixs[j]][r];
      table[cell]++;
    }
    return { dims, table };
  }
  function decode(cell, dims) {
    const out = new Array(dims.length);
    for (let i = dims.length - 1; i >= 0; i--) { out[i] = cell % dims[i]; cell = Math.floor(cell / dims[i]); }
    return out;
  }

  function marginal(data, attributes) {
    const p = prepare(data), ixs = resolve(p, attributes, "attributes", 1, MAX_MARGINAL);
    const { dims, table } = counts(p, ixs);
    const cells = Array.from(table, (count, cell) => {
      const values = decode(cell, dims).map((position, j) => p.domains[ixs[j]][position]);
      return { key: JSON.stringify(values), values, count, probability: count / p.n };
    });
    return { attributes: [...attributes], total: p.n,
      domains: Object.fromEntries(ixs.map(i => [p.attributes[i], [...p.domains[i]]])), cells };
  }

  /** `weights` is a joint over parents then child; `scale` turns weights back into counts. */
  function cpt(p, child, parents, weights, scale) {
    const c = p.index.get(child), ps = parents.map(name => p.index.get(name));
    const childDomain = [...p.domains[c]], width = childDomain.length, parentDims = ps.map(i => p.domains[i].length);
    const parentConfigs = [];
    for (let config = 0; config < weights.length / width; config++) {
      let sum = 0;
      for (let x = 0; x < width; x++) sum += weights[config * width + x];
      const unobserved = !(sum > 0), parentValues = decode(config, parentDims).map((position, j) => p.domains[ps[j]][position]);
      const probabilities = Array.from({ length: width }, (_, x) => unobserved ? 1 / width : weights[config * width + x] / sum);
      parentConfigs.push({ key: JSON.stringify(parentValues), parentValues, parentCount: sum * scale, unobserved, probabilities,
        cells: childDomain.map((value, x) => ({ value, count: unobserved ? 0 : weights[config * width + x] * scale,
          probability: probabilities[x] })) });
    }
    return { child, parents: [...parents], childDomain, parentConfigs, cellCount: weights.length };
  }

  function conditional(data, child, parents = []) {
    const p = prepare(data);
    if (typeof child !== "string" || !p.index.has(child)) throw new RangeError(`Unknown attribute: ${child}`);
    const ps = resolve(p, parents, "parents", 0, MAX_ATTRIBUTES - 1);
    if (parents.includes(child)) throw new RangeError("A child cannot be its own parent");
    return cpt(p, child, parents, counts(p, [...ps, p.index.get(child)]).table, 1);
  }

  // Lemma 1 (S(I)) and Theorem 2 (S(F)) of Zhang et al. (2014), with log base 2.
  function sensitivityI(n, binary) {
    const rest = n === 1 ? 0 : (n - 1) / n * Math.log2(n / (n - 1));
    return binary ? Math.log2(n) / n + rest
      : 2 / n * Math.log2((n + 1) / 2) + (n === 1 ? 0 : (n - 1) / n * Math.log2((n + 1) / (n - 1)));
  }

  /** Exact F for a binary child: assign each parent configuration to a label, maximize the smaller deficit. */
  function surrogateF(pairs, n) {
    let a = Int32Array.of(0), b = Int32Array.of(0);
    for (const [c0, c1] of pairs) {
      if (!c0 && !c1) continue;
      const m = [];
      let i = 0, j = 0;
      while (i < a.length || j < a.length) {
        // Both candidate lists stay sorted by a; at equal a the smaller b comes first.
        const x = i < a.length ? a[i] + c0 : Infinity, y = j < a.length ? a[j] : Infinity;
        if (x < y || (x === y && b[i] <= b[j] + c1)) m.push([x, b[i++]]);
        else m.push([y, b[j++] + c1]);
      }
      const keep = [];
      let top = -1;
      for (let k = m.length - 1; k >= 0; k--) if (m[k][1] > top) { top = m[k][1]; keep.push(m[k]); }
      keep.reverse();
      a = Int32Array.from(keep, point => point[0]);
      b = Int32Array.from(keep, point => point[1]);
    }
    let best = Infinity;
    for (let i = 0; i < a.length; i++) best = Math.min(best, Math.max(0, n - 2 * a[i]) + Math.max(0, n - 2 * b[i]));
    return -best / (2 * n) || 0;
  }

  function softmax(scores, delta) {
    const top = Math.max(...scores), weights = scores.map(score => Math.exp((score - top) / (2 * delta)));
    const sum = weights.reduce((x, y) => x + y, 0);
    return weights.map(w => w / sum);
  }

  function scoreParents(data, child, candidateParentSets, options = {}) {
    const p = prepare(data);
    if (typeof child !== "string" || !p.index.has(child)) throw new RangeError(`Unknown attribute: ${child}`);
    if (!Array.isArray(candidateParentSets)) throw new TypeError("candidateParentSets must be an array of attribute lists");
    V.integer(candidateParentSets.length, "candidate count", 1, MAX_CANDIDATES);
    const { epsilon, sensitivityMode } = options, n = p.n, d = options.d ?? p.attributes.length;
    if (sensitivityMode !== undefined && sensitivityMode !== "binary" && sensitivityMode !== "general")
      throw new RangeError('sensitivityMode must be "binary" or "general"');
    if (epsilon !== undefined) { positive(epsilon, "epsilon"); V.integer(d, "d", 2, Infinity); }
    const c = p.index.get(child), width = p.domains[c].length;
    const candidates = candidateParentSets.map(parents => {
      const ps = resolve(p, parents, "parent set", 0, MAX_ATTRIBUTES - 1);
      if (parents.includes(child)) throw new RangeError("A child cannot be its own parent");
      const { table } = counts(p, [...ps, c]), configs = table.length / width, pairs = [];
      const px = new Float64Array(width), ppi = new Float64Array(configs);
      table.forEach((count, cell) => { px[cell % width] += count / n; ppi[Math.floor(cell / width)] += count / n; });
      let mutualInformation = 0, l1 = 0;
      table.forEach((count, cell) => {
        const x = cell % width, pi = Math.floor(cell / width), joint = count / n, indep = px[x] * ppi[pi];
        if (joint > 0) mutualInformation += joint * Math.log2(joint / indep);
        l1 += Math.abs(joint - indep);
      });
      for (let pi = 0; pi < configs && width === 2; pi++) pairs.push([table[pi * 2], table[pi * 2 + 1]]);
      const parentCells = configs, binary = width === 2 || parentCells === 2;
      if (sensitivityMode === "binary" && !binary)
        throw new RangeError("Binary sensitivity needs a binary child or a binary parent domain");
      const mode = sensitivityMode ?? (binary ? "binary" : "general");
      return { parents: [...parents], parentCells, mutualInformation: Math.max(0, mutualInformation),
        F: width === 2 ? surrogateF(pairs, n) : null, rScore: l1 / 2, sensitivityMode: mode,
        sensitivityI: sensitivityI(n, mode === "binary"), sensitivityF: 1 / n,
        relationship: "statistical-dependency", causal: false, guarantee: GUARANTEE };
    });
    const out = { child, n, d, relationship: "statistical-dependency", causal: false, guarantee: GUARANTEE, candidates,
      best: { mutualInformation: candidates.reduce((a, x) => x.mutualInformation > a.mutualInformation ? x : a).parents,
        F: width === 2 ? candidates.reduce((a, x) => x.F > a.F ? x : a).parents : null } };
    if (epsilon !== undefined) {
      out.epsilon = epsilon;
      // One mechanism needs one Delta, so use the largest I sensitivity among the candidates.
      out.deltaI = 2 * (d - 1) * Math.max(...candidates.map(x => x.sensitivityI)) / epsilon;
      out.deltaF = 2 * (d - 1) / n / epsilon;
      const pi = softmax(candidates.map(x => x.mutualInformation), out.deltaI);
      const pf = width === 2 ? softmax(candidates.map(x => x.F), out.deltaF) : null;
      candidates.forEach((x, i) => { x.expMechanismI = pi[i]; x.expMechanismF = pf ? pf[i] : null; });
    }
    return out;
  }

  /** Validates the DAG and returns a stable topological order; the listed order breaks ties. */
  function arrange(attributes, dag) {
    const parentsOf = new Map(attributes.map(name => [name, []]));
    if (dag !== undefined) {
      if (!Array.isArray(dag)) throw new TypeError("dag must be an array of { attribute, parents }");
      const seen = new Set();
      for (const node of dag) {
        if (!node || typeof node.attribute !== "string" || !parentsOf.has(node.attribute))
          throw new RangeError(`Unknown attribute in dag: ${node?.attribute}`);
        if (seen.has(node.attribute)) throw new RangeError(`dag repeats ${node.attribute}`);
        seen.add(node.attribute);
        const parents = names(node.parents ?? [], `${node.attribute} parents`, 0, MAX_ATTRIBUTES - 1);
        for (const parent of parents) if (!parentsOf.has(parent)) throw new RangeError(`Unknown parent: ${parent}`);
        parentsOf.set(node.attribute, [...parents]);
      }
      if (seen.size !== attributes.length) throw new RangeError("dag must declare every attribute exactly once");
    }
    const listed = dag === undefined ? attributes : dag.map(node => node.attribute), order = [], placed = new Set();
    while (order.length < listed.length) {
      const next = listed.find(name => !placed.has(name) && parentsOf.get(name).every(parent => placed.has(parent)));
      if (next === undefined) throw new RangeError("Dependency graph contains a cycle");
      order.push(next);
      placed.add(next);
    }
    return { order, parentsOf, degree: Math.max(...order.map(name => parentsOf.get(name).length)) };
  }
  function schema(input) {
    if (input && typeof input === "object" && (Array.isArray(input.columns) || (Array.isArray(input.rows) &&
        input.rows.length > 0 && input.rows[0] && typeof input.rows[0] === "object" && !Array.isArray(input.rows[0])))) {
      const p = prepare(input);
      return { attributes: p.attributes, sizes: p.domains.map(domain => domain.length), n: p.n };
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Expected domains keyed by attribute or a table");
    const attributes = names(Object.keys(input), "attributes", 1, MAX_ATTRIBUTES);
    const sizes = attributes.map(name => {
      if (!Array.isArray(input[name])) throw new TypeError(`Domain of ${name} must be an array`);
      return V.integer(input[name].length, `${name} domain size`, 1, MAX_CELLS);
    });
    return { attributes, sizes };
  }

  function factorize(domainsOrData, options = {}) {
    const { attributes, sizes, n: rows } = schema(domainsOrData), d = attributes.length;
    const { order, parentsOf, degree } = arrange(attributes, options.dag);
    const size = new Map(attributes.map((name, i) => [name, sizes[i]]));
    const jointCells = sizes.reduce((a, b) => a * b, 1);
    const tables = order.map(attribute => {
      const parents = parentsOf.get(attribute);
      return { attribute, parents: [...parents], cells: parents.reduce((a, name) => a * size.get(name), size.get(attribute)) };
    });
    const networkCells = tables.reduce((a, table) => a + table.cells, 0);
    const result = { order, degree, jointCells, networkCells, compressionRatio: jointCells / networkCells,
      fractionOfJoint: networkCells / jointCells,
      // The sparsest factor has the most cells, so this is how much its expected rows per cell improve on the joint's.
      minRowsPerCellGain: jointCells / Math.max(...tables.map(table => table.cells)),
      tables: tables.map(table => ({ ...table, shareOfNetwork: table.cells / networkCells })) };
    const n = options.n ?? rows;
    if (n !== undefined && options.epsilon !== undefined) {
      V.integer(n, "n", 1, Infinity);
      const { epsilon, theta = 4 } = options;
      positive(epsilon, "epsilon"); positive(theta, "theta");
      let chosen = 0;
      for (let k = 1; k <= d - 1; k++) if (n * epsilon / ((d - k) * 2 ** (k + 3)) >= theta) chosen = k;
      result.chosenK = chosen;
    }
    return result;
  }

  /** Normalized joint from counts or noisy probabilities, then the child|parents table it implies. */
  function sumOver(weights, dims, keep, targetDims) {
    const out = new Float64Array(targetDims.reduce((a, b) => a * b, 1));
    weights.forEach((weight, cell) => {
      const at = decode(cell, dims);
      let target = 0;
      keep.forEach((j, t) => { target = target * targetDims[t] + at[j]; });
      out[target] += weight;
    });
    return out;
  }
  function noisyModel(p, dag, options) {
    const { epsilon } = options;
    positive(epsilon, "epsilon");
    const d = p.attributes.length, n = p.n, { order, parentsOf, degree } = arrange(p.attributes, dag);
    const k = options.k ?? degree;
    V.integer(k, "k", 0, d - 1);
    const scale = 4 * (d - k) / (n * epsilon), next = seeded(options.seed);
    const tables = order.map(attribute => {
      const parents = parentsOf.get(attribute), attrs = [...parents, attribute], ixs = attrs.map(name => p.index.get(name));
      return { attribute, parents: [...parents], attrs, ixs, dims: ixs.map(i => p.domains[i].length), weights: null, source: "laplace" };
    });
    const noisy = table => {
      const { table: exact } = counts(p, table.ixs);
      const values = Float64Array.from(exact, count => Math.max(0, count / n + laplace(next, scale)));
      const sum = values.reduce((a, b) => a + b, 0);
      return sum > 0 ? values.map(v => v / sum) : values.fill(1 / values.length);
    };
    // Algorithm 1: noise the d - k joints Pr[X_i, Pi_i] for i > k, then derive the first k conditionals from Pr*[X_{k+1}, Pi_{k+1}].
    for (let i = k; i < d; i++) tables[i].weights = noisy(tables[i]);
    for (let i = 0; i < k; i++) {
      const table = tables[i], base = tables[k];
      if (table.attrs.every(name => base.attrs.includes(name))) {
        const keep = table.attrs.map(name => base.attrs.indexOf(name));
        table.weights = sumOver(base.weights, base.dims, keep, table.dims);
        table.source = `derived:${base.attribute}`;
      } else table.weights = noisy(table);
    }
    const cpts = tables.map(table => cpt(p, table.attribute, table.parents, table.weights, n));
    return { illustrative: true, guarantee: GUARANTEE, epsilon, seed: options.seed ?? 1, k, d, n, scale, order,
      dag: order.map(attribute => ({ attribute, parents: [...parentsOf.get(attribute)] })), cpts,
      tables: tables.map(({ attribute, parents, source }, i) => ({ attribute, parents, source, cells: tables[i].weights.length })) };
  }
  function perturbMarginals(data, dag, options) {
    if (!options || typeof options !== "object") throw new TypeError("perturbMarginals needs { epsilon }");
    return noisyModel(prepare(data), dag, options);
  }

  function checkModel(model) {
    const cpts = Array.isArray(model) ? model : model?.cpts;
    if (!Array.isArray(cpts)) throw new TypeError("Expected a model with cpts or an array of conditional tables");
    V.integer(cpts.length, "cpt count", 1, MAX_ATTRIBUTES);
    const domains = new Map();
    return cpts.map(table => {
      if (!table || typeof table.child !== "string" || !Array.isArray(table.parents) || !Array.isArray(table.childDomain) ||
          !Array.isArray(table.parentConfigs) || !table.childDomain.length)
        throw new TypeError("Each conditional table needs child, parents, childDomain and parentConfigs");
      if (domains.has(table.child)) throw new RangeError(`Duplicate conditional table: ${table.child}`);
      const dims = table.parents.map(parent => {
        if (!domains.has(parent)) throw new RangeError(`Parent ${parent} must be sampled before ${table.child}`);
        return domains.get(parent).length;
      });
      const width = table.childDomain.length;
      if (table.parentConfigs.length !== dims.reduce((a, b) => a * b, 1)) throw new RangeError(`${table.child} has the wrong number of parent configurations`);
      for (const config of table.parentConfigs) {
        const q = config?.probabilities;
        if (!Array.isArray(q) || q.length !== width || q.some(v => !(v >= 0)) || Math.abs(q.reduce((a, b) => a + b, 0) - 1) > 1e-9)
          throw new RangeError(`${table.child} needs nonnegative probabilities that sum to 1`);
      }
      domains.set(table.child, table.childDomain);
      return { table, dims, width, parentIx: table.parents.map(parent => [...domains.keys()].indexOf(parent)) };
    });
  }
  function draw(infos, count, seed) {
    const next = seeded(seed), codes = infos.map(() => new Int32Array(count));
    for (let r = 0; r < count; r++) infos.forEach(({ table, dims, width, parentIx }, i) => {
      let config = 0;
      parentIx.forEach((j, t) => { config = config * dims[t] + codes[j][r]; });
      const q = table.parentConfigs[config].probabilities, u = next();
      let x = 0, acc = q[0];
      while (u > acc && x < width - 1) acc += q[++x];
      codes[i][r] = x;
    });
    return codes;
  }

  function sampleNetwork(modelOrCpts, options) {
    if (!options || typeof options !== "object") throw new TypeError("sampleNetwork needs { count }");
    const count = V.integer(options.count, "count", 1, MAX_ROWS), infos = checkModel(modelOrCpts);
    const codes = draw(infos, count, options.seed);
    const rows = Array.from({ length: count }, (_, r) => ({ id: `syn-${r + 1}`,
      values: Object.fromEntries(infos.map(({ table }, i) => [table.child, table.childDomain[codes[i][r]]])) }));
    const columns = infos.map(({ table }, i) => {
      const domain = table.childDomain, list = Array.from(codes[i], x => domain[x]);
      if (domain.every(v => typeof v === "number")) return { name: table.child, values: list };
      if (domain.every(v => typeof v === "boolean")) return { name: table.child, booleans: list };
      return { name: table.child, labels: list.map(String) };
    });
    return { rows, dataset: { columns } };
  }

  function aligned(x, what) {
    const list = Array.isArray(x) ? x : x?.cells?.map(cell => cell.probability);
    if (!Array.isArray(list) || !list.length) throw new TypeError(`${what} must be a probability array or marginal`);
    let sum = 0;
    for (const v of list) {
      if (typeof v !== "number" || !(v >= 0) || !Number.isFinite(v)) throw new RangeError(`${what} needs finite nonnegative probabilities`);
      sum += v;
    }
    if (Math.abs(sum - 1) > 1e-9) throw new RangeError(`${what} must sum to 1`);
    return list;
  }
  function variationDistance(a, b) {
    const x = aligned(a, "a"), y = aligned(b, "b");
    if (x.length !== y.length) throw new RangeError("Distributions must be aligned on the same cells");
    if (a?.cells && b?.cells && (a.attributes.join("\0") !== b.attributes.join("\0") ||
        a.cells.some((cell, i) => cell.key !== b.cells[i].key)))
      throw new RangeError("Marginals must use the same attributes, domains and order");
    let l1 = 0;
    x.forEach((v, i) => { l1 += Math.abs(v - y[i]); });
    return { tvd: l1 / 2, l1 };
  }

  function compareStages(data, dag, options) {
    if (!options || typeof options !== "object") throw new TypeError("compareStages needs { epsilon }");
    const p = prepare(data), d = p.attributes.length, dims = p.domains.map(domain => domain.length);
    const jointCells = product(dims), count = options.count === undefined ? p.n : V.integer(options.count, "count", 1, MAX_ROWS);
    const seed = options.seed ?? 1, model = noisyModel(p, dag, options);
    const queries = options.queryAttributes === undefined
      ? [...p.attributes.map(name => [name]), ...p.attributes.flatMap((a, i) => p.attributes.slice(i + 1).map(b => [a, b]))]
      : options.queryAttributes;
    if (!Array.isArray(queries)) throw new TypeError("queryAttributes must be an array of attribute lists");
    V.integer(queries.length, "query count", 1, MAX_QUERIES);
    const keeps = queries.map(query => resolve(p, query, "query", 1, MAX_MARGINAL));
    const { parentsOf } = arrange(p.attributes, dag);
    const exact = p.attributes.map(name => cpt(p, name, parentsOf.get(name),
      counts(p, [...parentsOf.get(name), name].map(a => p.index.get(a))).table, 1));
    const joint = tables => {
      const flats = p.attributes.map((name, i) => {
        const table = tables.find(t => t.child === name);
        return { parentIx: table.parents.map(a => p.index.get(a)), width: dims[i], flat: table.parentConfigs.flatMap(c => c.probabilities) };
      });
      return Float64Array.from({ length: jointCells }, (_, cell) => {
        const at = decode(cell, dims);
        let probability = 1;
        flats.forEach(({ parentIx, width, flat }, i) => {
          let config = 0;
          for (const j of parentIx) config = config * dims[j] + at[j];
          probability *= flat[config * width + at[i]];
        });
        return probability;
      });
    };
    const sampled = draw(checkModel(model), count, seed + 1), samples = new Float64Array(jointCells);
    for (let r = 0; r < count; r++) {
      let cell = 0;
      for (let i = 0; i < d; i++) cell = cell * dims[i] + sampled[model.order.indexOf(p.attributes[i])][r];
      samples[cell] += 1 / count;
    }
    const stages = {
      original: Float64Array.from(counts(p, p.attributes.map((_, i) => i)).table, c => c / p.n),
      network: joint(exact), perturbed: joint(model.cpts), sampled: samples,
    };
    const results = keeps.map((keep, q) => {
      const targetDims = keep.map(i => dims[i]);
      const distributions = Object.fromEntries(Object.entries(stages).map(([stage, weights]) =>
        [stage, Array.from(sumOver(weights, dims, keep, targetDims))]));
      const tvd = (x, y) => variationDistance(distributions[x], distributions[y]).tvd;
      return { attributes: [...queries[q]], approximationError: tvd("original", "network"),
        perturbationError: tvd("network", "perturbed"), samplingError: tvd("perturbed", "sampled"),
        totalError: tvd("original", "sampled"), distributions };
    });
    const mean = key => results.reduce((sum, result) => sum + result[key], 0) / results.length;
    return { illustrative: true, guarantee: GUARANTEE, epsilon: options.epsilon, seed, k: model.k, n: p.n, count, d, jointCells,
      queries: results, approximationError: mean("approximationError"), perturbationError: mean("perturbationError"),
      samplingError: mean("samplingError"), totalError: mean("totalError"),
      network: { order: model.order, cpts: model.order.map(name => exact[p.index.get(name)]) }, model };
  }

  const api = { layout, project, invert, marginal, conditional, scoreParents, factorize, perturbMarginals,
    sampleNetwork, variationDistance, compareStages };
  return api;
})();

export default engine;
