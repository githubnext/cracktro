// Numeric scales and portable geometry. See visualizations/plot.md.
/** @import Plot from "./viz-plot.js" */
import V from "./viz.js";

const engine = (() => {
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
  // Temporal pattern transforms (Paparrizos and Gravano, SIGMOD 2015, doi 10.1145/2723372.2737793).
  // Normalization, alignment, assignment and centroid extraction are separate, inspectable steps.
  // Lag convention: R_l(a, b) = sum_t a[t] * b[t - l]. Shifting b right by bestLag
  // (aligned[t] = b[t - bestLag], zero padded) aligns b onto a.
  const TOLERANCE = 1e-12, MAX_ZSCORE = 16384, MAX_SERIES = 4096, MAX_DTW = 512, MAX_DTW_MATRIX = 128, MAX_CENTROID = 256;
  const LENGTH_POLICIES = ["error", "pad", "resample"];

  function numbers(values, name, min, max) {
    const list = Array.isArray(values) || (ArrayBuffer.isView(values) && !(values instanceof DataView));
    if (!list) throw new TypeError(`CracktroPlot: ${name} must be an array of numbers`);
    if (values.length < min || values.length > max) throw new RangeError(`CracktroPlot: ${name} must have ${min}-${max} values`);
    for (let i = 0; i < values.length; i++) if (typeof values[i] !== "number" || !Number.isFinite(values[i]))
      throw new TypeError(`CracktroPlot: ${name}[${i}] must be a finite number; missing values are never imputed`);
    return Array.from(values);
  }
  const norm = xs => Math.sqrt(xs.reduce((sum, x) => sum + x * x, 0));
  const average = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length;

  function zscore(values, { ddof = 1 } = {}) {
    if (ddof !== 0 && ddof !== 1) throw new RangeError("CracktroPlot: ddof must be 0 or 1");
    const xs = numbers(values, "values", 2, MAX_ZSCORE), mean = average(xs);
    const sd = Math.sqrt(xs.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (xs.length - ddof));
    if (!Number.isFinite(mean) || !Number.isFinite(sd)) throw new RangeError("CracktroPlot: values overflow the standard deviation");
    if (sd <= TOLERANCE) return { values: xs.map(() => 0), mean, sd: 0, constant: true };
    return { values: xs.map(x => (x - mean) / sd), mean, sd, constant: false };
  }

  function resample(xs, m) {
    const n = xs.length;
    if (n === m) return xs.slice();
    if (n === 1) return Array(m).fill(xs[0]);
    return Array.from({ length: m }, (_, i) => {
      const p = i * (n - 1) / (m - 1), k = Math.min(Math.floor(p), n - 2), f = p - k;
      return xs[k] * (1 - f) + xs[k + 1] * f;
    });
  }
  function policy(name) {
    if (!LENGTH_POLICIES.includes(name)) throw new RangeError(`CracktroPlot: lengthPolicy must be ${LENGTH_POLICIES.join(", ")}`);
    return name;
  }
  function fit(xs, m, how) {
    if (xs.length === m) return xs;
    return how === "pad" ? xs.concat(Array(m - xs.length).fill(0)) : resample(xs, m);
  }
  function equalize(a, b, how) {
    policy(how);
    if (a.length === b.length) return [a, b];
    if (how === "error") throw new RangeError(`CracktroPlot: unequal lengths ${a.length} and ${b.length}; set lengthPolicy to "pad" or "resample"`);
    const m = Math.max(a.length, b.length);
    return [fit(a, m, how), fit(b, m, how)];
  }

  // In-place radix-2 Cooley-Tukey transform; the length must be a power of two.
  function fft(re, im, inverse) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, angle = (inverse ? 2 : -2) * Math.PI / size;
      const wr = new Float64Array(half), wi = new Float64Array(half);
      for (let k = 0; k < half; k++) {
        wr[k] = Math.cos(angle * k);
        wi[k] = Math.sin(angle * k);
      }
      for (let i = 0; i < n; i += size) for (let k = 0; k < half; k++) {
        const u = i + k, v = u + half;
        const xr = re[v] * wr[k] - im[v] * wi[k], xi = re[v] * wi[k] + im[v] * wr[k];
        re[v] = re[u] - xr;
        im[v] = im[u] - xi;
        re[u] += xr;
        im[u] += xi;
      }
    }
    if (inverse) for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
  function fftSize(m) {
    let n = 1;
    while (n < 2 * m - 1) n <<= 1;
    return n;
  }
  function spectrum(xs, n) {
    const re = new Float64Array(n), im = new Float64Array(n);
    re.set(xs);
    fft(re, im, false);
    return { re, im };
  }
  // IFFT(A * conj(B))[l] = sum_t a[t] b[t - l], for l in [-(m - 1), m - 1].
  function correlation(a, b, m, n) {
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      re[i] = a.re[i] * b.re[i] + a.im[i] * b.im[i];
      im[i] = a.im[i] * b.re[i] - a.re[i] * b.im[i];
    }
    fft(re, im, true);
    return Array.from({ length: 2 * m - 1 }, (_, i) => re[(i - (m - 1) + n) % n]);
  }
  // Ties within tolerance prefer the smallest shift, then the negative lag.
  function peak(values, m) {
    const max = Math.max(...values);
    let lag = null;
    values.forEach((v, i) => {
      const l = i - (m - 1);
      if (v >= max - TOLERANCE && (lag === null || Math.abs(l) < Math.abs(lag) || (Math.abs(l) === Math.abs(lag) && l < lag))) lag = l;
    });
    return { lag, max };
  }
  // Coefficient normalization with the explicit constant-series policy of the SBD definition.
  function coefficient(raw, na, nb, m) {
    const zeroA = na <= TOLERANCE, zeroB = nb <= TOLERANCE, constant = zeroA || zeroB;
    const values = zeroA && zeroB ? raw.map((_, i) => i === m - 1 ? 1 : 0)
      : constant ? raw.map(() => 0)
      : raw.map(r => Math.max(-1, Math.min(1, r / (na * nb))));
    const best = peak(values, m);
    return { values, best, constant, sbd: Math.max(0, 1 - best.max) };
  }
  function shifted(xs, lag) {
    return xs.map((_, t) => xs[t - lag] ?? 0);
  }

  function crossCorrelation(a, b, { normalization = "coefficient", lengthPolicy = "error" } = {}) {
    if (!["coefficient", "biased", "unbiased", "none"].includes(normalization))
      throw new RangeError("CracktroPlot: normalization must be coefficient, biased, unbiased or none");
    const [x, y] = equalize(numbers(a, "a", 1, MAX_SERIES), numbers(b, "b", 1, MAX_SERIES), lengthPolicy);
    const m = x.length, n = fftSize(m);
    const raw = correlation(spectrum(x, n), spectrum(y, n), m, n);
    const c = coefficient(raw, norm(x), norm(y), m);
    const lags = raw.map((_, i) => i - (m - 1));
    const values = normalization === "coefficient" ? c.values
      : normalization === "none" ? raw
      : raw.map((r, i) => r / (normalization === "biased" ? m : m - Math.abs(lags[i])));
    const best = normalization === "coefficient" ? c.best : peak(values, m);
    return { lags, values, bestLag: best.lag, maxCorrelation: best.max, sbd: c.sbd, constant: c.constant };
  }

  function dtw(ref, cand, window, includeMatrix) {
    const m = ref.length;
    if (m > MAX_DTW) throw new RangeError(`CracktroPlot: dtw supports at most ${MAX_DTW} points`);
    if (includeMatrix && m > MAX_DTW_MATRIX) throw new RangeError(`CracktroPlot: costMatrix supports at most ${MAX_DTW_MATRIX} points`);
    const band = window ?? m - 1;
    if (!Number.isInteger(band) || band < 0 || band > m - 1) throw new RangeError(`CracktroPlot: window must be an integer in [0, ${m - 1}]`);
    const cost = Array.from({ length: m + 1 }, () => new Float64Array(m + 1).fill(Infinity));
    cost[0][0] = 0;
    for (let i = 1; i <= m; i++) for (let j = Math.max(1, i - band); j <= Math.min(m, i + band); j++)
      cost[i][j] = (ref[i - 1] - cand[j - 1]) ** 2 + Math.min(cost[i - 1][j - 1], cost[i - 1][j], cost[i][j - 1]);
    // Predecessor priority on ties: diagonal, then reference step, then candidate step.
    const pairs = [[m - 1, m - 1]];
    for (let i = m, j = m; i > 1 || j > 1;) {
      let [pi, pj, best] = [i - 1, j - 1, cost[i - 1][j - 1]];
      if (cost[i - 1][j] < best) [pi, pj, best] = [i - 1, j, cost[i - 1][j]];
      if (cost[i][j - 1] < best) [pi, pj] = [i, j - 1];
      [i, j] = [pi, pj];
      pairs.push([i - 1, j - 1]);
    }
    pairs.reverse();
    const sums = Array(m).fill(0), counts = Array(m).fill(0);
    for (const [i, j] of pairs) {
      sums[i] += cand[j];
      counts[i]++;
    }
    const result = { window: band, pairs, aligned: sums.map((s, i) => s / counts[i]), distance: Math.sqrt(cost[m][m]) };
    if (includeMatrix) result.costMatrix = cost.slice(1).map(row => Array.from(row.slice(1), v => Number.isFinite(v) ? v : null));
    return result;
  }

  function alignSeries(reference, candidate, options = {}) {
    const { method = "sbd", normalize = true, window, lengthPolicy = "error", includeMatrix = false } = options ?? {};
    if (!["sbd", "euclidean", "dtw"].includes(method)) throw new RangeError("CracktroPlot: method must be sbd, euclidean or dtw");
    if (typeof normalize !== "boolean" || typeof includeMatrix !== "boolean") throw new TypeError("CracktroPlot: normalize and includeMatrix must be booleans");
    if (method !== "dtw" && (window !== undefined || includeMatrix)) throw new TypeError("CracktroPlot: window and includeMatrix require method dtw");
    const [rawRef, rawCand] = equalize(numbers(reference, "reference", 1, MAX_SERIES), numbers(candidate, "candidate", 1, MAX_SERIES), lengthPolicy);
    const prepare = xs => normalize ? zscore(xs).values : xs;
    const ref = prepare(rawRef), cand = prepare(rawCand), m = ref.length;
    const base = { method, normalized: normalize, reference: ref, candidate: cand };
    if (method === "dtw") return { ...base, lag: 0, constant: norm(ref) <= TOLERANCE || norm(cand) <= TOLERANCE, ...dtw(ref, cand, window, includeMatrix) };
    if (method === "euclidean") return { ...base, lag: 0, constant: norm(ref) <= TOLERANCE || norm(cand) <= TOLERANCE,
      aligned: cand, pairs: cand.map((_, i) => [i, i]), distance: norm(ref.map((v, i) => v - cand[i])) };
    const cc = crossCorrelation(ref, cand, { normalization: "coefficient" }), lag = cc.bestLag;
    const pairs = [];
    for (let t = 0; t < m; t++) if (t - lag >= 0 && t - lag < m) pairs.push([t, t - lag]);
    return { ...base, lag, constant: cc.constant, aligned: shifted(cand, lag), pairs, distance: cc.sbd };
  }

  // Cyclic Jacobi rotations on a symmetric matrix; returns the dominant eigenpair.
  function dominant(a) {
    const n = a.length, v = a.map((_, i) => Float64Array.from({ length: n }, (_, j) => +(i === j)));
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0, total = 0;
      for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) {
        total += a[p][q] ** 2;
        if (p !== q) off += a[p][q] ** 2;
      }
      if (off <= 1e-30 * total) break;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = (theta < 0 ? -1 : 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (const m of [a, v]) for (let k = 0; k < n; k++) {
          const x = m[k][p], y = m[k][q];
          m[k][p] = c * x - s * y;
          m[k][q] = s * x + c * y;
        }
        for (let k = 0; k < n; k++) {
          const x = a[p][k], y = a[q][k];
          a[p][k] = c * x - s * y;
          a[q][k] = s * x + c * y;
        }
      }
    }
    let best = 0;
    for (let i = 1; i < n; i++) if (a[i][i] > a[best][best]) best = i;
    return { value: a[best][best], vector: v.map(row => row[best]) };
  }

  function shapeCentroid(seriesList, { reference, normalize = true } = {}) {
    if (!Array.isArray(seriesList) || !seriesList.length || seriesList.length > 512)
      throw new RangeError("CracktroPlot: expected 1-512 series");
    if (typeof normalize !== "boolean") throw new TypeError("CracktroPlot: normalize must be a boolean");
    const raw = seriesList.map((xs, i) => numbers(xs, `series[${i}]`, 2, MAX_CENTROID)), m = raw[0].length;
    if (raw.some(xs => xs.length !== m)) throw new RangeError("CracktroPlot: shapeCentroid needs equal lengths; equalize them first");
    const members = normalize ? raw.map(xs => zscore(xs).values) : raw;
    let anchor = null;
    if (reference !== undefined) {
      const xs = numbers(reference, "reference", 2, MAX_CENTROID);
      if (xs.length !== m) throw new RangeError("CracktroPlot: reference length must match the series");
      const prepared = normalize ? zscore(xs).values : xs;
      if (norm(prepared) > TOLERANCE) anchor = prepared;
    }
    const lags = members.map(xs => anchor ? crossCorrelation(anchor, xs).bestLag : 0);
    const aligned = members.map((xs, i) => lags[i] ? shifted(xs, lags[i]) : xs.slice());
    const centered = aligned.map(xs => {
      const mean = average(xs);
      return xs.map(x => x - mean);
    });
    // The dominant eigenvector of Q'SQ lies in the span of the centered members, so a
    // Gram matrix is enough when there are fewer members than time points.
    let centroid = Array(m).fill(0), eigenvalue = 0, degenerate = true;
    if (centered.some(xs => norm(xs) > TOLERANCE)) {
      const n = centered.length, dot = (x, y) => x.reduce((sum, v, i) => sum + v * y[i], 0);
      let vector;
      if (n < m) {
        const gram = centered.map(x => Float64Array.from(centered, y => dot(x, y)));
        const pair = dominant(gram);
        eigenvalue = pair.value;
        vector = Array.from({ length: m }, (_, t) => centered.reduce((sum, xs, i) => sum + pair.vector[i] * xs[t], 0));
      } else {
        const scatter = Array.from({ length: m }, (_, s) => Float64Array.from({ length: m }, (_, t) => centered.reduce((sum, xs) => sum + xs[s] * xs[t], 0)));
        const pair = dominant(scatter);
        eigenvalue = pair.value;
        vector = pair.vector;
      }
      if (eigenvalue > TOLERANCE && norm(vector) > TOLERANCE) {
        const z = zscore(vector);
        if (!z.constant) {
          degenerate = false;
          centroid = z.values;
          const plus = aligned.reduce((sum, xs) => sum + xs.reduce((s, x, t) => s + (x - centroid[t]) ** 2, 0), 0);
          const minus = aligned.reduce((sum, xs) => sum + xs.reduce((s, x, t) => s + (x + centroid[t]) ** 2, 0), 0);
          const first = centroid.find(v => Math.abs(v) > TOLERANCE);
          if (Math.abs(plus - minus) <= TOLERANCE ? first < 0 : minus < plus) centroid = centroid.map(v => -v || 0);
        }
      }
    }
    if (degenerate) eigenvalue = 0;
    const columns = t => aligned.map(xs => xs[t]);
    const alignedMean = Array.from({ length: m }, (_, t) => average(columns(t)));
    const sd = alignedMean.map((mean, t) => Math.sqrt(average(columns(t).map(x => (x - mean) ** 2))));
    return {
      centroid, degenerate, eigenvalue, count: members.length, referenceUsed: anchor !== null, lags,
      normalized: members, aligned, residuals: aligned.map(xs => xs.map((x, t) => x - centroid[t])),
      arithmeticMean: Array.from({ length: m }, (_, t) => average(members.map(xs => xs[t]))), alignedMean,
      spread: { sd, low: alignedMean.map((v, t) => v - sd[t]), high: alignedMean.map((v, t) => v + sd[t]) },
    };
  }

  function lcg(seed) {
    let state = seed >>> 0;
    return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  }

  function kShape(rows, options) {
    const { k, seed = 1, maxIterations = 50, lengthPolicy = "error" } = options ?? {};
    if (!Array.isArray(rows) || !rows.length || rows.length > 512) throw new RangeError("CracktroPlot: expected 1-512 rows");
    const n = rows.length;
    if (!Number.isInteger(k) || k < 1 || k > Math.min(16, n)) throw new RangeError(`CracktroPlot: k must be an integer in [1, ${Math.min(16, n)}]`);
    if (!Number.isInteger(seed)) throw new TypeError("CracktroPlot: seed must be an integer");
    if (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > 1000) throw new RangeError("CracktroPlot: maxIterations must be in [1, 1000]");
    policy(lengthPolicy);
    const ids = new Set();
    const lists = rows.map((row, i) => {
      if (!row || typeof row.id !== "string" || !row.id || ids.has(row.id)) throw new TypeError("CracktroPlot: expected unique row ids");
      ids.add(row.id);
      return numbers(row.values, `rows[${i}].values`, 2, MAX_CENTROID);
    });
    const m = Math.max(...lists.map(xs => xs.length));
    if (lengthPolicy === "error" && lists.some(xs => xs.length !== m)) throw new RangeError('CracktroPlot: unequal lengths; set lengthPolicy to "pad" or "resample"');
    const fitted = lists.map(xs => fit(xs, m, lengthPolicy)), z = fitted.map(xs => zscore(xs));
    const X = z.map(item => item.values), norms = X.map(norm), size = fftSize(m), spectra = X.map(xs => spectrum(xs, size));
    const compare = (a, na, b, nb) => coefficient(correlation(a, b, m, size), na, nb, m);
    const centroidSpectrum = c => ({ spectrum: spectrum(c, size), norm: norm(c) });

    // Farthest-first SBD seeding from a seeded first row; ties choose the lowest row index.
    const next = lcg(seed), seeds = [Math.floor(next() * n)], seedDistance = [];
    const nearest = X.map(() => Infinity);
    while (true) {
      const s = seeds.at(-1);
      seedDistance.push(X.map((_, i) => compare(spectra[s], norms[s], spectra[i], norms[i]).sbd));
      seedDistance.at(-1).forEach((d, i) => { nearest[i] = Math.min(nearest[i], d); });
      if (seeds.length === k) break;
      let far = -1;
      for (let i = 0; i < n; i++) if (!seeds.includes(i) && (far < 0 || nearest[i] > nearest[far] + TOLERANCE)) far = i;
      seeds.push(far);
    }
    let assignment = X.map((_, i) => {
      let c = 0;
      for (let j = 1; j < k; j++) if (seedDistance[j][i] < seedDistance[c][i] - TOLERANCE) c = j;
      return c;
    });
    seeds.forEach((row, c) => { assignment[row] = c; });
    const members = () => Array.from({ length: k }, (_, c) => assignment.flatMap((a, i) => a === c ? [i] : []));
    let centroids = members().map((idx, c) => shapeCentroid(idx.map(i => X[i]), { normalize: false, reference: X[seeds[c]] }));
    let distances = Array(n).fill(0), lags = Array(n).fill(0);
    const score = () => {
      const spec = centroids.map(c => centroidSpectrum(c.centroid));
      assignment.forEach((c, i) => {
        const r = compare(spec[c].spectrum, spec[c].norm, spectra[i], norms[i]);
        distances[i] = r.sbd;
        lags[i] = r.best.lag;
      });
    };
    score();
    const total = () => distances.reduce((sum, d) => sum + d, 0);
    const snapshot = () => Object.fromEntries(rows.map((row, i) => [row.id, assignment[i]]));
    const history = [{ iteration: 0, kind: "initial", objective: total(), changed: n, assignments: snapshot() }];
    const reassignedEmpty = [];
    let converged = false;
    for (let iteration = 1; iteration <= maxIterations; iteration++) {
      const groups = members();
      centroids = centroids.map((old, c) => groups[c].length
        ? shapeCentroid(groups[c].map(i => X[i]), { normalize: false, reference: old.centroid }) : old);
      const spec = centroids.map(c => centroidSpectrum(c.centroid));
      const previous = assignment;
      assignment = X.map((_, i) => {
        // Ties keep the current cluster (so exact duplicates cannot oscillate), then the lowest cluster index.
        const keep = compare(spec[previous[i]].spectrum, spec[previous[i]].norm, spectra[i], norms[i]);
        let best = previous[i], found = { sbd: keep.sbd, lag: keep.best.lag };
        for (let c = 0; c < k; c++) {
          if (c === previous[i]) continue;
          const r = compare(spec[c].spectrum, spec[c].norm, spectra[i], norms[i]);
          if (r.sbd < found.sbd - TOLERANCE) { best = c; found = { sbd: r.sbd, lag: r.best.lag }; }
        }
        distances[i] = found.sbd;
        lags[i] = found.lag;
        return best;
      });
      const counts = Array(k).fill(0);
      for (const c of assignment) counts[c]++;
      let repaired = false;
      for (let c = 0; c < k; c++) if (!counts[c]) {
        let donor = -1;
        for (let i = 0; i < n; i++) if (counts[assignment[i]] > 1 && (donor < 0 || distances[i] > distances[donor] + TOLERANCE)) donor = i;
        counts[assignment[donor]]--;
        counts[c] = 1;
        assignment[donor] = c;
        centroids[c] = shapeCentroid([X[donor]], { normalize: false, reference: X[donor] });
        const r = compare(spectrum(centroids[c].centroid, size), norm(centroids[c].centroid), spectra[donor], norms[donor]);
        distances[donor] = r.sbd;
        lags[donor] = r.best.lag;
        reassignedEmpty.push({ iteration, cluster: c, memberId: rows[donor].id });
        repaired = true;
      }
      const changed = assignment.reduce((sum, c, i) => sum + (c !== previous[i]), 0);
      converged = !changed && !repaired;
      history.push({ iteration, kind: converged ? "convergence" : repaired ? "structural" : "step",
        objective: total(), changed, assignments: snapshot() });
      if (converged) break;
    }

    const groups = members(), assignments = snapshot();
    const clusters = groups.map((idx, c) => ({ cluster: c, members: idx.map(i => rows[i].id), size: idx.length,
      centroid: centroids[c].centroid, degenerate: centroids[c].degenerate }));
    const outliers = [];
    groups.forEach((idx, c) => {
      if (idx.length < 2) return;
      const d = idx.map(i => distances[i]);
      let fence;
      if (idx.length >= 4) {
        const q1 = quantile(d, .25, "linear"), q3 = quantile(d, .75, "linear");
        fence = q3 + 1.5 * (q3 - q1);
      } else {
        // Too few members for quartiles: the top distance is the only candidate.
        const top = d.indexOf(Math.max(...d));
        fence = Math.max(...d.filter((_, j) => j !== top));
      }
      idx.forEach((i, j) => {
        if (d[j] > fence + TOLERANCE) outliers.push({ id: rows[i].id, cluster: c, distance: d[j], fence });
      });
    });
    return {
      k, seed, length: m, iterations: history.length - 1, converged, objective: total(), assignments, clusters,
      distances: Object.fromEntries(rows.map((row, i) => [row.id, distances[i]])), outliers,
      alignments: Object.fromEntries(rows.map((row, i) => {
        const aligned = shifted(X[i], lags[i]);
        return [row.id, { cluster: assignment[i], lag: lags[i], distance: distances[i], aligned,
          residual: aligned.map((x, t) => x - centroids[assignment[i]].centroid[t]) }];
      })),
      normalized: Object.fromEntries(rows.map((row, i) => [row.id, X[i]])),
      constant: rows.filter((_, i) => z[i].constant).map(row => row.id),
      reassignedEmpty, history, milestones: V.milestones(history, { goal: "min", objectiveKey: "objective" }),
    };
  }

  const SERIES_ROLES = ["member", "centroid", "outlier"];
  /** Shared-axis or faceted time-series lines, optionally standardized or SBD-aligned per panel. */
  function seriesLayout(config) {
    const { series: rows, align = "none", columns, width = 640, height = 400, domain: bounds } = config;
    if (!["none", "zscore", "sbd"].includes(align)) throw new RangeError("CracktroPlot: align must be none, zscore or sbd");
    if (finite(width) < 160 || finite(height) < 100) throw new RangeError("CracktroPlot: expected at least 160x100");
    if (!Array.isArray(rows)) throw new TypeError("CracktroPlot: expected series rows");
    count(rows.length, "series", 512);
    const ids = new Set();
    const items = rows.map(row => {
      if (!row || typeof row.id !== "string" || !row.id || ids.has(row.id)) throw new TypeError("CracktroPlot: expected unique series ids");
      ids.add(row.id);
      const role = row.role ?? "member";
      if (!SERIES_ROLES.includes(role)) throw new RangeError(`CracktroPlot: series role must be ${SERIES_ROLES.join(", ")}`);
      return { id: row.id, role, group: row.group, values: numbers(row.values, `series ${row.id}`, 2, MAX_SERIES) };
    });
    const grouped = items.some(item => item.group !== undefined);
    if (grouped && items.some(item => item.group === undefined)) throw new TypeError("CracktroPlot: give every series a group or none");
    const panels = grouped ? facet(items, "group", { width, height, columns, gap: 12 })
      : [{ key: "", data: items, x: 0, y: 0, width, height }];
    const drawn = panels.map(panel => {
      let lines = panel.data.map(item => item.values), centroid = null;
      if (align !== "none") lines = lines.map(xs => zscore(xs).values);
      if (align === "sbd") {
        if (lines.some(xs => xs.length !== lines[0].length)) throw new RangeError("CracktroPlot: sbd alignment needs equal lengths within a panel");
        const summary = shapeCentroid(lines, { normalize: false, reference: lines.find(xs => norm(xs) > TOLERANCE) });
        if (!summary.degenerate) {
          centroid = summary.centroid;
          lines = lines.map(xs => shifted(xs, crossCorrelation(centroid, xs).bestLag));
        }
      }
      return { ...panel, lines, centroid };
    });
    const everything = drawn.flatMap(p => [...p.lines.flat(), ...(p.centroid ?? [])]);
    const limits = bounds ?? domain(everything);
    if (limits[0] >= limits[1] || everything.some(v => v < limits[0] || v > limits[1]))
      throw new RangeError("CracktroPlot: expected increasing bounds covering the plotted values");
    const last = Math.max(...items.map(item => item.values.length)) - 1, marks = [];
    drawn.forEach((p, index) => {
      if (grouped && (p.width < 120 || p.height < 90)) throw new RangeError("CracktroPlot: facets too small");
      const key = JSON.stringify(p.key), top = p.y + (grouped ? 30 : 16), floor = p.y + p.height - 28;
      const X = linear([0, last], [p.x + 36, p.x + p.width - 22]), Y = linear(limits, [floor, top]);
      if (grouped) marks.push({ kind: "text", id: `group:${key}`, x: p.x + 36, y: p.y + 12, text: `${p.key} (n=${p.data.length})` });
      const color = palette[index % palette.length];
      p.data.forEach((item, i) => {
        const outlier = item.role === "outlier", anchor = item.role === "centroid";
        marks.push({ ...line(`series:${item.id}`, p.lines[i].map((v, t) => [X.position(t), Y.position(v)])),
          group: item.role, label: `${item.id}${grouped ? ` (${p.key})` : ""}: ${item.role}, ${item.values.length} points`,
          fill: "none", stroke: anchor ? "#111827" : outlier ? palette[5] : color, strokeWidth: anchor ? 3 : outlier ? 2 : 1.5,
          opacity: anchor || outlier ? 1 : .7, ...(outlier ? { dash: "4 3" } : {}) });
      });
      if (p.centroid) marks.push({ ...line(`centroid:${key}`, p.centroid.map((v, t) => [X.position(t), Y.position(v)])),
        group: "centroid", label: `${p.key || "All"} shape centroid`, fill: "none", stroke: "#111827", strokeWidth: 3 });
      marks.push(...axis(X, { at: floor, id: `x:${key}`, intervals: p.width < 300 ? 2 : 4 }),
        ...axis(Y, { orientation: "left", at: X.range[0], id: `y:${key}`, intervals: 4 }));
    });
    const detail = align === "none" ? "raw values" : align === "zscore" ? "standardized per series"
      : "standardized, shifted onto each panel's shape centroid with zero padding";
    return { width, height, marks, summary: `series, ${items.length} series in ${panels.length} panel${panels.length === 1 ? "" : "s"}; ${detail}; y domain ${limits[0]} to ${limits[1]}.` };
  }

  /** @param {Plot.Config} config */
  function layout(config) {
    if (config?.view === "series") return seriesLayout(config);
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
    dot, line, area, rectangle, interval, placeLabels, zscore, crossCorrelation, alignSeries, shapeCentroid, kShape, layout };
  return api;
})();

export default engine;
