// Pure SVG geometry. Outline, fill and each additional pass have independent
// random streams, so adding a wash doesn't move a single pencil mark.
export const brushes = Object.freeze({
  pencil: Object.freeze({ weight: 1.6, opacity: .65, roughness: 1, passes: 2, overshoot: 1.6 }),
  pen: Object.freeze({ weight: 2, opacity: 1, roughness: .45, passes: 1, overshoot: .6 }),
  marker: Object.freeze({ weight: 6, opacity: .8, roughness: .65, passes: 1, overshoot: 2 }),
  chalk: Object.freeze({ weight: 3, opacity: .68, roughness: 1.4, passes: 3, overshoot: 1, broken: .36 }),
  highlighter: Object.freeze({ weight: 18, opacity: .32, roughness: .9, passes: 1, overshoot: 3, color: "#f6c344" }),
  correction: Object.freeze({ weight: 3, opacity: .94, roughness: 1.7, passes: 2, overshoot: 4, color: "#e5484d" }),
  ink: Object.freeze({ weight: 4, opacity: 1, roughness: .7, passes: 1, overshoot: .7, pressure: .35, taper: .8 }),
  engraving: Object.freeze({ weight: 1, opacity: .92, roughness: .25, passes: 1, overshoot: 0, taper: .45 }),
});

function noise({ seed = 0, id = "" }, layer) {
  let state = 2166136261;
  for (const c of `${seed}:${id}:${layer}`) state = Math.imul(state ^ c.codePointAt(0), 16777619);
  return () => {
    state = Math.imul(state, 1664525) + 1013904223 | 0;
    return state / 2147483648;
  };
}

function number(n) {
  if (!Number.isFinite(n) || Math.abs(n) > 1e6) throw new RangeError("Expected finite sketch coordinates within ±1e6");
  return n;
}
const clamp = (x, min, max) => Math.max(min, Math.min(max, number(x)));
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
const mix = ([x, y], [u, v], t) => [x + (u - x) * t, y + (v - y) * t];
const round = n => Math.round(n * 100) / 100;
const xy = ([x, y]) => `${round(x)} ${round(y)}`;

function canonical({ kind, d, points, x = 0, y = 0, width, height, cx, cy, rx, ry, closed, headSize = 12 }) {
  if (kind === "path") return d;
  if (kind === "rect") return `M${number(x)} ${number(y)}h${number(width)}v${number(height)}h${-width}Z`;
  if (kind === "ellipse") {
    if (number(rx) < 0 || number(ry) < 0) throw new RangeError("Expected nonnegative ellipse radii");
    return `M${number(cx) - rx} ${number(cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  }
  if (!["line", "polyline", "curve", "arrow"].includes(kind)) throw new TypeError(`Unknown sketch kind: ${kind}`);
  if (!Array.isArray(points) || points.length < 2 || points.length > 2048 ||
      kind === "line" && points.length !== 2 || kind === "curve" && ![3, 4].includes(points.length))
    throw new TypeError(`Invalid ${kind} points`);
  const coords = points.map(([a, b]) => `${number(a)} ${number(b)}`);
  if (kind === "curve") return `M${coords[0]}${coords.length === 3 ? "Q" : "C"}${coords.slice(1).join(" ")}${closed ? "Z" : ""}`;
  const shaft = `M${coords.join("L")}`;
  if (kind !== "arrow") return shaft + (closed ? "Z" : "");
  const [u, v] = points.at(-1), [a, b] = points.at(-2);
  const length = distance([u, v], [a, b]);
  if (!length || headSize === 0) return shaft;
  const k = clamp(headSize, 0, length * .65) / length;
  const dx = k * (a - u), dy = k * (b - v);
  return `${shaft}M${u + dx - dy / 2} ${v + dy + dx / 2}L${u} ${v}M${u + dx + dy / 2} ${v + dy - dx / 2}L${u} ${v}`;
}

// SVG endpoint-to-center conversion in unit-circle space.
function arc([x, y], [u, v], rx, ry, rotation, large, sweep, add) {
  if (!rx || !ry || x === u && y === v) return;
  if (rx < 0 || ry < 0) throw new RangeError("Expected nonnegative arc radii");
  const r = rotation * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const dx = (x - u) / 2, dy = (y - v) / 2;
  let a = (c * dx + s * dy) / rx, b = (-s * dx + c * dy) / ry;
  const scale = Math.max(1, Math.hypot(a, b));
  rx *= scale; ry *= scale; a /= scale; b /= scale;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / (a * a + b * b) - 1));
  const start = Math.atan2(b + k * a, a - k * b);
  let delta = Math.atan2(-b + k * a, -a - k * b) - start;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  const n = Math.min(96, Math.ceil(Math.abs(delta) * Math.max(6, Math.sqrt(Math.max(rx, ry)))));
  for (let i = 1; i < n; i++) {
    const t = start + delta * i / n;
    const h = rx * (Math.cos(t) + k * b), j = ry * (Math.sin(t) - k * a);
    add([(x + u) / 2 + c * h - s * j, (y + v) / 2 + s * h + c * j]);
  }
}

// Sample once for texture and grain, never for the clean path. Parsing here
// avoids browser-dependent length sampling and works in workers and Node.
function contours(d) {
  if (typeof d !== "string" || d.length > 65536 || !/^\s*[Mm]/.test(d)) throw new TypeError("Expected SVG sketch path");
  const token = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/y;
  let i = 0, count = 0, command, previous, control, ring, p = [0, 0];
  const rings = [];
  function skip() { while (i < d.length && /[\s,]/.test(d[i])) i++; }
  function read(flag = false) {
    skip();
    if (flag && /[01]/.test(d[i])) return +d[i++];
    token.lastIndex = i;
    const match = token.exec(d);
    if (flag || !match) throw new TypeError(`Invalid SVG path at ${i}`);
    i = token.lastIndex;
    return number(+match[0]);
  }
  function add(q) {
    if (++count > 4096) throw new RangeError("Sketch path exceeds 4096 samples");
    number(q[0]); number(q[1]);
    if (!ring.length || distance(q, ring.at(-1))) ring.push(q);
  }
  while (i < d.length) {
    skip();
    if (i === d.length) break;
    if (/[a-z]/i.test(d[i])) command = d[i++];
    if (!command) throw new TypeError(`Missing SVG command at ${i}`);
    const op = command.toUpperCase(), relative = command !== op;
    const [x, y] = relative ? p : [0, 0];
    const pair = () => [x + read(), y + read()];
    if (op === "M" || previous === "Z") {
      rings.push(ring = []);
      if (op !== "M") add(p);
    }
    let q;
    if (op === "M" || op === "L") {
      q = pair();
      command = relative ? "l" : "L";
    } else if (op === "Z") {
      q = ring[0];
      command = null;
    } else if (op === "H") q = [x + read(), p[1]];
    else if (op === "V") q = [p[0], y + read()];
    else if (op === "A") {
      const rx = read(), ry = read(), r = read(), large = read(true), sweep = read(true);
      q = pair();
      arc(p, q, rx, ry, r, large, sweep, add);
    } else if ("CQST".includes(op)) {
      const cubic = op === "C" || op === "S";
      const reflect = cubic ? ["C", "S"] : ["Q", "T"];
      const a = op === "C" || op === "Q" ? pair() : reflect.includes(previous) ? mix(p, control, -1) : p;
      control = cubic ? pair() : a;
      q = pair();
      const n = Math.min(64, Math.ceil(Math.sqrt(distance(p, a) + distance(a, control) + distance(control, q))));
      for (let j = 1; j < n; j++) {
        const t = j / n, h = mix(p, a, t), k = mix(control, q, t), m = mix(a, control, t);
        add(cubic ? mix(mix(h, m, t), mix(m, k, t), t) : mix(h, k, t));
      }
    } else throw new TypeError(`Unknown SVG command: ${op}`);
    add(q);
    previous = op;
    p = q;
  }
  return rings;
}

function outline(rings, random, { roughness, overshoot, bowing, pressure, taper, broken }) {
  // A few ordered pressure bands, not a DOM node for every sample.
  const paths = [];
  let total = 0;
  for (const ring of rings) for (let i = 1; i < ring.length; i++) total += distance(ring[i], ring[i - 1]);
  let budget = 8192, traveled = 0;
  for (const ring of rings) {
    const closed = !distance(ring[0], ring.at(-1));
    const jitter = Math.min(roughness, total / 12);
    const points = ring.map(([x, y]) => [x + jitter * random(), y + jitter * random()]);
    if (closed) points[points.length - 1] = points[0];
    else for (const [i, j] of [[0, 1], [ring.length - 1, ring.length - 2]]) {
      const extend = Math.min(.2, overshoot * jitter * (1 + .5 * random()) / distance(ring[i], ring[j]));
      points[i] = mix(points[i], points[j], -extend);
    }
    let last;
    for (let i = 1; i < points.length; i++) {
      const length = distance(ring[i], ring[i - 1]);
      const a = points[i - 1], b = points[i], bend = random() * bowing * jitter * Math.min(.045, 6 / length);
      const control = mix(a, b, .5);
      control[0] -= bend * (b[1] - a[1]);
      control[1] += bend * (b[0] - a[0]);
      const point = t => mix(mix(a, control, t), mix(control, b, t), t);
      const n = Math.min(128, Math.ceil(Math.max(broken ? length / 8 : 1, pressure || taper ? length / total * 9 : 1)));
      if ((budget -= n) < 0) throw new RangeError("Sketch pass exceeds 8192 pieces");
      for (let j = 0; j < n; j++) {
        const start = j / n, end = (j + 1 - broken * (.65 + .35 * random())) / n;
        const mid = (start + end) / 2, t = (traveled + length * mid) / total;
        const band = pressure || taper ? Math.min(8, Math.floor(t * 9)) : 0;
        const path = paths[band] ??= {
          d: "", scale: Math.max(.12, 1 + pressure * random() - (closed ? 0 : taper * (2 * t - 1) ** 2)),
        };
        const from = point(start), to = point(end);
        const q = mix(mix(from, to, .5), point(mid), 2);
        if (last !== path || broken) path.d += `M${xy(from)}`;
        path.d += length < 12 ? `L${xy(to)}` : `Q${xy(q)} ${xy(to)}`;
        last = path;
      }
      traveled += length;
    }
  }
  return paths.filter(Boolean);
}

// Intersect parallel scan lines with every contour together. Half-open edges
// count a shared vertex once; nonzero winding preserves holes like SVG fill.
function texture(rings, mode, angle, spacing, roughness, random) {
  const s = Math.sin(angle), c = Math.cos(angle);
  const point = (u, v) => xy([c * u - s * v, s * u + c * v]);
  const edges = [];
  let low = Infinity, high = -Infinity, left = Infinity, right = -Infinity;
  for (const ring of rings) {
    let prev;
    for (const [x, y] of ring) {
      const u = c * x + s * y, v = c * y - s * x;
      low = Math.min(low, v); high = Math.max(high, v);
      left = Math.min(left, u); right = Math.max(right, u);
      if (prev && prev[1] !== v) edges.push([prev[0], prev[1], u, v]);
      prev = [u, v];
    }
  }
  const dots = mode === "stipple";
  const gap = Math.max(spacing, (high - low) / 200, dots ? Math.sqrt((high - low) * (right - left) / 1200) : 0);
  const rows = Math.max(1, Math.floor((high - low) / gap));
  let d = "", count = 0;
  for (let i = 0; i < rows; i++) {
    const v = low + (i + .5 + roughness * .05 * random()) * (high - low) / rows;
    const hits = [];
    for (const [x, y, u, w] of edges) {
      if ((y > v) !== (w > v)) hits.push([x + (u - x) * (v - y) / (w - y), w > y ? 1 : -1]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    let start, winding = 0;
    for (const [end, direction] of hits) {
      if (!winding) start = end;
      winding += direction;
      if (winding || end <= start) continue;
      if (dots) {
        for (let u = start + gap * (.5 + roughness * .1 * random()); u < end; u += gap) {
          if (++count > 2048) return d;
          d += `M${point(u, v)}h.01`;
        }
      } else {
        if (++count > 2048) return d;
        const inset = (mode === "irregular" ? 2 : .25) * Math.min(gap, (end - start) / 6) * roughness;
        const a = point(start + inset * Math.abs(random()), v), b = point(end - inset * Math.abs(random()), v);
        if (mode === "scribble") {
          const mid = point((start + end) / 2, v + gap * (.55 + .08 * roughness * random()));
          d += `M${a}Q${mid} ${b}Q${point((start + end) / 2, v - gap * .6)} ${a}`;
        } else d += `M${a}L${b}`;
      }
    }
  }
  return d;
}

/**
 * Return the canonical SVG d and ordered paint strokes. Curves take 3
 * (quadratic) or 4 (cubic) points; an arrow follows the last segment.
 * Caps: ±1e6 coordinates, 2048 input points, 65536 path characters, 4096
 * contour samples, 8192 pieces per pass and 2048 marks per texture layer.
 * Extra mark options: headSize, closed (polyline/curve), passes (1–3),
 * bowing, overshoot (user units), broken, pressure and taper (0–1).
 * Textures use spacing (user units), angle (degrees), fillOpacity. Use round
 * caps/joins and clip role=fill to d for exact curved edges and stroke caps.
 */
export function geometry(spec) {
  const { brush = "pencil", fill } = spec;
  if (!Object.hasOwn(brushes, brush)) throw new TypeError(`Unknown sketch brush: ${brush}`);
  const preset = brushes[brush], weight = clamp(spec.weight ?? preset.weight, 0, 128);
  const { color = preset.color ?? "currentColor", fillColor = color } = spec;
  const roughness = clamp(spec.roughness ?? preset.roughness, 0, 4);
  const d = canonical(spec), rings = contours(d), strokes = [];
  if (fill && fill !== "none") {
    if (!["solid", "hatch", "crosshatch", "stipple", "scribble", "irregular"].includes(fill))
      throw new TypeError(`Unknown sketch fill: ${fill}`);
    if (rings.some(r => distance(r[0], r.at(-1)))) throw new TypeError("Sketch fill requires a closed shape");
    const paint = { role: "fill", color: fillColor, opacity: clamp(spec.fillOpacity ?? 1, 0, 1) };
    if (fill === "solid") strokes.push({ ...paint, d, fill: fillColor, width: 0 });
    else {
      const spacing = clamp(spec.spacing ?? 8, 1, 1e5);
      const angle = number(spec.angle ?? -45) * Math.PI / 180;
      const random = noise(spec, "fill");
      const width = fill === "irregular" ? spacing * 1.1 : Math.min(spacing * .6, Math.max(.65, weight * .65));
      for (const a of fill === "crosshatch" ? [angle, angle + Math.PI / 2] : [angle]) {
        const path = texture(rings, fill, a, spacing, roughness, random);
        if (path) strokes.push({ ...paint, d: path, width });
      }
    }
  }
  const stroke = { role: "stroke", color, opacity: preset.opacity };
  if (!roughness) strokes.push({ ...stroke, d, width: weight });
  else {
    const passes = Math.round(clamp(spec.passes ?? preset.passes, 1, 3));
    const options = {
      roughness, bowing: clamp(spec.bowing ?? 1, 0, 4), overshoot: clamp(spec.overshoot ?? preset.overshoot, 0, 16),
      broken: clamp(spec.broken ?? preset.broken ?? 0, 0, .95),
      pressure: clamp(spec.pressure ?? preset.pressure ?? 0, 0, 1),
      taper: clamp(spec.taper ?? preset.taper ?? 0, 0, 1),
    };
    for (let i = 0; i < passes; i++) {
      for (const { d, scale } of outline(rings, noise(spec, i), options))
        strokes.push({ ...stroke, d, width: weight * scale * (i ? .65 : 1) });
    }
  }
  return { d, strokes };
}
