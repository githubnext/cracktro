// CracktroCAD: parametric parts in, one Cracktro3D scene out. See cracktrocad.md.
import { slide as slide3D } from "./cracktro3d.js";
import { compileGraph } from "./shader-graph.js";
import { preset } from "./shader-presets.js";
import { annotate } from "./sketch-annotations.js";
import { brushes } from "./sketch-geometry.js";

export const LIMITS = Object.freeze({ parts: 256, depth: 16, vertices: 200000, holes: 32, profile: 512,
  facePoints: 2048, dimensions: 32, annotations: 32, finishes: 16, minLength: 1e-3, maxLength: 1e5 });
const AXES = ["x", "y", "z"];
const SMOOTH = Math.cos(35 * Math.PI / 180);
const fail = message => { throw new Error(`CracktroCAD: ${message}`); };

// ---------- data-only input ----------
function requireData(value, path, depth = 0) {
  if (depth > 64) fail(`${path}: nested too deeply`);
  if (typeof value === "number" ? Number.isFinite(value) : ["string", "boolean", "undefined"].includes(typeof value)) return;
  if (!value || typeof value !== "object") fail(`${path}: expected finite plain data`);
  if (Array.isArray(value)) for (let i = 0; i < value.length; i++) requireData(value[i], `${path}[${i}]`, depth+1);
  else for (const key of Object.keys(record(value, path))) requireData(value[key], `${path}.${key}`, depth+1);
}
function record(value, path, fields) {
  const proto = value && typeof value === "object" ? Object.getPrototypeOf(value) : undefined; // allow objects from other realms
  if (proto === undefined || Array.isArray(value) || (proto && Object.getPrototypeOf(proto))) fail(`${path}: expected a plain object`);
  if (fields) for (const key of Object.keys(value)) if (!fields.includes(key)) fail(`${path}: unknown field ${key}`);
  return value;
}
function list(value, path, max, min = 0) {
  if (!Array.isArray(value) || value.length < min || value.length > max) fail(`${path}: expected an array of ${min} to ${max} items`);
  return Array.from(value);
}
function number(value, path, min, max) {
  if (typeof value !== "number" || !(value >= min && value <= max)) fail(`${path}: expected a number from ${min} to ${max}`);
  return value;
}
const length = (value, path) => number(value, path, LIMITS.minLength, LIMITS.maxLength);
const coordinate = (value, path) => number(value, path, -LIMITS.maxLength, LIMITS.maxLength);
function tuple(value, path, size, check = coordinate) {
  return list(value, path, size, size).map((x, i) => check(x, `${path}[${i}]`));
}
function color(value, path) {
  if (typeof value !== "string" || !/^#[\da-f]{6}$/i.test(value)) fail(`${path}: expected #rrggbb`);
  return value;
}
function signal(value, path) {
  if (typeof value !== "string" || !/^--[\w-]+$/.test(value)) fail(`${path}: expected --graph-signal`);
  return value;
}
function motion(value, path, limit = LIMITS.maxLength) {
  if (typeof value === "string") return { signal: signal(value, path), from: 0, to: 1 };
  const { signal: name, from, to } = record(value, path, ["signal", "from", "to"]);
  return { signal: signal(name, `${path}.signal`), from: number(from, `${path}.from`, -limit, limit), to: number(to, `${path}.to`, -limit, limit) };
}
const ramp = ({ from, to }, t) => from + (to - from) * t;

// ---------- planar loops: outer boundaries run counterclockwise, holes clockwise ----------
const turn = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const area = loop => loop.reduce((sum, p, i) => {
  const q = loop[(i+1) % loop.length];
  return sum + p[0]*q[1] - q[0]*p[1];
}, 0) / 2;
const oriented = (loop, ccw = true) => (area(loop) > 0) === ccw ? loop : loop.toReversed();
function touches(a, b, c, d) {
  const p = turn(a, b, c), q = turn(a, b, d), r = turn(c, d, a), s = turn(c, d, b);
  const within = (u, v, w) => w[0] >= Math.min(u[0], v[0]) && w[0] <= Math.max(u[0], v[0]) &&
    w[1] >= Math.min(u[1], v[1]) && w[1] <= Math.max(u[1], v[1]);
  return (p > 0 !== q > 0 && r > 0 !== s > 0 && p && q && r && s) ||
    (!p && within(a, b, c)) || (!q && within(a, b, d)) || (!r && within(c, d, a)) || (!s && within(c, d, b));
}
function contains(loop, [x, y]) {
  let inside = false;
  for (let i = 0, j = loop.length-1; i < loop.length; j = i++) {
    const a = loop[i], b = loop[j];
    if (a[1] > y !== b[1] > y && x < (b[0]-a[0]) * (y-a[1]) / (b[1]-a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
const crosses = (a, b) => a.some((p, i) => b.some((q, j) => touches(p, a[(i+1) % a.length], q, b[(j+1) % b.length])));
function checkHoles(outer, holes, path) {
  if (outer.length + holes.reduce((sum, h) => sum + h.length, 0) > LIMITS.facePoints)
    fail(`${path}: more than ${LIMITS.facePoints} points on one face`);
  holes.forEach((hole, i) => {
    if (!contains(outer, hole[0]) || crosses(outer, hole)) fail(`${path}[${i}]: must stay inside the face`);
    for (let j = 0; j < i; j++) if (crosses(hole, holes[j]) || contains(hole, holes[j][0]) || contains(holes[j], hole[0]))
      fail(`${path}[${i}]: overlaps ${path}[${j}]`);
  });
}

// Bridge each hole to a visible boundary vertex, then clip ears. Every clipped ear has
// positive area, so together they tile the face exactly, without T-junctions.
function triangulate([outer, ...holes]) {
  let ring = outer.slice();
  const pending = holes.map(hole => {
    const k = hole.reduce((best, p, i) => p[0] > hole[best][0] ? i : best, 0);
    return [...hole.slice(k), ...hole.slice(0, k)];
  }).sort((a, b) => b[0][0] - a[0][0]);
  for (let h = 0; h < pending.length; h++) {
    const hole = pending[h], m = hole[0], loops = [ring, ...pending.slice(h)];
    const visible = i => {
      const v = ring[i], a = ring.at(i-1), b = ring[(i+1) % ring.length];
      const left = turn(a, v, m) > 0, right = turn(v, b, m) > 0;
      if (turn(a, v, b) > 0 ? !(left && right) : !(left || right)) return false;
      return !loops.some(loop => loop.some((p, j) => {
        const q = loop[(j+1) % loop.length];
        return !same(p, m) && !same(q, m) && !same(p, v) && !same(q, v) && touches(m, v, p, q);
      }));
    };
    const at = ring.map((p, i) => [Math.hypot(p[0]-m[0], p[1]-m[1]), i]).sort((a, b) => a[0]-b[0]).find(([, i]) => visible(i))?.[1];
    if (at === undefined) fail("cannot connect a hole to its face");
    ring.splice(at+1, 0, ...hole, m, ring[at]);
  }
  const triangles = [];
  const ear = (i, strict) => {
    const a = ring.at(i-1), b = ring[i], c = ring[(i+1) % ring.length];
    if (turn(a, b, c) <= 0) return false;
    return !ring.some(p => {
      if (same(p, a) || same(p, b) || same(p, c)) return false;
      const u = turn(a, b, p), v = turn(b, c, p), w = turn(c, a, p);
      return strict ? u >= 0 && v >= 0 && w >= 0 : u > 0 && v > 0 && w > 0;
    });
  };
  let start = 0;
  while (ring.length > 3) {
    let at = -1;
    for (const strict of [true, false]) for (let k = 0; at < 0 && k < ring.length; k++) {
      const i = (start+k) % ring.length;
      if (ear(i, strict)) at = i;
    }
    if (at < 0) fail("cannot triangulate a face; simplify its profile or holes");
    triangles.push([ring.at(at-1), ring[at], ring[(at+1) % ring.length]]);
    ring.splice(at, 1);
    start = at % ring.length;
  }
  if (turn(...ring) <= 0) fail("cannot triangulate a face; simplify its profile or holes");
  triangles.push(ring);
  return flipSlivers(triangles);
}
// Cracktro3D strokes edges inside their triangle, so slivers break up outlines. Flip shared
// edges toward a Delaunay triangulation; boundary edges have one triangle and never move.
function flipSlivers(triangles) {
  const ids = new Map(), id = p => ids.get(p) ?? (ids.set(p, ids.size), ids.size-1);
  const edges = new Map(), key = (a, b) => `${id(a)}/${id(b)}`;
  const link = (t, i) => t.forEach((p, k) => edges.set(key(p, t[(k+1)%3]), i));
  triangles.forEach(link);
  const queue = [...edges.keys()];
  const incircle = (a, b, c, d) => {
    const [p, q, r] = [a, b, c].map(v => [v[0]-d[0], v[1]-d[1], (v[0]-d[0])**2 + (v[1]-d[1])**2]);
    const det = dot(p, cross(q, r)), size = Math.hypot(...p)*Math.hypot(...q)*Math.hypot(...r);
    return det > 1e-9*size;
  };
  for (let budget = triangles.length*40; queue.length && budget > 0; budget--) {
    const edge = queue.pop(), i = edges.get(edge), j = edges.get(edge.split("/").reverse().join("/"));
    if (i === undefined || j === undefined) continue;
    const t = triangles[i], k = t.findIndex((p, n) => key(p, t[(n+1)%3]) === edge);
    const a = t[k], b = t[(k+1)%3], c = t[(k+2)%3], d = triangles[j].find(p => p !== a && p !== b);
    if (!incircle(a, b, c, d) || turn(a, d, c) <= 0 || turn(d, b, c) <= 0) continue;
    edges.delete(key(a, b));
    edges.delete(key(b, a));
    link(triangles[i] = [a, d, c], i);
    link(triangles[j] = [d, b, c], j);
    queue.push(key(a, d), key(d, b), key(b, c), key(c, a));
  }
  return triangles;
}

// Edge endpoint normals. Shallow joints share a length-weighted normal, so flats stay flat beside fillets.
function edgeNormals(loop) {
  const edges = loop.map((p, i) => {
    const q = loop[(i+1) % loop.length], dx = q[0]-p[0], dy = q[1]-p[1], size = Math.hypot(dx, dy);
    return { n: [dy/size, -dx/size], size };
  });
  const joint = (e, f) => {
    if (e.n[0]*f.n[0] + e.n[1]*f.n[1] < SMOOTH) return e.n;
    const x = e.n[0]*e.size + f.n[0]*f.size, y = e.n[1]*e.size + f.n[1]*f.size, size = Math.hypot(x, y);
    return [x/size, y/size];
  };
  return edges.map((e, i) => [joint(e, edges.at(i-1)), joint(e, edges[(i+1) % edges.length])]);
}

const ring = (radius, segments, [x, y] = [0, 0]) => Array.from({ length: segments }, (_, i) => {
  const t = 2*Math.PI*i/segments;
  return [x + radius*Math.cos(t), y + radius*Math.sin(t)];
});
function roundedRect(w, h, r, segments, [x, y] = [0, 0]) {
  const right = x+w/2, left = x-w/2, top = y+h/2, bottom = y-h/2;
  if (!r) return [[left, bottom], [right, bottom], [right, top], [left, top]];
  const n = Math.ceil(segments/4), points = [];
  // Snap tangent points to the exact side so walls, floors and rims share vertices.
  for (const [cx, cy, start, first, last] of [
    [right-r, bottom+r, 3, [right-r, bottom], [right, bottom+r]], [right-r, top-r, 0, [right, top-r], [right-r, top]],
    [left+r, top-r, 1, [left+r, top], [left, top-r]], [left+r, bottom+r, 2, [left, bottom+r], [left+r, bottom]],
  ]) for (let i = 0; i <= n; i++) {
    const t = (start + i/n)*Math.PI/2;
    points.push(i === 0 ? first : i === n ? last : [cx + r*Math.cos(t), cy + r*Math.sin(t)]);
  }
  return points;
}

class Mesh {
  positions = [];
  normals = [];
  triangle(p, n) {
    const [a, b, c] = p;
    const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
    const facing = (u[1]*v[2]-u[2]*v[1])*n[0][0] + (u[2]*v[0]-u[0]*v[2])*n[0][1] + (u[0]*v[1]-u[1]*v[0])*n[0][2];
    for (const i of facing < 0 ? [0, 2, 1] : [0, 1, 2]) {
      this.positions.push(...p[i]);
      this.normals.push(...n[i]);
    }
  }
  quad(a, b, c, d, na, nb, nc = nb, nd = na) {
    this.triangle([a, b, c], [na, nb, nc]);
    this.triangle([a, c, d], [na, nc, nd]);
  }
  face(loops, place, normal) {
    for (const points of triangulate(loops)) this.triangle(points.map(place), [normal, normal, normal]);
  }
  wall(loop, from, to, place, skip) {
    const normals = edgeNormals(loop);
    loop.forEach((a, i) => {
      const b = loop[(i+1) % loop.length];
      if (skip?.(a, b)) return;
      const [na, nb] = normals[i].map(([x, y]) => place([x, y], 0));
      this.quad(place(a, from), place(b, from), place(b, to), place(a, to), na, nb);
    });
  }
}
// Place planar coordinates and an offset along the remaining axis.
const alongZ = ([x, y], z) => [x, y, z];
const alongY = ([x, z], y) => [x, y, z];
const alongX = ([z, y], x) => [x, y, z];

function prism(outer, holes, depth, place) {
  const mesh = new Mesh(), loops = [oriented(outer), ...holes.map(h => oriented(h, false))];
  for (const loop of loops) mesh.wall(loop, -depth/2, depth/2, place);
  for (const side of [-1, 1]) mesh.face(loops, p => place(p, side*depth/2), place([0, 0], side));
  return mesh;
}
function lathe(profile, segments) {
  const mesh = new Mesh(), loop = oriented(profile), normals = edgeNormals(loop);
  const turns = ring(1, segments);
  const at = ([r, y], [c, s]) => [r*c, y, r*s];
  loop.forEach((a, i) => {
    const b = loop[(i+1) % loop.length], [na, nb] = normals[i];
    if (!a[0] && !b[0]) return;
    turns.forEach((t, j) => {
      const u = turns[(j+1) % segments];
      const p = [at(a, t), at(b, t), at(b, u), at(a, u)], n = [at(na, t), at(nb, t), at(nb, u), at(na, u)];
      if (b[0]) mesh.triangle([p[0], p[1], p[2]], [n[0], n[1], n[2]]);
      if (a[0]) mesh.triangle([p[0], p[2], p[3]], [n[0], n[2], n[3]]);
    });
  });
  mesh.radius = Math.max(...profile.map(p => p[0]));
  return mesh;
}

function holeLoops(value, path, segments) {
  return list(value ?? [], path, LIMITS.holes).map((item, i) => {
    const at = `${path}[${i}]`, { at: center, size, radius } = record(item, at, ["at", "size", "radius"]);
    const origin = tuple(center, `${at}.at`, 2);
    if (size === undefined) return ring(length(radius, `${at}.radius`), segments, origin);
    const [w, h] = tuple(size, `${at}.size`, 2, length);
    return roundedRect(w, h, corner(radius, `${at}.radius`, w, h), segments, origin);
  });
}
function corner(value, path, w, h) {
  if (!value && (value === undefined || value === 0)) return 0;
  if (length(value, path) * 2 >= Math.min(w, h)) fail(`${path}: must be less than half the shorter side`);
  return value;
}
function profileLoop(value, path, minimum) {
  const points = list(value, path, LIMITS.profile, 3).map((p, i) => tuple(p, `${path}[${i}]`, 2,
    (x, at) => number(x, at, at.endsWith("[0]") ? minimum : -LIMITS.maxLength, LIMITS.maxLength)));
  const distinct = points.filter((p, i) => !same(p, points.at(i-1)));
  const loop = distinct.filter((p, i) => turn(distinct.at(i-1), p, distinct[(i+1) % distinct.length]));
  const n = loop.length;
  if (n < 3 || Math.abs(area(loop)) < LIMITS.minLength**2 || loop.some((p, i) => same(p, loop.at(i-1))) || loop.some((a, i) => loop.some((c, j) =>
    j > i+1 && (j+1) % n !== i && touches(a, loop[i+1], c, loop[(j+1) % n])))) fail(`${path}: expected a simple polygon with area`);
  return loop;
}

function housing(p, path, segments) {
  const [w, h, d] = tuple(p.size, `${path}.size`, 3, length), wall = length(p.wall, `${path}.wall`);
  const floor = p.floor === undefined ? wall : length(p.floor, `${path}.floor`);
  if (wall*2 >= Math.min(w, d) || floor >= h) fail(`${path}: wall and floor leave no cavity`);
  const radius = corner(p.radius, `${path}.radius`, w, d), inset = Math.max(0, radius-wall);
  const outer = roundedRect(w, d, radius, segments), inner = roundedRect(w-2*wall, d-2*wall, inset, segments);
  const low = -h/2, high = h/2, base = low+floor, mesh = new Mesh();
  const sides = { front: [1, 1], back: [1, -1], right: [0, 1], left: [0, -1] };
  const cuts = { front: [], back: [], right: [], left: [], bottom: [] };
  list(p.cutouts ?? [], `${path}.cutouts`, LIMITS.holes).forEach((item, i) => {
    const at = `${path}.cutouts[${i}]`, { side, ...hole } = record(item, at, ["side", "at", "size", "radius"]);
    if (!Object.hasOwn(cuts, side)) fail(`${at}.side: expected ${Object.keys(cuts).join(", ")}`);
    cuts[side].push(oriented(holeLoops([hole], at, segments)[0], false));
  });
  const floorLoops = [inner, ...cuts.bottom];
  checkHoles(inner, cuts.bottom, `${path}.cutouts(bottom)`);
  mesh.face([outer, ...cuts.bottom], q => alongY(q, low), [0, -1, 0]);
  mesh.face(floorLoops, q => alongY(q, base), [0, 1, 0]);
  mesh.face([outer, inner.toReversed()], q => alongY(q, high), [0, 1, 0]);
  for (const loop of cuts.bottom) mesh.wall(loop, low, base, alongY);

  const pierced = Object.entries(sides).filter(([name]) => cuts[name].length);
  // Straight wall spans with cutouts become polygonal faces; all other spans are plain quads.
  const span = (loop, k, sign, half) => (a, b) => a[k] === sign*half && b[k] === sign*half;
  for (const [loop, inside] of [[outer, false], [inner.toReversed(), true]]) {
    const bottom = inside ? base : low;
    const spans = pierced.map(([, [k, sign]]) => span(loop, k, sign, reach(loop, k)));
    mesh.wall(loop, bottom, high, alongY, (a, b) => spans.some(matches => matches(a, b)));
    pierced.forEach(([name, [k, sign]], i) => {
      const j = loop.findIndex((a, n) => spans[i](a, loop[(n+1) % loop.length]));
      const us = [loop[j][1-k], loop[(j+1) % loop.length][1-k]].sort((a, b) => a-b);
      const rect = [[us[0], bottom], [us[1], bottom], [us[1], high], [us[0], high]];
      checkHoles(rect, cuts[name], `${path}.cutouts(${name})`);
      const place = k ? alongZ : alongX;
      mesh.face([rect, ...cuts[name]], q => place(q, loop[j][k]), place([0, 0], inside ? -sign : sign));
      if (inside) for (const cut of cuts[name]) mesh.wall(cut, loop[j][k], sign*reach(outer, k), place);
    });
  }
  return mesh;
}
const reach = (loop, k) => Math.max(...loop.map(p => p[k]));

const SHAPES = {
  box: [["size", "radius", "holes"], (p, path, segments) => {
    const [w, h, d] = tuple(p.size, `${path}.size`, 3, length);
    const outer = roundedRect(w, d, corner(p.radius, `${path}.radius`, w, d), segments);
    const holes = holeLoops(p.holes, `${path}.holes`, segments);
    checkHoles(outer, holes, `${path}.holes`);
    return prism(outer, holes, h, alongY);
  }],
  cylinder: [["radius", "height", "bore"], (p, path, segments) => {
    const r = length(p.radius, `${path}.radius`), h = length(p.height, `${path}.height`) / 2;
    const bore = p.bore === undefined ? 0 : length(p.bore, `${path}.bore`);
    if (bore >= r) fail(`${path}.bore: must be less than radius`);
    return lathe([[bore, -h], [r, -h], [r, h], [bore, h]], segments);
  }],
  cone: [["radius", "tip", "height"], (p, path, segments) => {
    const r = length(p.radius, `${path}.radius`), h = length(p.height, `${path}.height`) / 2;
    const tip = p.tip === undefined ? 0 : length(p.tip, `${path}.tip`);
    return lathe([[0, -h], [r, -h], ...(tip ? [[tip, h]] : []), [0, h]], segments);
  }],
  sphere: [["radius"], (p, path, segments) => {
    const r = length(p.radius, `${path}.radius`), rows = 2*Math.ceil(segments/4); // even, so one ring is the equator
    return lathe(Array.from({ length: rows+1 }, (_, i) => {
      const t = Math.PI*(i/rows - .5);
      return [i % rows ? r*Math.cos(t) : 0, r*Math.sin(t)];
    }), segments);
  }],
  extrude: [["profile", "depth", "holes"], (p, path, segments) => {
    const outer = profileLoop(p.profile, `${path}.profile`, -LIMITS.maxLength), holes = holeLoops(p.holes, `${path}.holes`, segments);
    const depth = length(p.depth, `${path}.depth`);
    checkHoles(outer, holes, `${path}.holes`);
    return prism(outer, holes, depth, alongZ);
  }],
  revolve: [["profile"], (p, path, segments) => lathe(profileLoop(p.profile, `${path}.profile`, 0), segments)],
  gear: [["teeth", "module", "depth", "bore"], (p, path, segments) => {
    const teeth = number(p.teeth, `${path}.teeth`, 6, 120), m = length(p.module, `${path}.module`), depth = length(p.depth, `${path}.depth`);
    if (!Number.isInteger(teeth)) fail(`${path}.teeth: expected an integer`);
    const pitch = m*teeth/2, step = 2*Math.PI/teeth;
    const outer = Array.from({ length: teeth*4 }, (_, i) => {
      const t = (Math.floor(i/4) + [-.32, -.14, .14, .32][i%4])*step, r = i%4 === 0 || i%4 === 3 ? pitch-1.25*m : pitch+m;
      return [r*Math.cos(t), r*Math.sin(t)];
    });
    const holes = p.bore === undefined ? [] : [ring(length(p.bore, `${path}.bore`), segments)];
    checkHoles(outer, holes, `${path}.bore`);
    return prism(outer, holes, depth, alongZ);
  }],
  housing: [["size", "wall", "floor", "radius", "cutouts"], housing],
};
const ROUND = ["cylinder", "cone", "sphere", "revolve"];

function measure({ positions }, radius) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let volume = 0, area = 0;
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(i, i+9);
    area += Math.hypot(...cross([bx-ax, by-ay, bz-az], [cx-ax, cy-ay, cz-az])) / 2;
    volume += (ax*(by*cz-bz*cy) + ay*(bz*cx-bx*cz) + az*(bx*cy-by*cx)) / 6;
  }
  positions.forEach((x, i) => { min[i%3] = Math.min(min[i%3], x); max[i%3] = Math.max(max[i%3], x); });
  // A polygon can be narrower than the circle it stands for, so report the authored radius.
  if (radius) for (const i of [0, 2]) { min[i] = -radius; max[i] = radius; }
  // Mean thickness: at most the smallest dimension, and near the wall of a hollow part.
  return { min, max, size: max.map((x, i) => x-min[i]), volume, thickness: 2*volume/area };
}
// Edges shared by two faces, built once per geometry. `folds` are line pairs. `smooth` packs both
// ends and both face planes of each remaining edge, for outlines that depend on the view.
function meshEdges(geometry) {
  if (geometry.edges) return geometry.edges;
  const { positions } = geometry.mesh, planes = new Map(), folds = [], smooth = [];
  const key = p => p.map(x => Math.abs(x) < 1e-12 ? 0 : Math.fround(x)).join();
  for (let i = 0; i < positions.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(k => positions.slice(i+k, i+k+3)), keys = [a, b, c].map(key);
    const u = b.map((x, k) => x-a[k]), v = c.map((x, k) => x-a[k]), n = cross(u, v), size = Math.hypot(...n);
    if (!size) continue;
    const plane = n.map(x => x/size);
    for (const [p, q, j, k] of [[a, b, 0, 1], [b, c, 1, 2], [c, a, 2, 0]]) {
      const id = keys[j] < keys[k] ? `${keys[j]}/${keys[k]}` : `${keys[k]}/${keys[j]}`, other = planes.get(id);
      if (!other) planes.set(id, plane);
      else if (dot(other, plane) < SMOOTH) folds.push(...p, ...q);
      else smooth.push(...p, ...q, ...other, ...plane);
    }
  }
  return geometry.edges = { folds, smooth: Float64Array.from(smooth), limbs: new Map() };
}
// Curved outlines seen side-on: end facets are thinner than a pixel, too thin to hold a stroke.
// Parts that share a geometry and an orientation share the result.
function limbLines(geometry, toward, lift) {
  const { smooth, limbs } = meshEdges(geometry), key = toward.map(x => Math.round(x*1e9) || 0).join();
  if (limbs.has(key)) return limbs.get(key);
  const [x, y, z] = toward, lines = [], facing = i => smooth[i]*x + smooth[i+1]*y + smooth[i+2]*z > 1e-6;
  for (let i = 0; i < smooth.length; i += 12) if (facing(i+6) !== facing(i+9))
    for (let k = 0; k < 6; k++) lines.push(smooth[i+k] + toward[k%3]*lift);
  const limb = { name: `${geometry.name}:limb:${limbs.size}`, lines };
  limbs.set(key, limb);
  return limb;
}

// ---------- rigid transforms: rows of [rotation | translation] ----------
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const radians = degrees => degrees*Math.PI/180;
const IDENTITY = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]];
// Matches Cracktro3D: T Rz Ry Rx.
function rigid(position, rotation) {
  const [u, p, r] = rotation.map(a => Math.cos(radians(a))), [v, q, s] = rotation.map(a => Math.sin(radians(a)));
  return [[r*p, r*q*v-s*u, r*q*u+s*v, position[0]], [s*p, s*q*v+r*u, s*q*u-r*v, position[1]], [-q, p*v, p*u, position[2]]];
}
const rotate = (m, v) => m.map(row => dot(row, v));
const transform = (m, v) => m.map(row => dot(row, v) + row[3]);
const chain = (a, b) => a.map(row => [0, 1, 2, 3].map(j => row[0]*b[0][j] + row[1]*b[1][j] + row[2]*b[2][j] + (j === 3 ? row[3] : 0)));
function extent(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]); }
  return { min, max };
}
const corners = ({ min, max }) => Array.from({ length: 8 }, (_, i) => [0, 1, 2].map(k => i >> k & 1 ? max[k] : min[k]));

// ---------- views ----------
// Third-angle projection: each side turns the model so that side faces the fixed front camera.
const SIDES = { front: [0, 0, 0], top: [90, 0, 0], right: [0, -90, 0], left: [0, 90, 0], bottom: [-90, 0, 0], back: [0, 180, 0] };
const ISOMETRIC = Math.atan(Math.SQRT1_2)*180/Math.PI;
const VIEW_FIELDS = {
  blueprint: ["sides", "grid", "hidden"], isometric: ["azimuth", "orbit"], perspective: ["azimuth", "elevation", "fov", "orbit"],
};
function viewSpec(value = "isometric") {
  const input = typeof value === "string" ? { mode: value } : value;
  const mode = input?.mode ?? "isometric";
  if (typeof mode !== "string" || !Object.hasOwn(VIEW_FIELDS, mode)) fail("view: expected blueprint, isometric or perspective");
  const v = record(input, "view", ["mode", "fit", "paper", "ink", ...VIEW_FIELDS[mode]]);
  const blueprint = mode === "blueprint";
  const view = { mode, fit: number(v.fit ?? 1.15, "view.fit", 1, 10),
    ink: color(v.ink ?? (blueprint ? "#e8f3ff" : "#6f8aa5"), "view.ink"),
    paper: v.paper === undefined && !blueprint ? undefined : color(v.paper ?? "#123c69", "view.paper") };
  if (blueprint) {
    const sides = list(v.sides ?? ["front", "top", "right"], "view.sides", 6, 1);
    for (const side of sides) if (typeof side !== "string" || !Object.hasOwn(SIDES, side)) fail(`view.sides: expected ${Object.keys(SIDES).join(", ")}`);
    if (new Set(sides).size !== sides.length || (sides.length > 1 && sides[0] !== "front"))
      fail("view.sides: list each side once, starting with front when there are several");
    if (v.grid !== undefined && typeof v.grid !== "boolean") fail("view.grid: expected a boolean");
    return { ...view, sides, grid: v.grid ?? true, hidden: number(v.hidden ?? .45, "view.hidden", 0, 1), azimuth: 0, elevation: 0 };
  }
  const isometric = mode === "isometric";
  view.azimuth = number(v.azimuth ?? (isometric ? 45 : 35), "view.azimuth", -360, 360);
  if (isometric && (view.azimuth-45) % 90) fail("view.azimuth: isometric needs 45, 135, 225 or 315 degrees");
  view.elevation = isometric ? ISOMETRIC : number(v.elevation ?? 25, "view.elevation", -85, 85);
  if (!isometric) view.fov = number(v.fov ?? 35, "view.fov", 5, 100);
  if (v.orbit !== undefined) view.orbit = motion(v.orbit, "view.orbit", 3600);
  return view;
}
// Right, up and toward-camera axes in scene coordinates.
function basis(azimuth, elevation) {
  const a = radians(azimuth), e = radians(elevation);
  const toward = [Math.cos(e)*Math.sin(a), Math.sin(e), Math.cos(e)*Math.cos(a)], right = [Math.cos(a), 0, -Math.sin(a)];
  return [right, cross(toward, right), toward];
}
function bounding(points) {
  const { min, max } = extent(points), middle = min.map((x, i) => (x+max[i])/2);
  return { min, max, middle, radius: points.reduce((r, p) => Math.max(r, Math.hypot(p[0]-middle[0], p[1]-middle[1], p[2]-middle[2])), 0) };
}
// An orbit frames the bounding ball from every angle, so its caller measures `ball` once.
// `slack` is how far a turning part may pass `points`. It moves the camera only when `fit` leaves less room than that.
function frameCamera(points, view, aspect, turnBy, slack, ball) {
  const axes = basis(view.azimuth+turnBy, view.elevation), { fit } = view;
  const local = ball ? points : points.map(p => axes.map(axis => dot(axis, p)));
  const { min, max, middle, radius } = ball ?? bounding(local);
  const target = view.orbit ? middle : [0, 1, 2].map(i => axes.reduce((sum, axis, k) => sum + axis[i]*middle[k], 0));
  const orthographic = view.mode !== "perspective";
  const camera = { target }, room = half => Math.max(fit*half, half+slack);
  let distance = radius*4;
  if (orthographic) {
    const [width, height] = [0, 1].map(i => view.orbit ? radius : (max[i]-min[i])/2);
    Object.assign(camera, { height: 2*Math.max(room(height), room(width)/aspect), near: radius/2, far: radius*12 });
  } else {
    const y = Math.tan(radians(view.fov/2)), x = y*aspect;
    const front = slack + (view.orbit ? radius : max[2]-middle[2]);
    distance = view.orbit ? room(radius)/Math.sin(Math.atan(Math.min(x, y))) : local.reduce((far, p) => {
      const [u, v, z] = p.map((value, i) => value-middle[i]), w = Math.abs(u), h = Math.abs(v);
      return Math.max(far, z + fit*Math.max(w/x, h/y), z+slack + Math.max((w+slack)/x, (h+slack)/y));
    }, -Infinity);
    // A slim part pointing at a wide lens nearly touches it, so the near plane also stays in front of the closest point.
    distance = Math.max(distance, front + radius*.001);
    Object.assign(camera, { near: Math.max(distance-1.5*radius-slack, Math.min(distance*.02, (distance-front)/2)), far: distance+radius*4 });
  }
  camera.position = target.map((x, i) => x + axes[2][i]*distance);
  return camera;
}

// ---------- shader finishes ----------
// Reuse Cracktro3D's generated materials. Strength becomes alpha, so the lit part stays readable underneath.
function readFinish(value, path, base, opacity) {
  const { shader, params = {}, bind = {}, face = "front", strength = .8 } = record(value, path, ["shader", "params", "bind", "face", "strength"]);
  if (typeof face !== "string" || !Object.hasOwn(SIDES, face)) fail(`${path}.face: expected ${Object.keys(SIDES).join(", ")}`);
  if (shader === "surface") fail(`${path}.shader: surface moves vertices, which would falsify the part; use a finish that only colors it`);
  if (typeof shader !== "string") record(shader, `${path}.shader`, ["nodes", "output"]);
  record(params, `${path}.params`);
  const channels = Object.fromEntries(Object.entries(record(bind, `${path}.bind`)).map(([key, name]) => [key, signal(name, `${path}.bind.${key}`)]));
  try {
    const source = typeof shader === "string" ? preset(shader, params, true) : { graph: shader, params };
    if (Object.hasOwn(source.params, "background") && !Object.hasOwn(params, "background")) source.params.background = base;
    compileGraph(source, true);
    for (const key of Object.keys(channels))
      if (!Object.hasOwn(source.params, key) || typeof source.params[key] !== "number") throw new Error(`bind.${key}: expected a float parameter`);
    const { nodes, output } = source.graph, painted = nodes[output];
    if (!painted) throw new Error("output: expected a node");
    for (const key of [...Object.keys(nodes), ...Object.keys(source.params)]) if (key.startsWith("cad_")) throw new Error(`${key}: reserved name`);
    // A translucent part fades its finish too: a constant strength folds the opacity in, a signal needs a node.
    const fades = typeof strength === "string" && opacity < 1, alpha = fades ? "cad_fade" : "$cad_strength";
    const graph = painted.op === "opacity"
      ? { nodes: { ...nodes, cad_alpha: { op: "multiply", inputs: [painted.inputs[1], alpha] },
        cad_output: { op: "opacity", inputs: [painted.inputs[0], "cad_alpha"] } }, output: "cad_output" }
      : { nodes: { ...nodes, cad_output: { op: "opacity", inputs: [output, alpha] } }, output: "cad_output" };
    if (fades) graph.nodes.cad_fade = { op: "multiply", inputs: ["$cad_strength", opacity] };
    if (painted.op === "opacity") delete graph.nodes[output];
    const effect = { shader: graph, params: { ...source.params, cad_strength: 1 }, bind: { ...channels } };
    if (typeof strength === "string") effect.bind.cad_strength = signal(strength, "strength");
    else effect.params.cad_strength = number(strength, "strength", 0, 1)*opacity;
    compileGraph({ graph, params: effect.params }, true);
    return { face, effect, checks: source.validate ? Object.entries(channels).map(([key, name]) => [key, name, source.validate]) : [] };
  } catch (error) { return fail(`${path}: ${error.message.replace(/^CracktroCAD: /, "")}`); }
}
// Generated materials read UV from local XY, so the skin is a unit box turned toward its face.
function skin({ mesh, min, size }, face, lift) {
  const turn = rigid([0, 0, 0], SIDES[face]), middle = min.map((x, i) => x+size[i]/2), scale = rotate(turn, size).map(Math.abs), positions = [];
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const p = rotate(turn, middle.map((x, k) => mesh.positions[i+k]-x + mesh.normals[i+k]*lift));
    positions.push(...p.map((x, k) => x/scale[k]));
  }
  return { geometry: { positions }, position: middle, rotation: SIDES[face].map(x => -radians(x)), scale };
}

// ---------- compiler ----------
const PART = ["id", "shape", "color", "opacity", "finish", "position", "rotation", "explode", "bind", "parts"];
function readParts(spec, segments, explosion) {
  const nodes = [], ids = new Set(), geometries = new Map();
  let vertices = 0;
  function visit(value, path, parent, depth) {
    if (depth > LIMITS.depth) fail(`${path}: nested deeper than ${LIMITS.depth}`);
    if (nodes.length >= LIMITS.parts) fail(`parts: more than ${LIMITS.parts}`);
    const shape = value?.shape;
    if (shape !== undefined && (typeof shape !== "string" || !Object.hasOwn(SHAPES, shape))) fail(`${path}.shape: expected ${Object.keys(SHAPES).join(", ")}`);
    const [fields, build] = shape ? SHAPES[shape] : [[]];
    const p = record(value, path, [...PART, ...fields]);
    if (typeof p.id !== "string" || !/^[A-Za-z][\w-]*$/.test(p.id)) fail(`${path}.id: expected a letter, then letters, digits, _ or -`);
    if (ids.has(p.id)) fail(`${path}.id: duplicate ${p.id}`);
    ids.add(p.id);
    const node = { id: p.id, shape, parent, position: tuple(p.position ?? [0, 0, 0], `${p.id}.position`, 3),
      rotation: tuple(p.rotation ?? [0, 0, 0], `${p.id}.rotation`, 3, (x, at) => number(x, at, -3600, 3600)), motions: [], children: [], dimensions: [] };
    if (p.explode !== undefined) node.explode = tuple(p.explode, `${p.id}.explode`, 3);
    for (const [key, binding] of Object.entries(record(p.bind ?? {}, `${p.id}.bind`,
      ["visible", "explosion", ...AXES.flatMap(a => [`position.${a}`, `rotation.${a}`])]))) {
      const at = `${p.id}.bind.${key}`, [field, axis] = key.split(".");
      if (key === "visible") node.visible = signal(binding, at);
      else if (key === "explosion") {
        if (!node.explode) fail(`${at}: needs explode`);
        node.explosion = motion(binding, at, 10);
      } else node.motions.push({ field, index: AXES.indexOf(axis), ...motion(binding, at, field === "rotation" ? 3600 : LIMITS.maxLength) });
    }
    if (node.explode) node.explosion ??= explosion;
    if (shape) {
      node.color = color(p.color ?? "#9fb8cc", `${p.id}.color`);
      node.opacity = number(p.opacity ?? 1, `${p.id}.opacity`, .05, 1);
      const key = JSON.stringify([shape, Object.fromEntries(fields.map(f => [f, p[f]]))]);
      let geometry = geometries.get(key);
      if (!geometry) {
        const { radius, ...mesh } = build(p, p.id, segments);
        geometry = { ...measure(mesh, radius), mesh, name: `cad:${geometries.size}` };
        vertices += mesh.positions.length/3;
        if (vertices > LIMITS.vertices) fail(`parts: more than ${LIMITS.vertices} vertices; lower segments or simplify parts`);
        geometries.set(key, geometry);
      }
      node.geometry = geometry;
      if (p.finish !== undefined) {
        node.finish = readFinish(p.finish, `${p.id}.finish`, node.color, node.opacity);
        vertices += geometry.mesh.positions.length/3;
        if (vertices > LIMITS.vertices) fail(`parts: more than ${LIMITS.vertices} vertices including finishes`);
      }
    } else if (p.parts === undefined) fail(`${p.id}: needs a shape or parts`);
    else if ([p.color, p.opacity, p.finish].some(x => x !== undefined)) fail(`${p.id}: color, opacity and finish need a shape`);
    nodes.push(node);
    (parent?.children ?? roots).push(node);
    list(p.parts ?? [], `${p.id}.parts`, LIMITS.parts).forEach((child, i) => visit(child, `${p.id}.parts[${i}]`, node, depth+1));
  }
  const roots = [];
  list(spec.parts, "parts", LIMITS.parts, 1).forEach((part, i) => visit(part, `parts[${i}]`, undefined, 1));
  if (!geometries.size) fail("parts: need at least one shape");
  return { nodes, roots, geometries: [...geometries.values()] };
}

// A part's transform in its parent. Without signal values, the authored pose.
function place(node, values) {
  const position = [...node.position], rotation = [...node.rotation], { explode, explosion } = node;
  if (values) for (const m of node.motions) (m.field === "position" ? position : rotation)[m.index] = ramp(m, values.get(m.signal));
  const amount = typeof explosion === "number" ? explosion : values && explosion ? ramp(explosion, values.get(explosion.signal)) : 0;
  if (explode) explode.forEach((x, i) => { position[i] += x*amount; });
  return rigid(position, rotation);
}
const lineage = node => node ? [...lineage(node.parent), node] : [];
const motionsOf = node => typeof node.explosion === "object" ? [...node.motions, node.explosion] : node.motions;

// Everywhere a part goes while each signal it depends on runs from 0 to 1, independently of the others.
// Returns a function from local points to world `points` that bound that travel to within `slack`.
function travel(node, budget) {
  const path = lineage(node), signals = new Map(), first = path.findIndex(n => motionsOf(n).length);
  const at = values => path.reduce((world, n) => chain(world, place(n, values)), IDENTITY);
  const through = (poses, slack) => points => ({ points: poses.flatMap(world => points.map(p => transform(world, p))), slack: slack(points) });
  if (first < 0) return through([at()], () => 0);
  // How far a part's origin gets from a point in its parent.
  const reach = (n, from) => {
    const amounts = typeof n.explosion === "object" ? [0, n.explosion.from, n.explosion.to] : [n.explosion ?? 0];
    return Math.hypot(...from.map((origin, i) => Math.max(...[n.position[i], ...n.motions.filter(m => m.field === "position" && m.index === i)
      .flatMap(m => [m.from, m.to])].map(x => Math.abs(x-origin))) + Math.max(...amounts.map(x => Math.abs(x*(n.explode?.[i] ?? 0))))));
  };
  const arm = i => path.slice(i+1).reduce((sum, n) => sum + reach(n, [0, 0, 0]), 0), size = points => Math.max(...points.map(p => Math.hypot(...p)));
  path.forEach((n, i) => {
    for (const m of motionsOf(n)) {
      const s = signals.get(m.signal) ?? { turn: 0, slide: 0, arm: 0, motions: 0 }, amount = Math.abs(m.to-m.from);
      if (m.field === "rotation") {
        if (!s.turn) s.arm = arm(i);
        s.turn += amount;
      } else s.slide += m.field ? amount : amount*Math.hypot(...n.explode);
      s.motions++;
      signals.set(m.signal, s);
    }
  });
  for (const step of [10, 20, 30]) {
    // Slides are straight, so their ends suffice. Turns need steps, but a lone turn repeats after 360 degrees.
    // Between two steps an arc bulges past its chord by at most step^2/8 times its largest acceleration.
    let bend = 0, drift = 0;
    const stops = [...signals].map(([name, { turn, slide, arm, motions }]) => {
      const span = motions === 1 && turn > 360 ? 360/turn : 1, n = Math.max(1, Math.ceil(turn*span/step)), angle = radians(turn*span/n);
      bend += angle**2/8;
      drift += angle**2/8*arm + angle*slide*span/n/4;
      return [name, Array.from({ length: n+1 }, (_, i) => span*i/n)];
    });
    if (stops.reduce((product, [, values]) => product*values.length, 1) > budget) continue;
    const poses = stops.reduce((all, [name, values]) => all.flatMap(pose => values.map(t => [...pose, [name, t]])), [[]]);
    return through([at(), ...poses.map(pose => at(new Map(pose)))], points => bend*size(points) + drift);
  }
  // Too many independent joints to sample, so use a ball around the first one.
  const joint = path[first], center = transform(path.slice(0, first).reduce((world, n) => chain(world, place(n)), IDENTITY), joint.position);
  return points => {
    const radius = reach(joint, joint.position) + arm(first) + size(points);
    return { points: BALL.map(v => v.map((x, i) => center[i] + x*radius)), slack: 0 };
  };
}
// 26 directions, pushed out until their hull contains the unit ball.
const BALL = [-1, 0, 1].flatMap(x => [-1, 0, 1].flatMap(y => [-1, 0, 1].map(z => [x, y, z]))).filter(v => v.some(Boolean))
  .map(v => v.map(x => 1.13*x/Math.hypot(...v)));

function readDimensions(spec, { nodes }, sheets, view, units, world, scale) {
  const axes = basis(view.azimuth, view.elevation);
  return list(spec ?? [], "dimensions", LIMITS.dimensions).map((item, index) => {
    const path = `dimensions[${index}]`, d = record(item, path, ["part", "axis", "offset", "side"]);
    const node = nodes.find(n => n.id === d.part), k = AXES.indexOf(d.axis);
    if (!node?.geometry) fail(`${path}.part: expected the id of a part with a shape`);
    if (k < 0) fail(`${path}.axis: expected x, y or z`);
    if (d.side !== undefined && !sheets.some(s => s.side === d.side)) fail(`${path}.side: not shown in this view`);
    const offset = d.offset === undefined ? .1*scale : length(d.offset, `${path}.offset`);
    const seen = sheet => [0, 1, 2].map(i => {
      const v = rotate(sheet.turn, rotate(world.get(node), [+(i === 0), +(i === 1), +(i === 2)]));
      return axes.map(axis => dot(axis, v));
    });
    const sheet = sheets.find(s => (!d.side || s.side === d.side) && Math.hypot(...seen(s)[k].slice(0, 2)) > .3);
    if (!sheet) fail(`${path}: ${d.part} ${d.axis} points at the camera; choose another side or view`);
    const projected = seen(sheet), along = projected[k], { min, max, size } = node.geometry;
    // Offset across the measured edge on screen, preferring below and right of the part.
    const [away, sign] = [0, 1, 2].filter(i => i !== k).flatMap(i => [[i, 1], [i, -1]]).map(([i, s]) => {
      const q = projected[i];
      return [i, s, Math.abs(along[0]*q[1]-along[1]*q[0]) + .1*s*(q[0]-q[1])];
    }).reduce((best, item) => item[2] > best[2] + 1e-9 ? item : best);
    // Start from the edge that is outermost in that direction, or nearest the camera when both coincide.
    const near = 3-k-away, at = [0, 0, 0], across = v => along[0]*v[1]-along[1]*v[0];
    const outward = across(projected[near])*Math.sign(across(projected[away])*sign);
    at[near] = (Math.abs(outward) > 1e-6 ? outward : projected[near][2]) < 0 ? min[near] : max[near];
    const point = (u, v) => {
      const p = [...at];
      p[k] = u;
      p[away] = (sign > 0 ? max : min)[away] + sign*v;
      return p;
    };
    const arrow = Math.min(size[k]/4, offset*.3), a = min[k], b = max[k], lines = [];
    for (const [end, inward] of [[a, arrow], [b, -arrow]]) {
      lines.push(...point(end, offset*.15), ...point(end, offset*1.15));
      for (const spread of [-.35, .35]) lines.push(...point(end, offset), ...point(end+inward, offset+spread*arrow));
    }
    lines.push(...point(a, offset), ...point(b, offset));
    const round = ROUND.includes(node.shape) && (k !== 1 || node.shape === "sphere");
    const dimension = { id: `${sheet.prefix}${node.id}/${d.axis}${index}`, node, sheet, lines,
      // Paper masks the line behind the number. Without it, set the number beyond the line.
      at: point((a+b)/2, offset*(view.paper ? 1 : 1.7)), points: [a, b].map(end => point(end, offset*(view.paper ? 1.3 : 1.9))), value: size[k],
      text: `${round ? "Ø " : ""}${Number(size[k].toPrecision(6))} ${units}` };
    node.dimensions.push(dimension);
    return dimension;
  });
}

// Region marks surround a part. Link marks join two parts. A callout points at one spot.
const REGIONS = ["box", "circle", "bracket", "cross", "check"], LINKS = ["arrow", "connector", "comparison", "measurement"];
function readAnnotations(spec, { nodes }, sheets, view, units) {
  return list(spec ?? [], "annotations", LIMITS.annotations).map((item, index) => {
    const path = `annotations[${index}]`, kind = item?.kind;
    if (![...REGIONS, ...LINKS, "callout"].includes(kind)) fail(`${path}.kind: expected ${["callout", ...LINKS, ...REGIONS].join(", ")}`);
    const a = record(item, path, ["kind", "part", "text", "side", "progress", "brush", "color",
      ...(REGIONS.includes(kind) ? [] : ["at"]), ...(LINKS.includes(kind) ? ["to", "toAt"] : []), ...(kind === "callout" ? ["offset"] : [])]);
    const find = (id, at) => nodes.find(n => n.id === id) ?? fail(`${at}: expected a part id`);
    const node = find(a.part, `${path}.part`), to = LINKS.includes(kind) ? find(a.to, `${path}.to`) : undefined;
    if (REGIONS.includes(kind) && !node.geometry) fail(`${path}.part: ${kind} needs a part with a shape`);
    if (a.text !== undefined && (typeof a.text !== "string" || !a.text.trim() || a.text.length > 160)) fail(`${path}.text: expected 1 to 160 characters`);
    if (kind === "callout" && !a.text) fail(`${path}.text: a callout needs text`);
    const sheet = a.side === undefined ? sheets[0] : sheets.find(s => s.side === a.side) ?? fail(`${path}.side: not shown in this view`);
    if (a.brush !== undefined && (typeof a.brush !== "string" || !Object.hasOwn(brushes, a.brush))) fail(`${path}.brush: expected ${Object.keys(brushes).join(", ")}`);
    return { id: `cad:note:${index}`, kind, node: sheet.prefix+node.id, to: to && sheet.prefix+to.id, text: a.text, units,
      at: tuple(a.at ?? [0, 0, 0], `${path}.at`, 3), toAt: tuple(a.toAt ?? [0, 0, 0], `${path}.toAt`, 3),
      ...(REGIONS.includes(kind) && { corners: corners(node.geometry) }),
      ...(kind === "callout" && { offset: tuple(a.offset ?? [60, -60], `${path}.offset`, 2, (x, at) => number(x, at, -2000, 2000)) }),
      progress: typeof a.progress === "number" || a.progress === undefined ? number(a.progress ?? 1, `${path}.progress`, 0, 1) : motion(a.progress, `${path}.progress`, 1),
      brush: a.brush ?? "pen", color: a.color === undefined ? (view.paper ? view.ink : "currentColor") : color(a.color, `${path}.color`) };
  });
}

function layoutSheets(sheets) {
  const by = Object.fromEntries(sheets.map(s => [s.side, s])), { front } = by;
  if (sheets.length < 2) return;
  const span = Math.max(...sheets.flatMap(({ min, max }) => [max[0]-min[0], max[1]-min[1]])), gap = span*.12;
  if (by.top) by.top.offset[1] = front.max[1]+gap-by.top.min[1];
  if (by.bottom) by.bottom.offset[1] = front.min[1]-gap-by.bottom.max[1];
  if (by.right) by.right.offset[0] = front.max[0]+gap-by.right.min[0];
  if (by.left) by.left.offset[0] = front.min[0]-gap-by.left.max[0];
  if (by.back) by.back.offset[0] = (by.right ? by.right.offset[0]+by.right.max[0] : front.max[0])+gap-by.back.min[0];
}

function gridLines(points) {
  const { min, max } = extent(points), size = Math.max(max[0]-min[0], max[1]-min[1]);
  const power = 10**Math.floor(Math.log10(size/12)), step = power*[1, 2, 5, 10].find(n => n*power >= size/12);
  const z = min[2]-size, lines = [], range = i => {
    const middle = (min[i]+max[i])/2;
    return [Math.floor((middle-3*size)/step), Math.ceil((middle+3*size)/step)];
  };
  const [x, y] = [range(0), range(1)];
  for (let i = x[0]; i <= x[1]; i++) lines.push(i*step, y[0]*step, z, i*step, y[1]*step, z);
  for (let i = y[0]; i <= y[1]; i++) lines.push(x[0]*step, i*step, z, x[1]*step, i*step, z);
  return lines;
}

export function compile(spec, options = {}) {
  requireData(spec, "spec");
  const { units = "mm", segments = 48, ...rest } = record(spec, "spec", ["units", "segments", "view", "parts", "explosion", "dimensions", "annotations"]);
  if (!["mm", "cm", "m", "in"].includes(units)) fail("units: expected mm, cm, m or in");
  if (!Number.isInteger(number(segments, "segments", 12, 128))) fail("segments: expected an integer");
  const view = viewSpec(rest.view), blueprint = view.mode === "blueprint";
  const explosion = typeof rest.explosion === "number" || rest.explosion === undefined ? number(rest.explosion ?? 0, "explosion", 0, 10)
    : motion(rest.explosion, "explosion", 10);
  const model = readParts(rest, segments, explosion), { nodes, roots, geometries } = model;
  if (rest.explosion !== undefined && !nodes.some(n => n.explode)) fail("explosion: no part has explode");

  const authored = new Map(), solids = nodes.filter(n => n.geometry);
  for (const n of nodes) authored.set(n, chain(n.parent ? authored.get(n.parent) : IDENTITY, place(n)));
  const box = extent(solids.flatMap(n => corners(n.geometry).map(p => transform(authored.get(n), p))));
  const scale = Math.max(...box.max.map((x, i) => x-box.min[i]));
  const sheets = (blueprint ? view.sides : [undefined]).map((side, i) => ({
    side, prefix: i ? `${side}:` : "", turn: side ? rigid([0, 0, 0], SIDES[side]) : IDENTITY, offset: [0, 0, 0] }));
  const dimensions = readDimensions(rest.dimensions, model, sheets, view, units, authored, scale);
  const annotations = readAnnotations(rest.annotations, model, sheets, view, units);

  // Reserve room for every signal between 0 and 1, so parts stay in frame without moving the camera.
  const travels = solids.map(n => travel(n, Math.min(2048, 32768/solids.length)));
  let slack = 0;
  for (const sheet of sheets) {
    const points = solids.flatMap((n, i) => {
      const swept = travels[i]([...corners(n.geometry), ...n.dimensions.filter(d => d.sheet === sheet).flatMap(d => d.points)]);
      slack = Math.max(slack, swept.slack);
      return swept.points.map(p => rotate(sheet.turn, p));
    });
    Object.assign(sheet, extent(points));
    // A sheet faces the camera squarely, so its extent frames it.
    sheet.points = blueprint ? corners(sheet) : points;
  }
  layoutSheets(sheets);
  const points = sheets.flatMap(s => s.points.map(p => p.map((x, i) => x+s.offset[i])));
  const reach = extent(points);
  if ([...reach.min, ...reach.max].some(x => Math.abs(x) > LIMITS.maxLength*10)) fail("parts: assembled model is too large");

  const materials = { "cad:line": { program: "unlit", color: view.ink, depth: false } };
  const shapes = {}, layers = new Map(), motions = [], sources = new Map(), shaders = new Map(), checks = [];
  for (const g of geometries) shapes[g.name] = g.mesh;
  const drawing = { brush: "ink", hatch: "none", density: 48/scale, angle: 35 };
  function surface(node) {
    const translucent = !blueprint && node.opacity < 1;
    const name = blueprint ? "cad:blueprint" : translucent ? `cad:clear:${node.opacity}` : `cad:${node.color}`;
    materials[name] ??= blueprint ? { illustration: { ...drawing, mode: 1, hidden: view.hidden, silhouette: 3, crease: 1.6, paper: view.paper, stroke: view.ink } }
      : translucent ? { opacity: node.opacity }
      : { color: node.color, illustration: { ...drawing, mode: 1.45, silhouette: 2.5, crease: 1.6, paper: node.color, stroke: "#10202e" } };
    return { name, translucent };
  }
  const programs = new Map();
  // Follow thin parts closely, but keep the skin off the surface in the depth buffer (under .1 px at 1080p).
  const lift = ({ thickness }) => Math.max(Math.min(scale*.0015, thickness*.05), scale*5e-5);
  function paint(node) {
    const { face, effect } = node.finish, key = JSON.stringify(effect);
    if (!programs.has(key)) {
      if (programs.size >= LIMITS.finishes) fail(`parts: more than ${LIMITS.finishes} different finishes`);
      const name = `cad:finish:${programs.size}`;
      programs.set(key, name);
      shaders.set(name, effect);
      materials[name] = { program: name, blend: true };
      checks.push(...node.finish.checks);
    }
    const geometry = `${node.geometry.name}:${face}`, { geometry: mesh, ...placed } = skin(node.geometry, face, lift(node.geometry));
    shapes[geometry] ??= mesh;
    return { ...placed, geometry, material: programs.get(key), ambient: false };
  }
  const turns = node => !!node && (node.motions.some(m => m.field === "rotation") || turns(node.parent));
  function object(node, sheet) {
    const id = sheet.prefix + node.id, item = { id, position: node.position, rotation: node.rotation.map(radians), children: [] };
    sources.set(id, node);
    for (const m of node.motions) motions.push({ id, ...m });
    if (node.visible) motions.push({ id, field: "visible", signal: node.visible, from: 0, to: 1 });
    if (node.explode) {
      item.explode = node.explode;
      motions.push({ id, field: "explosion", ...(typeof node.explosion === "number" ? { base: node.explosion } : node.explosion) });
    }
    if (node.geometry) {
      const { name, translucent } = surface(node);
      Object.assign(item, { geometry: node.geometry.name, material: name, color: node.color });
      layers.set(id, translucent ? 2 : 1);
      if (blueprint && !turns(node)) {
        const toward = chain(sheet.turn, authored.get(node))[2];
        // Lift the outline just off its surface, or equal depths would hide it.
        const { name: limb, lines } = limbLines(node.geometry, toward, scale*.002);
        if (lines.length) {
          shapes[limb] ??= { mode: "lines", positions: lines };
          item.children.push({ id: `${id}/limb`, geometry: limb, material: "unlit", color: view.ink, ambient: false });
          layers.set(`${id}/limb`, 1);
        }
      }
      if (node.finish && !blueprint) {
        item.children.push({ id: `${id}/finish`, ...paint(node) });
        layers.set(`${id}/finish`, translucent ? 2.5 : 1.5);
      }
      if (translucent) {
        // Translucent parts cannot use the opaque illustration material, so outline their folds.
        const edges = `${node.geometry.name}:edges`, lines = meshEdges(node.geometry).folds;
        if (lines.length) {
          shapes[edges] ??= { mode: "lines", positions: lines };
          item.children.push({ id: `${id}/edges`, geometry: edges, material: "unlit", color: node.color, ambient: false });
          layers.set(`${id}/edges`, 1);
        }
      }
    }
    for (const d of node.dimensions) if (d.sheet === sheet) {
      shapes[d.id] = { mode: "lines", positions: d.lines };
      item.children.push({ id: d.id, geometry: d.id, material: "cad:line", ambient: false });
      layers.set(d.id, 3);
    }
    item.children.push(...node.children.map(child => object(child, sheet)));
    return item;
  }
  const objects = blueprint ? sheets.map(sheet => ({ id: `view:${sheet.side}`, ambient: false, position: sheet.offset,
    rotation: SIDES[sheet.side].map(radians), children: roots.map(node => object(node, sheet)) }))
    : roots.map(node => object(node, sheets[0]));
  if (blueprint && view.grid) {
    materials["cad:grid"] = { program: "unlit", color: view.ink, opacity: .14 };
    shapes["cad:grid"] = { mode: "lines", positions: gridLines(points) };
    objects.unshift({ id: "view:grid", geometry: "cad:grid", material: "cad:grid", ambient: false });
    layers.set("view:grid", 0);
  }

  const renderers = new WeakMap();
  const ball = view.orbit && bounding(points), cameraAt = (aspect, angle) => frameCamera(points, view, aspect, angle, slack, ball);
  const turnAt = frame => view.orbit ? ramp(view.orbit, frame?.values?.[view.orbit.signal] ?? 0) : 0;
  const base = new Map(motions.map(m => [m, m.base ?? (m.field === "visible" ? 1 : m.field === "explosion" ? 0 : sources.get(m.id)[m.field][m.index])]));
  let framed, framedAspect, framedAngle;
  function update(scene, frame, snapshot) {
    for (const m of motions) {
      const node = scene.nodes.get(m.id), input = frame?.values?.[m.signal];
      if (input !== undefined && !Number.isFinite(input)) fail(`non-finite graph output ${m.signal}`);
      const value = input === undefined ? base.get(m) : ramp(m, input);
      if (m.field === "position") node.position[m.index] = value;
      else if (m.field === "rotation") node.rotation[m.index] = radians(value);
      else node[m.field] = value;
    }
    for (const [key, name, validate] of checks) {
      const input = frame?.values?.[name];
      if (input !== undefined) validate(key, input);
    }
    const renderer = renderers.get(scene), aspect = renderer ? renderer.width/renderer.height : 16/9, angle = turnAt(frame);
    if (!Number.isFinite(angle)) fail(`non-finite graph output ${view.orbit.signal}`);
    if (!framed || aspect !== framedAspect || angle !== framedAngle) {
      framed = cameraAt(aspect, angle);
      framedAspect = aspect;
      framedAngle = angle;
    }
    const { position, target, ...lens } = framed;
    scene.camera.position.set(position);
    scene.camera.target.set(target);
    Object.assign(scene.camera, lens);
    options.update?.(scene, frame, snapshot);
  }
  const paper = view.paper?.slice(1).match(/../g).map(x => parseInt(x, 16)/255);
  const sheetPass = {
    setup(ctx) {
      renderers.set(ctx.scene, ctx);
      // Translucent shells follow the opaque parts inside them; dimension lines stay on top.
      ctx.drawList.sort((a, b) => layers.get(a.node.id) - layers.get(b.node.id));
    },
    before({ gl }) {
      if (!paper) return;
      gl.clearColor(...paper, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
  };
  const { pass, passes, shaders: programsBeside, ...native } = options;
  for (const [name, effect] of programsBeside ?? []) {
    if (shaders.has(name)) fail(`options.shaders: ${name} is reserved`);
    shaders.set(name, effect);
  }
  if (pass && passes) fail("options: provide pass or passes");
  const orthographic = view.mode !== "perspective";
  const labels = dimensions.map(d => ({ id: d.id, node: d.sheet.prefix + d.node.id, at: d.at, text: d.text, value: d.value }));
  return {
    scene: { camera: { type: orthographic ? "orthographic" : "perspective", ...(view.fov && { fov: view.fov }), ...cameraAt(16/9, turnAt()) },
      light: orthographic && !blueprint ? [.35, .9, .6] : [.4, .85, .55], geometries: shapes, materials, objects },
    options: { ...native, ...(shaders.size && { shaders }), update,
      passes: [sheetPass, ...(labels.length || annotations.length ? [overlayPass(labels, annotations, view)] : []), ...(passes ?? (pass ? [pass] : []))] },
    labels,
    annotations,
    measurements: { units, bounds: box, parts: Object.fromEntries(nodes.filter(n => n.geometry)
      .map(n => [n.id, { size: n.geometry.size, volume: n.geometry.volume }])) },
  };
}

// CracktroSketch draws each mark over projected anchors. The renderer's applied frame is its only clock.
function drawNote(svg, note, ctx) {
  const { id, kind, node, to, text, units, at, toAt, offset, corners: region, progress, brush, color } = note;
  const target = () => {
    if (!region) return ctx.anchor(node, at);
    const points = region.map(p => ctx.anchor(node, p));
    if (points.includes(null)) return null;
    const [x, y] = [0, 1].map(i => Math.min(...points.map(p => p[i]))), [right, bottom] = [0, 1].map(i => Math.max(...points.map(p => p[i])));
    return { x, y, width: right-x, height: bottom-y };
  };
  const place = (name, p) => {
    const m = ctx.scene.nodes.get(name).world;
    return [0, 1, 2].map(i => m[i]*p[0] + m[4+i]*p[1] + m[8+i]*p[2] + m[12+i]);
  };
  return annotate(svg, { id, kind, target, brush, color, fontSize: 22, seed: id,
    ...(to && { to: () => ctx.anchor(to, toAt) }),
    ...(offset && { to: () => ctx.anchor(node, at)?.map((x, i) => x+offset[i]) ?? null }),
    text: kind !== "measurement" ? text : () => {
      const b = place(to, toAt), distance = Math.hypot(...place(node, at).map((x, i) => x-b[i]));
      return `${text ? `${text} ` : ""}${Number(distance.toPrecision(4))} ${units}`;
    },
    progress: typeof progress === "number" ? progress : frame => {
      const input = frame?.values?.[progress.signal];
      return input === undefined ? 1 : ramp(progress, input);
    } });
}

// Dimension text and sketch marks sit over the canvas in one renderer pass, so any Cracktro3D host shows them.
function overlayPass(labels, annotations, { ink, paper }) {
  let layer, observer, spans, notes = [];
  return {
    setup(ctx) {
      const host = ctx.canvas.parentElement;
      layer = document.createElement("div");
      layer.dataset.cad = "overlay";
      layer.style.cssText = "position:absolute;inset:0;pointer-events:none";
      if (annotations.length) {
        // Without a viewBox, SVG units are the CSS pixels that Cracktro3D anchors use.
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible;font-weight:600;paint-order:stroke;stroke-width:6px";
        svg.style.stroke = paper ?? "var(--gh-canvas, var(--surface, transparent))";
        layer.append(svg);
        notes = annotations.map(note => drawNote(svg, note, ctx));
      }
      spans = labels.map(({ text }) => {
        const el = document.createElement("span");
        el.textContent = text;
        el.style.cssText = "position:absolute;left:0;top:0;padding:.1em .35em;white-space:nowrap;font:600 max(20px,.7em)/1.2 var(--mono,monospace)";
        if (paper) Object.assign(el.style, { color: ink, background: paper });
        layer.append(el);
        return el;
      });
      // Loose numbers must disappear with the drawing, including in forced colors.
      const sync = () => { layer.hidden = !host.hasAttribute("data-rendered"); };
      sync();
      observer = new MutationObserver(sync);
      observer.observe(host, { attributeFilter: ["data-rendered"] });
      host.append(layer);
    },
    after(ctx) {
      labels.forEach(({ node, at }, i) => {
        const point = ctx.anchor(node, at), el = spans[i];
        el.hidden = !point;
        if (point) el.style.transform = `translate(${point[0]}px,${point[1]}px) translate(-50%,-50%)`;
      });
      for (const note of notes) note.render(ctx.frame);
    },
    dispose() {
      observer?.disconnect();
      for (const note of notes.splice(0)) note.destroy();
      layer?.remove();
    },
  };
}

export function slide(host, spec, options = {}) {
  const { scene, options: native } = compile(spec, options);
  return slide3D(host, scene, native);
}

const CracktroCAD = Object.freeze({ compile, slide, LIMITS });
if (typeof window !== "undefined") window.CracktroCAD = CracktroCAD;
