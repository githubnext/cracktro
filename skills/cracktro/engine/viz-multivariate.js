// Portable profiles, scatterplot matrices and star glyphs. See visualizations/multivariate.md.
(() => {
  "use strict";

  const V = typeof module === "object" && module.exports ? require("./viz.js") : globalThis.CracktroViz;
  const P = typeof module === "object" && module.exports ? require("./viz-plot.js") : vizModules.plot;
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

  const api = { layout, project, invert };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.multivariate = api;
})();
