import { value } from "./sketch-value.js";

const dynamic = input => typeof input === "function" || (typeof input === "string" && input.startsWith("--"));
const clamp = t => Math.max(0, Math.min(1, t));
const turn = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const between = ([x, y], [u, v], t) => [mix(x, u, t), mix(y, v, t)];
const wave = (phase, amplitude = 1) => amplitude * Math.sin(turn * phase);
const ratio = (amount, capacity = 1) => {
  if (!(capacity > 0) || !Number.isFinite(capacity)) throw new RangeError("Expected positive capacity");
  return clamp(amount / capacity);
};

// Keep fixed geometry literal. Only fields depending on a binding need a frame.
function derive(fn, ...inputs) {
  return inputs.some(dynamic) ? frame => fn(...inputs.map(input => value(input, frame))) : fn(...inputs);
}

function along(points, progress) {
  if (!Array.isArray(points) || points.length < 2) throw new TypeError("Expected a stroke with at least two points");
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let remaining = clamp(progress) * lengths.reduce((sum, n) => sum + n, 0);
  for (const [i, length] of lengths.entries()) {
    if (length && remaining <= length) return between(points[i], points[i + 1], remaining / length);
    remaining -= length;
  }
  return [...points.at(-1)];
}

// A pose is sampled, never integrated. In particular, assignments, fracture
// severity, hop order and fractions lost/restored come from the author or model.
const pose = fn => (...args) => derive(fn, ...args);
export const behaviors = Object.freeze({
  flow: pose(along),
  accumulation: pose(ratio),
  growth: pose((progress, start = 0, end = 1) => ratio(progress - start, end - start)),
  propagation: pose((progress, hop, hops) => clamp(progress * hops - hop)),
  stress: pose((load, limit = 1, base = 1, peak = 4) => mix(base, peak, ratio(Math.abs(load), limit))),
  deformation: pose((points, sag) => points.map(([x, y], i) =>
    [x, i === 0 || i === points.length - 1 ? y : y + sag * Math.sin(Math.PI * i / (points.length - 1))])),
  fracture: pose((severity, fork = 0) => ratio(severity - fork, 1 - fork)),
  attraction: pose((point, center, strength) => between(point, center, clamp(strength))),
  repulsion: pose((point, center, strength) => between(point, center, -clamp(strength))),
  clustering: pose((points, centers, assignments, strength) =>
    points.map((point, i) => between(point, centers[assignments[i]], clamp(strength)))),
  multiplication: pose((count, index) => clamp(count - index)),
  decay: pose((lost, initial = 1) => initial * (1 - clamp(lost))),
  recovery: pose((restored, remaining = 0) => mix(remaining, 1, clamp(restored))),
  kineticTexture: pose((phase, angle = -45, swing = 12) => angle + wave(phase, swing)),
  ambient: pose(wave),
});

// Recipes draw in a 100 × 100 local space. Fold placement into the geometry and
// anchors together so callers can still animate a part's transform independently.
function drawing(parts, { id, x = 0, y = 0, width = 100, height = width, ...options }) {
  const style = {};
  for (const key of ["brush", "color", "weight", "roughness", "opacity", "progress", "transform", "construction",
    "fillColor", "fillOpacity", "angle", "spacing"]) {
    if (options[key] !== undefined) style[key] = options[key];
  }
  const X = u => derive((start, size, t) => start + size * t / 100, x, width, u);
  const Y = v => derive((start, size, t) => start + size * t / 100, y, height, v);
  const W = w => derive((size, t) => size * t / 100, width, w);
  const H = h => derive((size, t) => size * t / 100, height, h);
  const point = ([u, v]) => derive((a, b) => [a, b], X(u), Y(v));
  function add(name, kind, geometry, { anchors, ...attrs } = {}) {
    const shape = { id: `${id}.${name}`, kind, ...style, ...geometry, ...attrs };
    for (const key of ["opacity", "progress"]) {
      if (style[key] !== undefined && attrs[key] !== undefined)
        shape[key] = derive((a, b) => a * b, style[key], attrs[key]);
    }
    if (anchors) {
      const names = Object.keys(anchors);
      shape.anchors = derive((...points) => Object.fromEntries(names.map((key, i) => [key, points[i]])),
        ...Object.values(anchors).map(point));
    }
    parts.push(shape);
  }
  const coordinates = points => dynamic(points)
    ? derive((ps, u, v, w, h) => ps.map(([a, b]) => [u + w * a / 100, v + h * b / 100]), points, x, y, width, height)
    : derive((...ps) => ps, ...points.map(point));
  const stroke = kind => (name, points, attrs) => add(name, kind, { points: coordinates(points) }, attrs);
  return {
    line: stroke("line"), polyline: stroke("polyline"), curve: stroke("curve"), arrow: stroke("arrow"),
    rect: (name, u, v, w, h, attrs) => add(name, "rect", { x: X(u), y: Y(v), width: W(w), height: H(h) }, attrs),
    ellipse: (name, u, v, rx, ry, attrs) => add(name, "ellipse", { cx: X(u), cy: Y(v), rx: W(rx), ry: H(ry) }, attrs),
    traveler(name, points, phase, color) {
      const center = behaviors.flow(coordinates(points), phase);
      add(name, "ellipse", {
        cx: derive(p => p[0], center), cy: derive(p => p[1], center), rx: W(3), ry: H(5),
      }, { color, fill: "solid" });
    },
    inset: (name, u, v, w, h, opacity = 1) => drawing(parts, {
      ...style, opacity: derive((a, b) => a * b, style.opacity ?? 1, opacity),
      id: `${id}.${name}`, x: X(u), y: Y(v), width: W(w), height: H(h),
    }),
  };
}

function tank(d, { level = .6, accent, fill = "hatch" }) {
  const top = derive(n => mix(94, 8, clamp(n)), level);
  d.rect("liquid", 7, top, 86, derive(y => 94 - y, top), {
    color: accent, fill, opacity: derive(n => +(n > 0), level),
    anchors: { surface: [50, top] },
  });
  d.polyline("wall", [[5, 4], [5, 96], [95, 96], [95, 4]], {
    anchors: { inlet: [5, 4], outlet: [95, 96] },
  });
  for (let i = 0; i < 5; i++) {
    const y = 8 + i * 21.5;
    d.line(`tick${i}`, [[5, y], [i % 2 ? 11 : 16, y]]);
  }
}

function person(d, { stride = 0, accent }) {
  const step = behaviors.ambient(stride, 12);
  d.ellipse("head", 50, 16, 13, 13, { anchors: { gaze: [63, 16] } });
  d.line("body", [[50, 29], [50, 63]], { color: accent });
  for (const side of [-1, 1]) {
    const name = side < 0 ? "left" : "right";
    const hand = [derive(s => 50 + side * (18 - s), step), 58];
    const foot = [derive(s => 50 + side * (14 + s), step), 96];
    d.polyline(`${name}Arm`, [[50, 36], [50 + side * 15, 44], hand], { anchors: { hand } });
    d.polyline(`${name}Leg`, [[50, 63], [50 + side * 9, 79], foot], { anchors: { foot } });
  }
}

function parcel(d, { accent, fill = "hatch" }) {
  d.polyline("box", [[5, 18], [71, 18], [71, 94], [5, 94]], { closed: true });
  d.polyline("lid", [[5, 18], [29, 4], [95, 4], [71, 18]]);
  d.polyline("side", [[71, 18], [95, 4], [95, 79], [71, 94]], { closed: true, fill, color: accent });
  d.polyline("tape", [[61, 4], [37, 18], [37, 40]], { color: accent });
  d.rect("label", 15, 58, 23, 15);
}

function queue(d, { count = 4, capacity = dynamic(count) ? 8 : Math.max(1, count), item = "parcel", ...options }) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new RangeError("Expected positive integer capacity");
  const items = { person, parcel, document: page, message };
  if (!Object.hasOwn(items, item)) throw new TypeError(`Unknown queue item: ${item}`);
  const edge = derive(n => 100 * (1 - ratio(n, capacity)), count);
  d.line("rail", [[0, 96], [100, 96]], { anchors: { front: [100, 96], back: [edge, 96] } });
  if (capacity > 24) {
    d.rect("density", edge, 12, derive(x => 100 - x, edge), 80, {
      fill: "solid", color: options.accent, opacity: derive(n => +(n > 0), count),
    });
    return;
  }
  const step = 100 / capacity;
  for (let i = 0; i < capacity; i++) {
    const slot = d.inset(`item${i}`, 100 - (i + 1) * step, 0, step, 96, behaviors.multiplication(count, i));
    items[item](slot, options);
  }
}

function server(d, { load = .5, accent }) {
  d.rect("rack", 4, 3, 92, 94, { anchors: { input: [4, 50], output: [96, 50] } });
  for (let i = 0; i < 3; i++) {
    const y = 9 + i * 29;
    d.rect(`bay${i}`, 10, y, 80, 23);
    d.ellipse(`light${i}`, 22, y + 11, 4, 4, { color: accent, fill: derive(n => n * 3 > i ? "solid" : undefined, load) });
    d.line(`vent${i}`, [[39, y + 9], [81, y + 9]]);
    d.line(`slit${i}`, [[39, y + 15], [81, y + 15]]);
  }
}

function population(d, { count = 6, capacity = dynamic(count) ? 12 : Math.max(1, count),
  columns = Math.ceil(Math.sqrt(capacity)), cluster = 0, ...options }) {
  if (!Number.isSafeInteger(capacity) || capacity < 1 || !Number.isSafeInteger(columns) || columns < 1)
    throw new RangeError("Expected positive integer capacity and columns");
  // Keep topology fixed while count varies. Aggregate by area, not by silently
  // truncating the population or allocating empty DOM groups for every member.
  if (capacity > 64) {
    const height = derive(n => 96 * ratio(n, capacity), count);
    d.rect("extent", 2, 2, 96, 96);
    d.rect("density", 2, derive(h => 98 - h, height), 96, height, {
      fill: "stipple", color: options.accent, opacity: derive(n => +(n > 0), count),
    });
    return;
  }
  const w = 100 / columns, h = 100 / Math.ceil(capacity / columns);
  for (let i = 0; i < capacity; i++) {
    const position = behaviors.attraction([(i % columns + .5) * w, (Math.floor(i / columns) + .5) * h], [50, 50], cluster);
    const x = derive(p => p[0], position), y = derive(p => p[1], position);
    const opacity = behaviors.multiplication(count, i);
    if (capacity <= 12) {
      person(d.inset(`member${i}`, derive(n => n - w / 2, x), derive(n => n - h / 2, y), w, h, opacity), options);
    } else {
      d.ellipse(`member${i}`, x, y, w * .32, h * .32, { fill: "solid", color: options.accent, opacity });
    }
  }
}

function page(d, { accent, written = 1 }) {
  d.polyline("sheet", [[12, 3], [64, 3], [88, 25], [88, 97], [12, 97]], { closed: true });
  d.polyline("fold", [[64, 3], [64, 25], [88, 25]]);
  for (let i = 0; i < 4; i++) {
    const y = 34 + i * 14;
    d.line(`line${i}`, [[24, y], [i === 3 ? 55 : 76, y]], { color: accent, progress: behaviors.propagation(written, i, 4) });
  }
}

function repository(d, options) {
  d.polyline("folder", [[5, 45], [5, 8], [36, 8], [44, 20], [95, 20], [95, 45]]);
  page(d.inset("document", 32, 4, 54, 43), options);
  d.rect("pocket", 5, 45, 90, 49, { fill: options.fill ?? "hatch", color: options.accent });
  d.rect("tab", 35, 57, 30, 12);
}

function message(d, { accent, open = 0 }) {
  const tip = derive(t => 60 - 56 * clamp(t), open);
  d.rect("envelope", 4, 31, 92, 58);
  d.polyline("flap", [[4, 31], [50, tip], [96, 31]], { color: accent, anchors: { tip: [50, tip] } });
  d.line("left", [[4, 89], [37, 53]]);
  d.line("right", [[63, 53], [96, 89]]);
}

function pipeline(d, { points = [[4, 50], [35, 50], [35, 21], [68, 21], [68, 50], [96, 50]], phase = .5, accent }) {
  d.arrow("route", points);
  d.traveler("packet", points, phase, accent);
}

function gate(d, { open = 0, accent }) {
  d.rect("post", 4, 75, 16, 22);
  const tip = [derive(n => 12 + 82 * Math.cos(clamp(n) * Math.PI / 2), open),
    derive(n => 85 - 82 * Math.sin(clamp(n) * Math.PI / 2), open)];
  d.line("arm", [[12, 85], tip], { color: accent, anchors: { tip } });
  d.ellipse("hinge", 12, 85, 4, 4, { fill: "solid" });
}

function conveyor(d, { phase = .4, ...options }) {
  d.rect("belt", 3, 63, 94, 27);
  for (let i = 0; i < 6; i++) d.ellipse(`roller${i}`, 10 + i * 16, 76, 5, 9);
  parcel(d.inset("cargo", derive(n => 2 + 74 * clamp(n), phase), 5, 22, 60), options);
}

function gear(d, { teeth = 10, phase = 0, accent }) {
  if (!Number.isInteger(teeth) || teeth < 3 || teeth > 64) throw new RangeError("Expected 3–64 teeth");
  const polar = (t, r) => [50 + r * Math.cos(t * turn), 50 + r * Math.sin(t * turn)];
  d.polyline("rim", derive(n => Array.from({ length: 4 * teeth }, (_, i) =>
    polar(n + i / (4 * teeth), i % 4 === 1 || i % 4 === 2 ? 47 : 36)), phase), { closed: true });
  d.ellipse("hub", 50, 50, 10, 10);
  for (let i = 0; i < 3; i++) {
    d.line(`spoke${i}`, derive(n => [polar(n + i / 3, 10), polar(n + i / 3, 36)], phase), { color: accent });
  }
}

function spring(d, { stretch = .8, coils = 7, accent }) {
  if (!Number.isInteger(coils) || coils < 1 || coils > 64) throw new RangeError("Expected 1–64 coils");
  const end = derive(n => 32 + 65 * clamp(n), stretch);
  const zigzag = derive(x => [[3, 50], [10, 50], ...Array.from({ length: 2 * coils }, (_, i) =>
    [mix(10, x - 7, (i + .5) / (2 * coils)), i % 2 ? 83 : 17]), [x - 7, 50], [x, 50]], end);
  d.line("mount", [[3, 4], [3, 96]]);
  d.polyline("coil", zigzag, { color: accent, anchors: { end: [end, 50] } });
}

function support(d, { accent, fill = "crosshatch" }) {
  d.rect("cap", 5, 4, 90, 8);
  d.polyline("column", [[29, 12], [71, 12], [84, 91], [16, 91]], { closed: true, fill, color: accent });
  d.rect("base", 5, 91, 90, 7);
}

function crack(d, { fracture = 1, accent }) {
  d.polyline("split", [[43, 2], [26, 29], [68, 44], [39, 72], [55, 98]],
    { progress: behaviors.fracture(fracture), color: accent });
  d.polyline("fork", [[68, 44], [83, 36], [96, 57]],
    { progress: behaviors.fracture(fracture, .45), color: accent });
}

function bridge(d, { sag = 0, stress, fracture = 0, ...options }) {
  for (const x of [10, 90]) support(d.inset(x === 10 ? "left" : "right", x - 7, 44, 14, 55), options);
  const deck = Array.from({ length: 9 }, (_, i) => [10 + i * 10, 46]);
  const load = stress === undefined ? {} : { weight: behaviors.stress(stress, 1, 2, 7) };
  d.polyline("deck", behaviors.deformation(deck, sag), load);
  d.curve("arch", [[10, 46], [50, -30], [90, 46]]);
  for (let i = 2; i < 8; i += 2) {
    const [x, y] = deck[i], t = i / 8;
    d.line(`hanger${i}`, [[x, y - 152 * t * (1 - t)], [x, derive(s => y + s * Math.sin(Math.PI * t), sag)]]);
  }
  crack(d.inset("damage", 42, derive(s => 34 + s, sag), 16, 24), { ...options, fracture });
}

const tips = [["left", 7, 16], ["center", 53, 2], ["right", 93, 16]];
function branch(d, { growth = 1, accent, downward = false }) {
  const y = n => downward ? 100 - n : n;
  d.curve("stem", [[50, y(100)], [43, y(62)], [50, y(45)]], { progress: behaviors.growth(growth, 0, .45) });
  for (const [name, x, height] of tips) {
    const tip = [x, y(height)];
    d.curve(name, [[50, y(45)], [mix(50, x, .7), y(31)], tip], {
      progress: behaviors.growth(growth, .45), color: accent, anchors: { tip },
    });
  }
}

function roots(d, options) {
  branch(d, { ...options, downward: true });
}

function tree(d, { growth = 1, ...options }) {
  roots(d.inset("roots", 11, 79, 78, 21), { ...options, growth: behaviors.growth(growth, 0, .3) });
  branch(d.inset("trunk", 24, 23, 52, 56), { ...options, growth: behaviors.growth(growth, 0, .65) });
  for (const [name, x, y] of tips) {
    const crown = d.inset(name, 24 + .52 * x - 21, 23 + .56 * y - 24, 42, 24);
    branch(crown, { ...options, growth: behaviors.growth(growth, .65) });
  }
}

function network(d, { nodes = [[8, 50], [36, 15], [36, 85], [68, 50], [92, 50]],
  edges = [[0, 1, 0], [0, 2, 0], [1, 3, 1], [2, 3, 1], [3, 4, 2]], activation = 1, accent }) {
  if (!Array.isArray(nodes) || !Array.isArray(edges) || !nodes.length || nodes.length > 128 || edges.length > 256)
    throw new RangeError("Expected 1–128 nodes and at most 256 edges");
  const hops = 1 + Math.max(0, ...edges.map(([, , hop = 0]) => hop));
  edges.forEach(([from, to, hop = 0], i) => {
    if (![from, to, hop].every(Number.isSafeInteger) || !nodes[from] || !nodes[to] || hop < 0)
      throw new RangeError("Expected node indices and a nonnegative hop");
    const line = [nodes[from], nodes[to]];
    d.line(`edge${i}`, line, { opacity: .3 });
    d.line(`signal${i}`, line, {
      color: accent, progress: derive(n => Array.isArray(n) ? n[i] : behaviors.propagation(n, hop, hops), activation),
    });
  });
  nodes.forEach(([x, y], i) => d.ellipse(`node${i}`, x, y, 5, 5, { fill: "solid" }));
}

function funnel(d, { throat = .2, phase = .5, accent }) {
  for (const side of [-1, 1]) {
    const x = derive(n => 50 + side * 44 * clamp(n), throat);
    d.polyline(side < 0 ? "left" : "right", [[50 + side * 46, 6], [x, 64], [x, 90]]);
  }
  d.traveler("drop", [[50, 6], [50, 95]], phase, accent);
}

function scale(d, { balance = 0, accent }) {
  d.polyline("stand", [[36, 94], [50, 24], [64, 94]], { closed: true });
  const pans = [-1, 1].map(side => [50 + side * 32, derive(n => 24 + side * 19 * Math.max(-1, Math.min(1, n)), balance)]);
  d.line("beam", pans, { anchors: { pivot: [50, 24] } });
  pans.forEach(([x, y], i) => {
    const pan = d.inset(i ? "right" : "left", x - 16, y, 32, 48);
    pan.polyline("sling", [[0, 80], [50, 0], [100, 80]]);
    pan.curve("pan", [[0, 80], [50, 118], [100, 80]], { color: accent, closed: true, fill: "hatch" });
  });
}

function clock(d, { hours = 10, minutes = 10, accent }) {
  d.ellipse("face", 50, 50, 47, 47);
  const radial = (n, r) => [50 + r * Math.sin(turn * n), 50 - r * Math.cos(turn * n)];
  for (let i = 0; i < 12; i++) d.line(`tick${i}`, [radial(i / 12, i % 3 ? 39 : 35), radial(i / 12, 43)]);
  d.line("hour", derive((h, m) => [[50, 50], radial((h + m / 60) / 12, 24)], hours, minutes));
  d.line("minute", derive(m => [[50, 50], radial(m / 60, 34)], minutes), { color: accent });
}

function leak(d, { phase = .5, severity = 1, accent }) {
  d.line("wall", [[3, 18], [97, 18]]);
  crack(d.inset("damage", 35, 1, 30, 31), { accent, fracture: severity });
  const drop = d.inset("drop", 40, derive(t => 32 + 40 * clamp(t), phase), 20, 26, derive(clamp, severity));
  drop.curve("water", [[50, 0], [-75, 122], [175, 122], [50, 0]], { closed: true, fill: "solid", color: accent });
}

function barrier(d, { fracture = 0, ...options }) {
  for (const x of [16, 84]) d.rect(x === 16 ? "left" : "right", x - 5, 53, 10, 43);
  d.rect("board", 3, 14, 94, 39, { fill: "hatch", spacing: 15 });
  crack(d.inset("damage", 34, 13, 32, 42), { ...options, fracture });
}

function failure(d, { severity = 1, accent }) {
  d.polyline("warning", [[50, 4], [96, 91], [4, 91]], { closed: true });
  d.line("mark", [[50, 33], [50, 60]], { color: accent, progress: severity });
  d.ellipse("dot", 50, 75, 4, 4, { color: accent, fill: "solid", opacity: severity });
}

function spotlight(d, { focus = .5, accent, fill = "hatch" }) {
  const x = derive(n => 24 + 52 * clamp(n), focus);
  d.rect("lamp", 42, 3, 16, 14);
  d.polyline("beam", [[42, 17], [58, 17], [derive(n => n + 23, x), 84], [derive(n => n - 23, x), 84]],
    { closed: true, color: accent, fill, opacity: .45 });
  d.ellipse("pool", x, 84, 23, 10, { color: accent, anchors: { focus: [x, 84] } });
}

function magnifier(d, { accent, zoom = 1 }) {
  d.ellipse("lens", 36, 36, 32, 32, { anchors: { focus: [36, 36] } });
  d.line("handle", [[59, 59], [94, 94]]);
  const radius = derive(n => 7 * Math.max(0, Math.min(3, n)), zoom);
  d.ellipse("sample", 36, 36, radius, radius, { color: accent, fill: "hatch" });
  d.curve("glint", [[12, 35], [14, 17], [30, 13]]);
}

function thoughtBubble(d, { thought = 1, accent }) {
  d.ellipse("seed", 13, 94, 4, 4, { opacity: behaviors.propagation(thought, 0, 3) });
  d.ellipse("rising", 24, 78, 7, 6, { opacity: behaviors.propagation(thought, 1, 3) });
  d.ellipse("bubble", 51, 35, 46, 31, { color: accent, progress: behaviors.propagation(thought, 2, 3) });
}

const recipes = {
  tank, container: tank, person, group: population, population, parcel, queue, server,
  repository, document: page, message, pipeline, gate, conveyor, gear, spring, bridge, support, crack,
  branch, roots, tree, network, funnel, scale, clock, leak, barrier, failure, spotlight, magnifier, thoughtBubble,
};

export function illustration(kind, options = {}) {
  if (!Object.hasOwn(recipes, kind)) throw new TypeError(`Unknown illustration: ${kind}`);
  if (typeof options.id !== "string" || !options.id.trim()) throw new TypeError("Expected illustration id");
  const parts = [];
  recipes[kind](drawing(parts, options), { accent: options.color ?? "currentColor", ...options });
  if (options.parts) {
    const byName = new Map(parts.map(part => [part.id.slice(options.id.length + 1), part]));
    for (const [name, overrides] of Object.entries(options.parts)) {
      const part = byName.get(name);
      if (!part) throw new TypeError(`Unknown part ${options.id}.${name}`);
      if (Object.hasOwn(overrides, "id") || Object.hasOwn(overrides, "kind"))
        throw new TypeError(`Cannot change identity of ${part.id}`);
      Object.assign(part, overrides);
    }
  }
  return parts;
}
