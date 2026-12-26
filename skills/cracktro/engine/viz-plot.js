// Numeric scales and portable geometry. See visualizations/plot.md.
/** @import * as Plot from "./viz-plot.js" */
(() => {
  "use strict";

  function finite(value) {
    if (!Number.isFinite(value)) throw new TypeError("CracktroPlot: expected a finite value");
    return value;
  }
  function positive(value) {
    if (finite(value) <= 0) throw new RangeError("CracktroPlot: expected a positive value");
    return value;
  }
  function count(n, name, max = 1000) {
    if (!Number.isInteger(n) || n < 1 || n > max) throw new RangeError(`CracktroPlot: expected 1-${max} ${name}`);
    return n;
  }
  /** @returns {[number, number]} */
  function pair(values, name) {
    if (!Array.isArray(values) || values.length !== 2 || !Number.isFinite(values[0]) ||
        !Number.isFinite(values[1]) || !Number.isFinite(values[1] - values[0])) {
      throw new RangeError(`CracktroPlot: expected two finite ${name} endpoints with a finite span`);
    }
    return [values[0], values[1]];
  }

  function domain(values, { zero = false, nice = false } = {}) {
    if (!values.length) throw new RangeError("CracktroPlot: empty domain");
    let lo = zero ? 0 : Infinity, hi = zero ? 0 : -Infinity;
    for (const v of values) {
      lo = Math.min(lo, finite(v));
      hi = Math.max(hi, v);
    }
    if (lo === hi) {
      const pad = Math.abs(lo) * .05 || 1;
      if (!zero) lo -= pad;
      hi += pad;
    }
    if (nice) {
      const step = tickStep(hi - lo);
      lo = Math.floor(lo / step) * step;
      hi = Math.ceil(hi / step) * step;
    }
    return pair([lo, hi], "domain");
  }
  function tickStep(span) {
    const unit = Math.max(Number.MIN_VALUE, 10 ** Math.floor(Math.log10(positive(span) / 5)));
    const target = span / 5 / unit;
    return positive(unit * (target <= 1 ? 1 : target <= 2 ? 2 : target <= 5 ? 5 : 10));
  }
  function multiples(a, b, step) {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    // Include bounds like 0.3 / 0.1 without stepping outside the domain.
    const index = x => Math.abs(x - Math.round(x)) <= Math.abs(x) * Number.EPSILON ? Math.round(x) : x;
    const first = Math.ceil(index(lo / step)), last = Math.floor(index(hi / step));
    if (first >= last || !Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return [a, b];
    const values = Array.from({ length: count(last - first + 1, "ticks") }, (_, i) =>
      Math.max(lo, Math.min(hi, (first + i) * step)));
    return a < b ? values : values.reverse();
  }
  /** @param {(a: number, b: number) => number[]} [auto]
   * @param {(value: number) => string} [format] @returns {Plot.Continuous} */
  function continuous(input, range = [0, 1], transform = finite, inverse = finite, auto, format = String) {
    const [a, b] = pair(input, "domain");
    const [start, end] = pair([transform(a), transform(b)], "transformed domain");
    const [from, to] = pair(range, "range");
    if (start === end) throw new RangeError("CracktroPlot: domain endpoints must differ");

    function position(value) {
      const scaled = transform(finite(value));
      if (scaled === end) return to;
      const result = from + ((scaled - start) / (end - start)) * (to - from);
      if (!Number.isFinite(result)) throw new RangeError("CracktroPlot: position overflow");
      return result;
    }
    function invert(p) {
      if (from === to) throw new RangeError("CracktroPlot: cannot invert a zero range");
      if (p === from || p === to) return p === from ? a : b;
      return finite(inverse(start + (finite(p) - from) / (to - from) * (end - start)));
    }
    const reference = value => ({ value, position: position(value) });
    function ticks(intervals) {
      if (intervals === undefined) {
        const values = auto ? auto(a, b) : multiples(start, end, tickStep(Math.abs(end - start))).map(inverse);
        const unique = [...new Set(values)].filter(v => v >= Math.min(a, b) && v <= Math.max(a, b));
        return (unique.length < 2 ? [a, b] : unique).map(reference);
      }
      count(intervals, "tick intervals");
      return Array.from({ length: intervals + 1 }, (_, i) =>
        reference(i === intervals ? b : !i ? a : finite(inverse(start + (end - start) * (i / intervals)))));
    }
    return { position, invert, reference, ticks, domain: [a, b], range: [from, to], format };
  }
  const linear = (d, r) => continuous(d, r);
  function log(d, r, base = 10) {
    if (finite(base) <= 1) throw new RangeError("CracktroPlot: log base must exceed one");
    const f = x => {
      const p = Math.log(positive(x)) / Math.log(base);
      return base ** Math.round(p) === x ? Math.round(p) : p;
    };
    return continuous(d, r, f, x => base ** x, (a, b) => {
      const lo = f(Math.min(a, b)), hi = f(Math.max(a, b));
      const step = hi - lo < 2 ? tickStep(hi - lo) : Math.ceil((hi - lo) / 10);
      return multiples(f(a), f(b), step).map(x => base ** x);
    });
  }
  function symlog(d, r, constant = 1) {
    positive(constant);
    return continuous(d, r, x => Math.sign(x) * Math.log1p(Math.abs(x) / constant),
      x => Math.sign(x) * Math.expm1(Math.abs(x)) * constant);
  }
  function power(d, r, exponent = 2) {
    positive(exponent);
    const signed = p => x => Math.sign(x) * Math.abs(x) ** p;
    return continuous(d, r, signed(exponent), signed(1 / exponent));
  }
  function temporal(d, r) {
    const time = x => {
      const t = x instanceof Date ? x.valueOf() : x;
      if (Math.abs(finite(t)) > 8.64e15) throw new RangeError("CracktroPlot: invalid UTC time");
      return t;
    };
    const scale = continuous(d.map(time), r, time, time, (a, b) => {
      const span = Math.abs(b - a);
      const step = [1, 5, 10, 50, 100, 500, 1000, 5000, 15000, 30000, 60000, 300000, 900000,
        3600000, 10800000, 21600000, 43200000, 86400000, 604800000].find(n => n >= span / 7);
      return multiples(a, b, step ?? tickStep(span / 86400000) * 86400000);
    }, n => Number.isInteger(n) ? new Date(n).toISOString() : `${n} ms from epoch`);
    return { ...scale, position: t => scale.position(time(t)), reference: t => scale.reference(time(t)) };
  }

  function ordinal(keys, values) {
    if (!keys.length || !values.length) throw new RangeError("CracktroPlot: empty ordinal domain or range");
    const map = new Map();
    keys.forEach((key, i) => {
      if ((typeof key !== "string" && !Number.isFinite(key)) || map.has(key))
        throw new TypeError("CracktroPlot: expected unique ordinal keys");
      map.set(key, values[i % values.length]);
    });
    return { domain: [...keys], range: [...values], position(key) {
      if (!map.has(key)) throw new RangeError("CracktroPlot: unknown ordinal key");
      return map.get(key);
    } };
  }
  const palette = ["#2186b4", "#e18b28", "#249575", "#bb6a9b", "#6856ad", "#c45132"];
  /** @param {readonly string[]} [colors] */
  function categorical(keys, colors = palette) {
    if (keys.length > colors.length || new Set(colors.slice(0, keys.length)).size < keys.length)
      throw new RangeError("CracktroPlot: supply a distinct color per category");
    return ordinal(keys, colors);
  }
  /** @template {Plot.Key} T @param {readonly T[]} keys
   * @param {Plot.Pair} [range] @returns {Plot.Bands<T>} */
  function band(keys, range = [0, 1], padding = 0) {
    const [a, b] = pair(range, "range");
    if (!keys.length || finite(padding) < 0 || padding > 1) throw new RangeError("CracktroPlot: expected keys and padding in [0,1]");
    const step = Math.abs(b - a) / Math.max(1, keys.length - padding);
    const bandwidth = step * (1 - padding);
    const origin = Math.min(a, b) + (keys.length === 1 ? (Math.abs(b - a) - bandwidth) / 2 : 0);
    const scale = ordinal(keys, keys.map((_, i) => origin + (a <= b ? i : keys.length - i - 1) * step));
    return { ...scale, range: [a, b], step, bandwidth, format: String,
      ticks: () => scale.domain.map(value => ({ value, position: scale.position(value) + bandwidth / 2 })) };
  }
  /** @type {typeof Plot.point} */
  const point = (keys, range) => band(keys, range, 1);

  /** @param {readonly string[]} [colors] */
  function sequential(d, colors = ["#e0f3f8", "#134b7e"]) {
    const scale = linear(d);
    if (colors.length < 2) throw new RangeError("CracktroPlot: expected at least two colors");
    const stops = colors.map(c => {
      if (!/^#[a-f0-9]{6}$/i.test(c)) throw new TypeError("CracktroPlot: expected #rrggbb colors");
      return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    });
    return { position(value) {
      const t = Math.min(1, Math.max(0, scale.position(value))) * (stops.length - 1);
      const i = Math.min(Math.floor(t), stops.length - 2);
      return "#" + stops[i].map((v, k) => Math.round(v + (stops[i+1][k] - v) * (t - i)).toString(16).padStart(2, "0")).join("");
    } };
  }
  /** @param {readonly string[]} [colors] */
  function diverging(d, colors = ["#2166ac", "#f7f7f7", "#b35806"]) {
    const [a, mid, b] = d;
    if (d.length !== 3 || !(a < mid && mid < b) || colors.length !== 3)
      throw new RangeError("CracktroPlot: expected increasing low, center, high and three colors");
    const left = sequential([a, mid], colors.slice(0, 2)), right = sequential([mid, b], colors.slice(1));
    return { position: value => (value <= mid ? left : right).position(value) };
  }

  /** @returns {Plot.Coordinates} */
  function cartesian(x, y) {
    return { project: ([a, b]) => [x.position(a), y.position(b)], invert: ([u, v]) => [x.invert(u), y.invert(v)] };
  }
  /** @param {Plot.Pair} [origin] @returns {Plot.Coordinates} */
  function polar(origin = [0, 0]) {
    const [x, y] = pair(origin, "origin");
    return {
      project([r, angle]) {
        if (finite(r) < 0) throw new RangeError("CracktroPlot: negative radius");
        return [finite(x + r * Math.cos(finite(angle))), finite(y + r * Math.sin(angle))];
      },
      invert([u, v]) {
        const dx = finite(u) - x, dy = finite(v) - y;
        return [finite(Math.hypot(dx, dy)), Math.atan2(dy, dx)];
      },
    };
  }
  /** @param {Plot.AxisOptions} [options] */
  function axis(scale, options = {}) {
    const { orientation = "bottom", at = 0, intervals, id = orientation } = options;
    if (!["bottom", "left", "top", "right"].includes(orientation)) throw new RangeError("CracktroPlot: unknown axis orientation");
    const horizontal = orientation === "bottom" || orientation === "top";
    const sign = orientation === "bottom" || orientation === "right" ? 1 : -1;
    /** @returns {CracktroViz.Point} */
    const xy = (p, off = 0) => horizontal ? [p, finite(at) + sign * off] : [finite(at) + sign * off, p];
    /** @type {CracktroViz.Mark[]} */
    const marks = [interval(id, xy(scale.range[0]), xy(scale.range[1]))];
    const ticks = [...new Map(scale.ticks(intervals).map(tick => [tick.value, tick])).values()];
    const labels = ticks.map(({ value }) => typeof value === "number" && scale.format === String ?
      String(+value.toPrecision(12)) : scale.format(value));
    const distinct = new Set(labels).size === ticks.length;
    for (const [i, { value, position }] of ticks.entries()) {
      const key = JSON.stringify([id, value]);
      const [x, y] = xy(position, horizontal ? 16 : 10);
      const text = distinct ? labels[i] : scale.format(value);
      marks.push(interval(key, xy(position), xy(position, 5)), { kind: "text", id: `label:${key}`, x, y,
        text, anchor: horizontal ? "middle" : sign < 0 ? "end" : "start", fontSize: 12 });
    }
    return marks;
  }

  /** @param {Plot.ContinuousSpec} spec */
  function projection(spec) {
    const { domain, range } = spec;
    switch (spec.kind) {
      case "linear": return linear(domain, range);
      case "log": return log(domain, range, spec.base);
      case "symlog": return symlog(domain, range, spec.constant);
      case "power": return power(domain, range, spec.exponent);
      case "temporal": return temporal(domain, range);
      default: throw new TypeError("CracktroPlot: expected a continuous scale");
    }
  }

  // Send evaluated values and axis geometry across the worker boundary, never closures.
  /** @param {Plot.ScaleSpec} spec @returns {Plot.ScaleResult} */
  function scale(spec) {
    const build = () => {
      switch (spec.kind) {
        case "band": return band(spec.domain, spec.range, spec.padding);
        case "point": return point(spec.domain, spec.range);
        case "ordinal": return ordinal(spec.domain, spec.range);
        case "categorical": return categorical(spec.domain, spec.colors);
        case "sequential": return sequential(spec.domain, spec.colors);
        case "diverging": return diverging(spec.domain, spec.colors);
        default: return projection(spec);
      }
    };
    const s = build();
    /** @type {Plot.ScaleResult} */
    const result = { positions: (spec.values ?? []).map(value => {
      if (typeof value === "number") return s.position(value);
      if ("domain" in s && !("invert" in s)) return s.position(value);
      throw new TypeError("CracktroPlot: expected numeric scale input");
    }) };
    if (spec.invert !== undefined) {
      if (!("invert" in s)) throw new TypeError("CracktroPlot: only continuous scales can be inverted");
      result.inverted = spec.invert.map(s.invert);
    }
    if ("ticks" in s) {
      result.ticks = s.ticks(spec.axis?.intervals);
      if (spec.axis) result.marks = axis(s, spec.axis);
    } else if (spec.axis) throw new TypeError("CracktroPlot: this scale has no positional axis");
    if ("bandwidth" in s) {
      result.bandwidth = s.bandwidth;
      result.step = s.step;
    }
    return result;
  }

  /** @type {typeof Plot.coordinates} */
  function coordinates(spec, points, inverse = false) {
    if (spec.kind !== "polar" && spec.kind !== "cartesian") throw new TypeError("CracktroPlot: expected polar or cartesian");
    const frame = spec.kind === "polar" ? polar(spec.origin) : cartesian(projection(spec.x), projection(spec.y));
    return points.map(inverse ? frame.invert : frame.project);
  }

  /** @param {Plot.Pair} [bounds] */
  function bin(values, n, bounds = domain(values)) {
    count(n, "bins");
    const [a, b] = pair(bounds, "domain");
    if (!(a < b)) throw new RangeError("CracktroPlot: expected increasing bin bounds");
    const edge = i => i === n ? b : a + (b - a) * (i / n);
    const bins = Array.from({ length: n }, (_, i) => ({ x0: edge(i), x1: edge(i + 1), count: 0 }));
    if (bins.some(b => b.x0 === b.x1)) throw new RangeError("CracktroPlot: bins below numerical resolution");
    for (const v of values) {
      if (finite(v) < a || v > b) throw new RangeError("CracktroPlot: sample outside bin bounds");
      let i = Math.min(n - 1, Math.floor((v - a) / (b - a) * n));
      if (i && v < bins[i].x0) i--;
      else if (i < n - 1 && v >= bins[i].x1) i++;
      bins[i].count++;
    }
    return bins;
  }
  function group(rows, key) {
    const groups = new Map();
    for (const row of rows) {
      const value = row[key];
      if (typeof value !== "string" && !Number.isFinite(value)) throw new TypeError(`CracktroPlot: missing or invalid ${key}`);
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(row);
    }
    return Array.from(groups, ([key, data]) => ({ key, data }));
  }
  function facet(rows, key, { width, height, columns, gap = 0 }) {
    const groups = group(rows, key);
    if (!groups.length) return [];
    const cols = count(columns ?? Math.ceil(Math.sqrt(groups.length)), "columns");
    const bands = Math.ceil(groups.length / cols);
    if (finite(gap) < 0) throw new RangeError("CracktroPlot: negative gap");
    const w = positive((width - (cols - 1) * gap) / cols), h = positive((height - (bands - 1) * gap) / bands);
    return groups.map((g, i) => ({ ...g, x: i % cols * (w + gap), y: Math.floor(i / cols) * (h + gap), width: w, height: h }));
  }
  function stack(rows, keys) {
    if (new Set(keys).size !== keys.length) throw new RangeError("CracktroPlot: duplicate stack keys");
    return rows.map(row => {
      let pos = 0, neg = 0;
      return keys.map(key => {
        const value = finite(row[key]), start = value < 0 ? neg : pos, end = finite(start + value);
        if (value < 0) neg = end;
        else pos = end;
        return { key, value, start, end };
      });
    });
  }
  function sorted(values) {
    if (!values.length) throw new RangeError("CracktroPlot: empty sample");
    return Array.from(values, finite).sort((a, b) => a - b);
  }
  function quantile(values, p, method = "nearest") {
    if (finite(p) < 0 || p > 1) throw new RangeError("CracktroPlot: probability must be in [0,1]");
    const xs = sorted(values);
    if (method === "nearest") return xs[Math.max(0, Math.ceil(p * xs.length) - 1)];
    if (method !== "linear") throw new RangeError("CracktroPlot: unknown quantile method");
    const i = (xs.length - 1) * p, k = Math.floor(i), f = i - k;
    return xs[k] * (1 - f) + xs[Math.ceil(i)] * f;
  }
  function ecdf(values) {
    const xs = sorted(values), cdf = [];
    xs.forEach((value, i) => {
      if (value !== xs[i + 1]) cdf.push({ value, probability: (i + 1) / xs.length });
    });
    return cdf;
  }
  function kde(values, samples, bandwidth) {
    positive(bandwidth);
    if (!values.length || !samples.length || values.length * samples.length > 10_000_000)
      throw new RangeError("CracktroPlot: expected 1 to 10,000,000 sample pairs");
    for (const v of values) finite(v);
    return Array.from(samples, value => {
      finite(value);
      let sum = 0;
      for (const v of values) sum += Math.exp(-.5 * ((value - v) / bandwidth) ** 2);
      return { value, density: finite(sum / values.length / bandwidth / Math.sqrt(2 * Math.PI)) };
    });
  }

  /** @returns {CracktroViz.Mark} */
  function dot(id, [x, y], r = 3) {
    return { id, kind: "circle", x: finite(x), y: finite(y), r: positive(r) };
  }
  /** @returns {CracktroViz.Style & {kind: "polyline"; points: CracktroViz.Point[]}} */
  function line(id, points) {
    if (points.length < 2) throw new RangeError("CracktroPlot: a line needs two points");
    return { id, kind: "polyline", points: points.map(p => pair(p, "point")) };
  }
  /** @returns {CracktroViz.Mark} */
  function area(id, top, bottom) {
    if (top.length < 2 || bottom.length !== top.length) throw new RangeError("CracktroPlot: mismatched area boundaries");
    return { ...line(id, [...top, ...bottom.slice().reverse()]), kind: "polygon" };
  }
  /** @returns {CracktroViz.Mark} */
  function rectangle(id, [a, b], [u, v]) {
    return { id, kind: "rect", x: Math.min(finite(a), finite(u)), y: Math.min(finite(b), finite(v)),
      width: finite(Math.abs(u - a)), height: finite(Math.abs(v - b)) };
  }
  /** @returns {CracktroViz.Mark} */
  function interval(id, [x1, y1], [x2, y2]) {
    return { id, kind: "line", x1: finite(x1), y1: finite(y1), x2: finite(x2), y2: finite(y2) };
  }
  function placeLabels(labels, { width, height, gap = 3 }) {
    positive(width); positive(height);
    if (finite(gap) < 0 || labels.length > 2000) throw new RangeError("CracktroPlot: expected a nonnegative gap and at most 2000 labels");
    const placed = [], hidden = [];
    for (const { id, x, y, width: w, height: h } of labels) {
      finite(x); finite(y); positive(w); positive(h);
      const box = [[x + gap, y - h / 2], [x - w - gap, y - h / 2], [x - w / 2, y - h - gap], [x - w / 2, y + gap]]
        .find(([u, v]) => u >= 0 && v >= 0 && u + w <= width && v + h <= height &&
          placed.every(b => b.x + b.width <= u || u + w <= b.x || b.y + b.height <= v || v + h <= b.y));
      if (box) placed.push({ id, x: box[0], y: box[1], width: w, height: h });
      else hidden.push(id);
    }
    return { placed, hidden };
  }

  // Keep x exact. Sweep the union of excluded y intervals outward from the baseline.
  function swarm(rows, x, cy, r, available) {
    count(rows.length, "beeswarm points", 2000);
    const diameter = positive(r) * 2;
    let active = [];
    return rows.slice().sort((a, b) => a.value - b.value || (a.id < b.id ? -1 : 1)).map(row => {
      const u = x.position(row.value);
      active = active.filter(p => u - p.x < diameter);
      const gaps = active.map(p => {
        const dy = Math.sqrt(diameter ** 2 - (u - p.x) ** 2);
        return [p.y - dy, p.y + dy];
      }).sort((a, b) => a[0] - b[0]);
      let up = cy, down = cy;
      for (const [lo, hi] of gaps) if (lo < down && hi > down) down = hi;
      for (const [lo, hi] of gaps.reverse()) if (lo < up && hi > up) up = lo;
      const y = cy - up < down - cy ? up : down;
      if (Math.abs(y - cy) + r > available) throw new RangeError("CracktroPlot: crowded beeswarm; reduce the radius or facet the data");
      const mark = { ...dot(`sample:${row.id}`, [u, y], r), label: `${row.id}: ${row.value}`, fill: palette[0] };
      active.push(mark);
      return mark;
    });
  }
  /** @param {Plot.Config} config */
  function layout(config) {
    const { view = "histogram", data, width = 640, height = 400, domain: bounds,
      bins = 10, bandwidth, radius = 5, columns } = config;
    if (!Array.isArray(data)) throw new TypeError("CracktroPlot: expected data rows");
    count(data.length, "rows", 100000);
    if (finite(width) < 160 || finite(height) < 100) throw new RangeError("CracktroPlot: expected at least 160x100");
    const ids = new Set();
    const values = data.map(row => {
      if (!row || typeof row.id !== "string" || !row.id || ids.has(row.id)) throw new TypeError("CracktroPlot: expected unique row ids");
      ids.add(row.id);
      return finite(row.value);
    });
    const limits = bounds ?? domain(values);
    const x = linear(limits, [48, width - 24]);
    if (limits[0] >= limits[1] || values.some(v => v < limits[0] || v > limits[1]))
      throw new RangeError("CracktroPlot: expected increasing bounds covering the observations");
    const floor = height - 32, marks = [];
    const median = quantile(values, .5);
    let detail = `median ${median}`;
    if (view === "histogram" || view === "small-multiples") {
      const panels = view === "histogram" ? [{ key: "", data, x: 0, y: 0, width, height }]
        : facet(data, "group", { width, height, columns, gap: 12 });
      count(bins, "bins");
      if (panels.length * bins > 10000) throw new RangeError("CracktroPlot: too many bars");
      let peak = 0;
      const panelsWithBins = panels.map(panel => {
        const bars = bin(panel.data.map(d => d.value), bins, limits);
        peak = Math.max(peak, ...bars.map(b => b.count));
        return { ...panel, bins: bars };
      });
      for (const p of panelsWithBins) {
        if (p.width < 120 || p.height < 90) throw new RangeError("CracktroPlot: facets too small");
        const X = linear(limits, [p.x + 36, p.x + p.width - 22]);
        const Y = linear([0, peak], [p.y + p.height - 28, p.y + 30]);
        const key = JSON.stringify(p.key);
        if (view !== "histogram") marks.push({ kind: "text", id: `group:${key}`, x: p.x + 36, y: p.y + 12,
          text: `${p.key} (n=${p.data.length})` });
        for (const b of p.bins) {
          const id = JSON.stringify(["bar", p.key, b.x0, b.x1]);
          marks.push({ ...rectangle(id, [X.position(b.x0), Y.position(0)], [X.position(b.x1), Y.position(b.count)]),
            label: `${p.key} ${b.x0} to ${b.x1}: ${b.count}`, fill: palette[0], stroke: "currentColor", strokeWidth: .5 });
        }
        marks.push(...axis(X, { at: Y.position(0), id: `x:${key}`, intervals: p.width < 300 ? 1 : 4 }),
          ...axis(Y, { orientation: "left", at: X.range[0], id: `y:${key}`, intervals: peak <= 5 ? peak : undefined }));
      }
      detail += `; ${bins} equal-width bins per panel; peak count ${peak}`;
    } else if (view === "uncertainty") {
      const rows = data.slice().sort((a, b) => a.x - b.x);
      const times = rows.map((row, i) => {
        if (i && row.x === rows[i-1].x || finite(row.low) > row.value || finite(row.high) < row.value)
          throw new RangeError("CracktroPlot: expected distinct x and low <= value <= high");
        return finite(row.x);
      });
      const X = linear(domain(times), x.range);
      const Y = linear(bounds ?? domain(rows.flatMap(d => [d.low, d.high])), [floor, 16]);
      if (rows.some(d => d.low < Y.domain[0] || d.high > Y.domain[1]))
        throw new RangeError("CracktroPlot: domain must cover the uncertainty bounds");
      const path = key => rows.map(d => [X.position(d.x), Y.position(d[key])]);
      marks.push({ ...area("bounds", path("high"), path("low")), fill: palette[0], opacity: .35, label: "Reported bounds" },
        { ...line("center", path("value")), stroke: palette[0], strokeWidth: 3, label: "Central estimate" },
        ...axis(X, { at: floor }), ...axis(Y, { at: X.range[0], orientation: "left" }));
      detail = `central estimates with reported lower and upper bounds at ${times.length} positions`;
    } else {
      if (view === "beeswarm") {
        if (radius > 20) throw new RangeError("CracktroPlot: radius exceeds margin");
        marks.push(...swarm(data, x, floor / 2, radius, floor / 2));
      } else if (view === "ecdf") {
        const Y = linear([0, 1], [floor, 16]), path = [[x.range[0], floor]];
        for (const { value, probability } of ecdf(values)) {
          const u = x.position(value);
          path.push([u, path.at(-1)[1]], [u, Y.position(probability)]);
        }
        path.push([x.range[1], Y.position(1)]);
        marks.push({ ...line("cdf", path), stroke: palette[0], strokeWidth: 3 }, ...axis(Y, { at: x.range[0], orientation: "left", intervals: 4 }));
      } else if (view === "violin" || view === "ridgeline") {
        const groups = view === "violin" ? [{ key: "", data }] : group(data, "group");
        const step = floor / groups.length;
        if (step < 40) throw new RangeError("CracktroPlot: ridges too crowded");
        const bw = bandwidth ?? (limits[1] - limits[0]) / 20;
        const samples = x.ticks(80).map(p => p.value);
        let peak = 0;
        const curves = groups.map(({ data }) => {
          const curve = kde(data.map(row => row.value), samples, bw);
          for (const p of curve) peak = Math.max(peak, p.density);
          return curve;
        });
        if (!peak) throw new RangeError("CracktroPlot: bandwidth too small for sampling grid");
        curves.forEach((curve, i) => {
          const violin = view === "violin", key = JSON.stringify(groups[i].key);
          const y = violin ? floor / 2 : step * (i + 1) - 5;
          const dy = (violin ? step * .42 : step - 30) / peak;
          const shape = sign => curve.map(p => [x.position(p.value), y + sign * p.density * dy]);
          marks.push({ ...area(`density:${key}`, shape(-1), shape(violin ? 1 : 0)), fill: palette[0], opacity: .8,
            label: `${groups[i].key} Gaussian density, n=${groups[i].data.length}` });
          if (!violin) marks.push({ kind: "text", id: `group:${key}`, x: x.range[0], y: i * step + 12,
            text: `${groups[i].key} (n=${groups[i].data.length})` });
        });
        detail += `; Gaussian density, bandwidth ${bw}, clipped to the displayed domain`;
      } else throw new RangeError(`CracktroPlot: unknown view ${view}`);
      marks.push(...axis(x, { at: floor }));
    }
    return { width, height, summary: `${view}, ${data.length} observations; ${detail}.`, marks };
  }

  const api = { linear, log, symlog, power, temporal, ordinal, categorical, band, point, sequential, diverging,
    domain, axis, cartesian, polar, scale, coordinates, bin, group, stack, facet, quantile, ecdf, kde,
    dot, line, area, rectangle, interval, placeLabels, layout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.plot = api;
})();
