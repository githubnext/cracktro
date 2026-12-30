// Exact memberships, intersection closures and small circular arrangements. See visualizations/sets.md.
/** @import CracktroSets from "./viz-sets.js" */
import V from "./viz.js";

const engine = (() => {
  "use strict";

  function compare(a, b) {
    if (typeof a !== typeof b) return typeof a === "number" ? -1 : 1;
    return a === b ? 0 : a < b ? -1 : 1;
  }

  function string(value, name) {
    if (typeof value !== "string" || !value.trim() || value.length > 128)
      throw new TypeError(`${name} must be a nonblank string of at most 128 characters`);
    return value;
  }

  // Keep membership masks internal: public keys use sorted IDs, never row numbers.
  function collect(input) {
    if (!Array.isArray(input)) throw new TypeError("sets must be an array");
    V.integer(input.length, "number of sets", 1, 24);
    const sets = [], members = new Map(), groups = new Map();
    let entries = 0;
    for (const row of input) {
      const id = string(row?.id, "set id");
      if (sets.some(s => s.id === id)) throw new RangeError(`Duplicate set id: ${id}`);
      const label = row.label === undefined ? id : string(row.label, "set label");
      if (!Array.isArray(row.members)) throw new TypeError(`${id}: members must be an array`);
      entries += row.members.length;
      if (entries > 50000) throw new RangeError("At most 50000 input memberships");
      const bit = 1 << sets.length;
      let size = 0;
      for (const member of row.members) {
        if (!Number.isSafeInteger(member)) string(member, "member ID (or use a safe integer)");
        const mask = members.get(member) || 0;
        if (!(mask & bit)) size++;
        members.set(member, mask | bit);
      }
      sets.push({ id, label, size });
    }
    for (const [member, mask] of members) {
      if (!groups.has(mask)) groups.set(mask, []);
      groups.get(mask).push(member);
    }
    return { sets, members, groups };
  }

  function ids(sets, mask) {
    return sets.filter((_, i) => mask & (1 << i)).map(s => s.id).sort();
  }
  function names(sets, keys) {
    return keys.map(id => sets.find(s => s.id === id).label).join(" & ");
  }
  const MODES = ["exact", "inclusive"];
  const SORTS = ["count", "degree", "deviation", "sets", "attribute"];
  const BY = ["degree", "set"];
  const ACCENT = "#e69f00";
  // Inclusive closures are bounded: the closure system can grow exponentially in the number of sets.
  const MAX_CLOSURES = 4096, MAX_INCLUSIVE_ENTRIES = 250000;

  function choice(value, allowed, name, fallback) {
    if (value === undefined) return fallback;
    if (!allowed.includes(value)) throw new RangeError(`${name} must be one of ${allowed.join(", ")}`);
    return value;
  }

  function checkAttributes(attributes) {
    if (attributes === undefined) return;
    if (!attributes || typeof attributes !== "object" || Array.isArray(attributes))
      throw new TypeError("attributes must be an object keyed by String(member)");
    for (const [key, value] of Object.entries(attributes))
      if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(`attributes.${key} must be a finite number`);
  }

  // Linear interpolation between order statistics (R type 7).
  function quantile(sorted, p) {
    const at = (sorted.length - 1) * p, lo = Math.floor(at);
    return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (at - lo);
  }
  function summarize(members, attributes) {
    const values = [];
    for (const member of members) {
      const key = String(member);
      if (Object.hasOwn(attributes, key)) values.push(attributes[key]);
    }
    if (!values.length) return;
    values.sort((a, b) => a - b);
    return { count: values.length, mean: values.reduce((sum, v) => sum + v, 0) / values.length,
      median: quantile(values, .5), q1: quantile(values, .25), q3: quantile(values, .75),
      min: values[0], max: values[values.length - 1] };
  }

  function rows(data, mode) {
    if (mode === "exact") return Array.from(data.groups, ([mask, members]) => ({ mask, members }));
    // Closed masks are the intersections of observed patterns, so each is a lattice node with its own extent.
    const closed = new Set();
    for (const pattern of data.groups.keys()) {
      for (const mask of Array.from(closed, c => c & pattern)) if (mask) closed.add(mask);
      closed.add(pattern);
      if (closed.size > MAX_CLOSURES) throw new RangeError(`At most ${MAX_CLOSURES} inclusive intersections`);
    }
    let entries = 0;
    return Array.from(closed, mask => {
      const members = [];
      for (const [pattern, items] of data.groups) if ((pattern & mask) === mask) members.push(...items);
      entries += members.length;
      if (entries > MAX_INCLUSIVE_ENTRIES) throw new RangeError(`At most ${MAX_INCLUSIVE_ENTRIES} inclusive memberships`);
      return { mask, members };
    });
  }

  function order(list, sort) {
    const byId = (a, b) => compare(a.id, b.id);
    const count = (a, b) => b.count - a.count;
    const compares = {
      count: (a, b) => count(a, b) || a.degree - b.degree || byId(a, b),
      degree: (a, b) => a.degree - b.degree || count(a, b) || byId(a, b),
      deviation: (a, b) => b.deviation - a.deviation || count(a, b) || byId(a, b),
      sets: (a, b) => {
        for (let i = 0; i < Math.min(a.sets.length, b.sets.length); i++) {
          const c = compare(a.sets[i], b.sets[i]);
          if (c) return c;
        }
        return a.sets.length - b.sets.length || byId(a, b);
      },
      // A mean of 0 is a value; only intersections without attributed members sort last.
      attribute: (a, b) => (!a.attributeSummary - !b.attributeSummary) ||
        (a.attributeSummary && b.attributeSummary.mean - a.attributeSummary.mean) || count(a, b) || byId(a, b),
    };
    return list.sort(compares[sort]);
  }

  // Lex et al. (2014, Fig. 7): deviation from independent set memberships. Multiply in ID order so
  // reordered input gives bitwise identical results.
  function build(data, options = {}) {
    if (!options || typeof options !== "object") throw new TypeError("options must be an object");
    const mode = choice(options.mode, MODES, "mode", "exact");
    const sort = choice(options.sort, SORTS, "sort", "count");
    const { attributes } = options, total = data.members.size;
    checkAttributes(attributes);
    if (sort === "attribute" && attributes === undefined) throw new TypeError("sort: \"attribute\" requires attributes");
    const universe = options.universe === undefined ? total : options.universe;
    if (!Number.isSafeInteger(universe) || universe < total)
      throw new RangeError(`universe must be an integer of at least ${total} (the number of distinct members)`);
    const sorted = data.sets.map((s, i) => ({ id: s.id, bit: 1 << i, size: s.size })).sort((a, b) => compare(a.id, b.id));
    const list = rows(data, mode).map(({ mask, members }) => {
      members.sort(compare);
      const keys = ids(data.sets, mask);
      let p = 1;
      for (const s of sorted) {
        const share = s.size / universe;
        if (mask & s.bit) p *= share;
        else if (mode === "exact") p *= 1 - share;
      }
      const result = { id: V.id(mode, ...keys), sets: keys, degree: keys.length, count: members.length, members,
        expected: universe ? universe * p : 0, deviation: universe ? members.length / universe - p : 0 };
      const summary = attributes && summarize(members, attributes);
      if (summary) result.attributeSummary = summary;
      return result;
    });
    return order(list, sort);
  }

  function resolve(data, spec) {
    const known = new Map(data.sets.map((s, i) => [s.id, 1 << i]));
    const mask = (list, name) => {
      if (list === undefined) return 0;
      if (!Array.isArray(list)) throw new TypeError(`query ${name} must be an array of set IDs`);
      return list.reduce((m, id) => {
        if (!known.has(id)) throw new RangeError(`query ${name} names unknown set: ${String(id)}`);
        return m | known.get(id);
      }, 0);
    };
    let found = [];
    if (Array.isArray(spec) ? !spec.length : !spec || typeof spec !== "object")
      throw new TypeError("query must be a clause, a nonempty array of clauses, or { members }");
    if (!Array.isArray(spec) && Object.hasOwn(spec, "members")) {
      if (Object.keys(spec).length > 1) throw new TypeError("query members cannot be combined with must, may or not");
      if (!Array.isArray(spec.members)) throw new TypeError("query members must be an array");
      if (spec.members.length > 50000) throw new RangeError("At most 50000 query members");
      for (const member of spec.members) {
        if (!Number.isSafeInteger(member)) string(member, "query member ID (or use a safe integer)");
        if (data.members.has(member)) found.push(member);
      }
    } else {
      const clauses = (Array.isArray(spec) ? spec : [spec]).map(clause => {
        if (!clause || typeof clause !== "object" || Array.isArray(clause) || Object.hasOwn(clause, "members"))
          throw new TypeError("query clauses must be { must?, may?, not? } objects");
        mask(clause.may, "may");
        return { must: mask(clause.must, "must"), not: mask(clause.not, "not") };
      });
      for (const [pattern, members] of data.groups)
        if (clauses.some(c => (pattern & c.must) === c.must && !(pattern & c.not))) found.push(...members);
    }
    found = Array.from(new Set(found)).sort(compare);
    return { members: found, set: new Set(found) };
  }

  function distinct(list) {
    const seen = new Set();
    for (const { members } of list) for (const member of members) seen.add(member);
    return seen.size;
  }
  function group(list, by, data) {
    choice(by, BY, "by");
    let groups;
    if (by === "degree") {
      const levels = new Map();
      for (const item of list) {
        if (!levels.has(item.degree)) levels.set(item.degree, []);
        levels.get(item.degree).push(item);
      }
      groups = Array.from(levels.keys()).sort((a, b) => a - b).map(degree => ({ id: String(degree),
        label: `${degree} ${degree === 1 ? "set" : "sets"}`, intersections: levels.get(degree) }));
    } else {
      groups = data.sets.slice().sort((a, b) => compare(a.id, b.id)).map(({ id, label }) =>
        ({ id, label, intersections: list.filter(item => item.sets.includes(id)) }));
    }
    return { by, disjoint: by === "degree",
      groups: groups.map(g => ({ id: g.id, label: g.label, count: distinct(g.intersections),
        intersections: g.intersections })) };
  }

  function intersection(input) {
    const { sets, groups } = collect(input);
    return (groups.get((1 << sets.length) - 1) || []).sort(compare);
  }
  function intersections(input, options) {
    return build(collect(input), options);
  }
  function query(input, spec) {
    const data = collect(input), { members, set } = resolve(data, spec);
    return { members, count: members.length, intersections: build(data).flatMap(item => {
      const matched = item.members.filter(member => set.has(member));
      return matched.length ? [{ id: item.id, sets: item.sets, count: item.count, matched: matched.length,
        members: matched }] : [];
    }) };
  }
  function aggregate(input, options) {
    if (!options || typeof options !== "object") throw new TypeError("aggregate options must be an object");
    const data = collect(input);
    return group(build(data, options), options.by, data);
  }

  function text(scene, id, x, y, value, width, size, label = value, group = id, fill = "currentColor") {
    scene.marks.push({ kind: "text", id, group, x, y, text: value, label, anchor: "middle",
      fontSize: Math.min(size, width / value.length), fill });
  }

  function grid(scene, members, fallback, { mode, queried, bands = [], hidden = 0 } = {}) {
    const { width: w, height: h, marks, sets, intersections } = scene;
    const matrix = scene.view === "matrix";
    const columns = matrix ? Array.from(members.keys()).sort(compare) : intersections;
    V.integer(columns.length, `${matrix ? "matrix" : "upset"} columns`, 0, 128);
    const membership = sets.map(() => []);
    const typed = matrix && columns.some(c => typeof c === "number");
    const left = w * (matrix ? .25 : .34), top = h * (matrix ? .18 : .48);
    const dx = (w * .98 - left) / Math.max(1, columns.length), dy = (h * .96 - top) / sets.length;
    const y = i => top + (i + .5) * dy;
    const r = Math.min(dx * .21, dy * .24, h * .035);
    const font = Math.min(h * .046, dy * .52);
    const largest = Math.max(1, ...sets.map(s => s.size));
    const largestCount = Math.max(1, ...(matrix ? [] : columns.map(c => c.count)));
    if (fallback) text(scene, V.id("fallback"), w * .5, h * .046, fallback.message, w * .95, h * .04);
    if (!columns.length) text(scene, V.id("empty"), w * .65, h * .5, "No members", w * .55, h * .055);
    if (!matrix && columns.length) {
      text(scene, V.id("count-axis"), w * .16, h * .24, mode === "inclusive" ? "Inclusive count" : "Exact count",
        w * .28, h * .044);
      text(scene, V.id("size-axis"), w * .16, h * .42, "Set size", w * .28, h * .044);
    }
    if (hidden) text(scene, V.id("omitted"), w * .16, h * .12, `+${hidden} hidden`, w * .28, h * .036,
      `${hidden} more intersections hidden`);
    for (const { id, label, from, to } of bands) {
      const x1 = left + from * dx, width = (to - from) * dx;
      marks.push({ kind: "rect", id: V.id("group", id), group: V.id("group", id), label, x: x1, y: h * .14,
        width, height: h * .82, fill: "currentColor", opacity: from % 2 ? .03 : .07 });
      text(scene, V.id("group-label", id), x1 + width / 2, h * .455, label, width * .95, h * .032, label,
        V.id("group", id));
    }
    sets.forEach(({ id, label, size }, i) => {
      text(scene, V.id("set", id), w * .12, y(i), `${label} (${size})`, w * .21, font);
      if (!matrix) {
        const width = w * .095 * (size / largest);
        marks.push({ kind: "rect", id: V.id("size", id), group: V.id("set", id), label: `${label}: ${size} members`,
          x: left - w * .01 - width, y: y(i) - r * .75, width, height: r * 1.5,
          fill: "currentColor", opacity: .55 });
      }
    });
    columns.forEach((column, j) => {
      const x = left + (j + .5) * dx;
      const key = matrix ? V.id("member", column) : column.id;
      const title = matrix ? JSON.stringify(column)
        : `${mode === "inclusive" ? "At least" : "Only"} ${names(sets, column.sets)}`;
      const marked = matrix && queried?.has(column);
      const active = sets.map((s, i) => matrix ? !!(members.get(column) & (1 << i)) : column.sets.includes(s.id));
      if (matrix) {
        text(scene, key, x, h * .1, typed ? title : String(column), dx * .9, font, `Member ${title}`,
          key, marked ? ACCENT : "currentColor");
      } else {
        const { count } = column;
        const height = h * .28 * (count / largestCount);
        const width = Math.min(w * .105, dx * .63), barY = h * .42 - height;
        const label = `${title}: ${count}`;
        marks.push({ kind: "rect", id: V.id("bar", key), group: key, label, x: x - width / 2, y: barY,
          width, height, fill: "#1597c5" });
        if (column.queryCount) {
          const matched = height * (column.queryCount / count);
          marks.push({ kind: "rect", id: V.id("query", key), group: key, x: x - width / 2, y: barY + height - matched,
            width, height: matched, fill: ACCENT, label: `${title}: ${column.queryCount} of ${count} match the query` });
        }
        text(scene, key, x, barY - h * .035, String(count), dx * .9, h * .046, label);
        const first = active.indexOf(true), last = active.lastIndexOf(true);
        if (first !== last) marks.push({ kind: "line", id: V.id("join", key), group: key, label: title,
          x1: x, x2: x, y1: y(first), y2: y(last), stroke: "currentColor", strokeWidth: r * .4 });
      }
      sets.forEach(({ id, label }, i) => {
        membership[i].push(active[i]);
        marks.push({ kind: "circle", id: V.id("cell", key, id), group: key, x, y: y(i),
          label: `${title}: ${active[i] ? "in" : "not in"} ${label}`,
          r: active[i] ? r : r * .41, fill: marked ? ACCENT : "currentColor", opacity: active[i] ? 1 : .25 });
      });
    });
    return { columns, membership };
  }

  function lattice(scene, groups) {
    const { sets, width: w, height: h, marks } = scene;
    V.integer(sets.length, "lattice sets", 1, 8);
    const all = (1 << sets.length) - 1;
    const closure = [], nodes = new Map(), levels = [], edges = [];
    for (let mask = 0; mask <= all; mask++) {
      let common = all, count = 0;
      for (const [pattern, items] of groups) {
        if ((pattern & mask) !== mask) continue;
        common &= pattern;
        count += items.length;
      }
      // Equal extents share one node, named by every set containing that extent.
      closure.push(common);
      if (mask !== common) continue;
      const keys = ids(sets, mask);
      const node = { id: V.id("inclusive", ...keys), sets: keys, count };
      nodes.set(mask, node);
    }
    // A proper superset always has a larger mask. Rank by longest cover path,
    // not the number of sets in a closure (one requirement can imply several).
    const depth = new Map(), routes = [];
    for (const [mask, from] of nodes) {
      const level = depth.get(from) ?? 0;
      (levels[level] ??= []).push(from);
      const next = [...new Set(sets.map((_, i) => closure[mask | (1 << i)]))].filter(m => m !== mask);
      for (const candidate of next) {
        if (next.some(m => m !== candidate && (m & candidate) === m)) continue;
        const to = nodes.get(candidate);
        depth.set(to, Math.max(depth.get(to) ?? 0, level + 1));
        edges.push({ source: from.id, target: to.id });
        routes.push({ from, to, level, via: [] });
      }
    }
    // Reserve an empty slot on every skipped row so a link never runs through a node.
    for (const { from, to, level, via } of routes) {
      for (let i = level + 1; i < depth.get(to); i++) {
        const lane = { id: V.id("via", from.id, to.id) };
        levels[i].push(lane);
        via.push(lane);
      }
    }
    const dy = h * .94 / levels.length, height = Math.min(h * .13, dy * .57);
    levels.forEach((row, i) => {
      row.sort((a, b) => compare(a.id, b.id));
      const width = Math.min(w * .4, w * .9 / row.length);
      row.forEach((node, j) => {
        node.x = w * ((j + .5) / row.length);
        node.y = h * .03 + dy * (i + .5);
        if (node.count === undefined) return;
        const value = `${names(sets, node.sets) || "Union"}: ${node.count}`;
        marks.push({ kind: "rect", id: node.id, label: `Inclusive ${value}`, width, height,
          x: node.x - width / 2, y: node.y - height / 2, fill: "#1597c51a", stroke: "currentColor",
          strokeWidth: Math.min(width, height) * .035 });
        text(scene, V.id("label", node.id), node.x, node.y, value, width * .92, height * .45, value, node.id);
      });
    });
    const links = routes.map(({ from, to, via }) => {
      const y1 = from.y + height / 2, y2 = to.y - height / 2;
      const path = via.flatMap(({ x, y }) => [[x, y - height / 2], [x, y + height / 2]]);
      return { id: V.id("cover", from.id, to.id),
        label: `${names(sets, from.sets) || "Union"} restricted to ${names(sets, to.sets)}`,
        ...(via.length ? { kind: "polyline", points: [[from.x, y1], ...path, [to.x, y2]], fill: "none" }
          : { kind: "line", x1: from.x, y1, x2: to.x, y2 }),
        stroke: "currentColor", strokeWidth: Math.min(w, h) * .004, opacity: .5 };
    });
    marks.unshift(...links);
    return { nodes: Array.from(nodes.values()), edges };
  }

  // Keys list the occupied exclusive regions, up to relabeling. Triples are [x, y, radius].
  const shapes = {
    "A": [[0, 0, 1]],
    "A B": [[0, 0, 1], [2.3, 0, 1]],
    "A AB": [[0, 0, 1], [.25, 0, .5]],
    "A B AB": [[0, 0, 1], [1.1, 0, 1]],
    "A B C": [[-1.15, 0, 1], [1.15, 0, 1], [0, 2, 1]],
    "A B AB C": [[0, 0, 1], [1.1, 0, 1], [3.4, 0, 1]],
    "A B AC": [[0, 0, 1], [2.3, 0, 1], [.2, 0, .5]],
    "A AB AC": [[0, 0, 1], [-.43, 0, .36], [.43, 0, .36]],
    "A B AB AC": [[0, 0, 1], [1.1, 0, 1], [-.43, 0, .36]],
    "A B AB C AC": [[0, 0, 1], [-1.3, 0, 1], [1.3, 0, 1]],
    "A B AB C AC BC": [[-.91, 0, 1], [.91, 0, 1], [0, 1.576, 1]],
    "A AB ABC": [[0, 0, 1], [.12, 0, .68], [.24, 0, .34]],
    "A B AB ABC": [[-.4, 0, 1], [.4, 0, 1], [0, 0, .34]],
    "A AB AC ABC": [[0, 0, 1], [-.3, 0, .53], [.3, 0, .53]],
    "A B AB AC ABC": [[0, 0, 1], [1.1, 0, 1], [.1, 0, .55]],
    "A B AB C AC ABC": [[0, 0, 1], [-.72, 0, 1], [.72, 0, 1]],
    "A B AC BC ABC": [[-.6, 0, 1], [.6, 0, 1], [0, 0, .8]],
    "A B AB AC BC ABC": [[-.56, 0, 1], [.56, 0, 1], [0, 0, .68]],
    "A B AB C AC BC ABC": [[-.55, 0, 1], [.55, 0, 1], [0, .95, 1]],
  };

  function schematic(bits, regions) {
    const [a, b, c] = bits;
    const orders = bits.length === 3 ? [bits, [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]
      : [bits, bits.slice().reverse()];
    for (const order of orders) {
      const pattern = regions.map(mask => order.reduce((p, bit, i) => (mask & bit) ? p | (1 << i) : p, 0));
      const key = pattern.sort().map(i => ["", "A", "B", "AB", "C", "AC", "BC", "ABC"][i]).join(" ");
      if (shapes[key]) return shapes[key].map(([x, y, r], i) => ({ x, y, r, mask: order[i] }));
    }
  }

  const acos = v => Math.acos(Math.max(-1, Math.min(1, v)));
  function angle(r, s, d) {
    return acos((d * d + r * r - s * s) / (2 * d * r));
  }
  function segment(r, theta) {
    return r * r * (theta - Math.sin(2 * theta) / 2);
  }

  // Partial overlap fixes the distance. Containment and separation allow intervals.
  function distance(r, s, overlap, smaller) {
    if (!overlap) return [r + s, r + s + Math.max(r, s) * .25];
    if (overlap === smaller) return [0, Math.abs(r - s)];
    let lo = Math.abs(r - s), hi = r + s;
    for (let i = 0; i < 56; i++) {
      const d = (lo + hi) / 2;
      const lens = segment(r, angle(r, s, d)) + segment(s, angle(s, r, d));
      if (lens > Math.PI * overlap) lo = d;
      else hi = d;
    }
    return [hi, hi];
  }

  function proportional(bits, groups) {
    function count(mask) {
      let n = 0;
      for (const [pattern, items] of groups) if ((pattern & mask) === mask) n += items.length;
      return n;
    }
    const sizes = bits.map(count), radii = sizes.map(Math.sqrt);
    const pair = (i, j) => distance(radii[i], radii[j], count(bits[i] | bits[j]), Math.min(sizes[i], sizes[j]));
    const ranges = bits.length === 3 ? [pair(0, 1), pair(0, 2), pair(1, 2)] : bits.length === 2 ? [pair(0, 1)] : [];
    // Keep contained disks off their parent's boundary when the triangle permits.
    let fraction = 0;
    if (ranges.length === 3) {
      for (let i = 0; i < 3; i++) {
        const other = ranges.filter((_, j) => i !== j);
        const needed = ranges[i][0] - other.reduce((sum, [lo, hi]) => lo ? sum + hi : sum, 0);
        const room = other.reduce((sum, [lo, hi]) => lo ? sum : sum + hi, 0);
        if (needed > room + 1e-10) return;
        if (needed > 0 && room) fraction = Math.max(fraction, Math.min(1, needed / room));
      }
    }
    const sides = ranges.map(([lo, hi]) => lo ? hi : hi * (1 + fraction) / 2);
    if (sides.length === 3) {
      const i = sides.indexOf(Math.max(...sides));
      sides[i] = Math.min(sides[i], sides[(i + 1) % 3] + sides[(i + 2) % 3]);
    }
    const [ab = 0, ac = 0, bc = 0] = sides;
    const x = ab ? (ab * ab + ac * ac - bc * bc) / (2 * ab) : ac;
    const points = [[0, 0], [ab, 0], [x, Math.sqrt(Math.max(0, ac * ac - x * x))]];
    return bits.map((mask, i) => ({ mask, r: radii[i], x: points[i][0], y: points[i][1] }));
  }

  // Split the boundaries at crossings. Each open arc has one region on either
  // side. Integrating (x dy - y dx)/2 counts even disconnected parts and holes.
  function measure(disks) {
    const tau = 2 * Math.PI, zones = new Map();
    for (const disk of disks) {
      const { x, y, r } = disk, others = disks.filter(d => d !== disk), cuts = [];
      for (const other of others) {
        const d = Math.hypot(other.x - x, other.y - y);
        const inner = Math.abs(r - other.r), outer = r + other.r;
        if (!d || d > outer + 1e-10 || d < inner - 1e-10) continue;
        const center = Math.atan2(other.y - y, other.x - x);
        // One cut at tangency, not two roundoff-sized arcs with spurious zones.
        if (d >= outer - 1e-10 || d <= inner + 1e-10) {
          cuts.push((center + (d <= inner + 1e-10 && r < other.r ? Math.PI : 0) + tau) % tau);
        } else {
          const offset = angle(r, other.r, d);
          cuts.push((center - offset + tau) % tau, (center + offset + tau) % tau);
        }
      }
      if (!cuts.length) cuts.push(0);
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i++) {
        const a = cuts[i], b = cuts[i + 1] ?? cuts[0] + tau;
        if (b - a < 1e-10) continue;
        const u = Math.cos((a + b) / 2), v = Math.sin((a + b) / 2);
        let outside = 0;
        for (const other of others) {
          const delta = Math.hypot(x + r * u - other.x, y + r * v - other.y) - other.r;
          if (delta < 0) outside |= other.mask;
        }
        const area = r / 2 * (r * (b - a) + x * (Math.sin(b) - Math.sin(a)) + y * (Math.cos(a) - Math.cos(b)));
        for (const [mask, sign] of [[outside | disk.mask, 1], [outside, -1]]) {
          if (!mask) continue;
          const zone = zones.get(mask) || { area: 0, gap: 0 };
          zone.area += sign * area;
          // Sample along long arcs too: a nested disk can block the midpoint.
          const steps = 2 * Math.ceil((b - a) / tau * 8) + 1;
          for (let j = 0; j < steps; j++) {
            const t = a + (b - a) * ((j + .5) / steps), dx = Math.cos(t), dy = Math.sin(t);
            let space = sign === 1 ? r : Infinity;
            for (const d of others) {
              const delta = Math.hypot(x + r * dx - d.x, y + r * dy - d.y) - d.r;
              space = Math.min(space, Math.abs(delta) / 2);
            }
            if (space > zone.gap) {
              zone.gap = space;
              zone.x = x + (r - sign * space) * dx;
              zone.y = y + (r - sign * space) * dy;
            }
          }
          zones.set(mask, zone);
        }
      }
    }
    for (const [mask, zone] of zones) {
      const inside = disks.filter(d => d.mask & mask);
      const x = inside.reduce((sum, d) => sum + d.x, 0) / inside.length;
      const y = inside.reduce((sum, d) => sum + d.y, 0) / inside.length;
      const gap = Math.min(...disks.map(d => (d.mask & mask ? 1 : -1) * (d.r - Math.hypot(d.x - x, d.y - y))));
      if (gap > zone.gap) Object.assign(zone, { x, y, gap });
    }
    return zones;
  }

  function diagram(scene, groups, area) {
    const { sets, view, width: w, height: h, marks } = scene;
    const venn = view === "venn", name = venn ? "Venn" : "Euler";
    const fail = (code, reason) => ({ fallback: { requested: view, code, message: `${name}: ${reason}. Showing UpSet.` } });
    if (sets.length > 3) return fail("limit", "this circle view supports up to three sets");
    const regions = venn ? Array.from({ length: (1 << sets.length) - 1 }, (_, i) => i + 1) : [...groups.keys()];
    if (area && regions.length !== groups.size) return fail("area", "zero regions cannot have positive area");
    // Empty Euler sets have no disk. Identical Euler sets share a boundary.
    const bits = [];
    sets.forEach((_, i) => {
      const bit = 1 << i;
      if (!regions.some(m => m & bit)) return;
      const equal = bits.findIndex(b => regions.every(m => !!(m & bit) === !!(m & b)));
      if (equal === -1) bits.push(bit);
      else bits[equal] |= bit;
    });
    const disks = !bits.length ? [] : area ? proportional(bits, groups) : schematic(bits, regions);
    const zones = disks && measure(disks);
    if (!zones || zones.size !== regions.length || regions.some(mask => {
      const z = zones.get(mask);
      return !z?.gap || z.area <= 0 || (area && Math.abs(z.area / Math.PI - groups.get(mask).length) > 1e-6);
    })) {
      return area ? fail("area", "cannot match all areas with circles") :
        fail("topology", "no matching circle arrangement");
    }
    const caption = area ? "Exclusive counts; areas proportional" : "Exclusive counts; areas not to scale";
    const result = { circles: [], zones: [], summary: `${name}. ${caption}.` };
    text(scene, V.id("scale"), w * .5, h * .945, caption, w * .94, h * .04);
    const order = sets.map(s => s.id).sort();
    const symbol = id => "ABC"[order.indexOf(id)];
    sets.forEach(({ id, label, size }, i) => {
      const title = symbol(id) === label ? label : `${symbol(id)}: ${label}`;
      text(scene, V.id("set", id), w * ((i + .5) / sets.length), h * .06, `${title} (${size})`,
        w * .92 / sets.length, h * .05);
    });
    if (!disks.length) {
      text(scene, V.id("empty"), w * .5, h * .5, "No members", w * .9, h * .06);
      return result;
    }
    const left = Math.min(...disks.map(d => d.x - d.r)), right = Math.max(...disks.map(d => d.x + d.r));
    const top = Math.min(...disks.map(d => d.y - d.r)), bottom = Math.max(...disks.map(d => d.y + d.r));
    const scale = Math.min(w * .94 / (right - left), h * .76 / (bottom - top));
    const point = p => ({ x: w * .5 + (p.x - (left + right) / 2) * scale,
      y: h * .5 + (p.y - (top + bottom) / 2) * scale });
    for (const disk of disks) {
      const keys = ids(sets, disk.mask), geometry = { ...point(disk), r: disk.r * scale };
      result.circles.push({ sets: keys, ...geometry });
      marks.push({ kind: "circle", id: V.id("circle", ...keys), label: names(sets, keys), ...geometry,
        stroke: "currentColor", strokeWidth: Math.min(w, h) * .005,
        fill: ["#1597c529", "#e5892829", "#20a47c29"][order.indexOf(keys[0])] });
    }
    for (const [mask, zone] of zones) {
      const keys = ids(sets, mask), count = groups.get(mask)?.length || 0;
      const { x, y } = point(zone), gap = zone.gap * scale;
      result.zones.push({ sets: keys, count, x, y });
      const label = names(sets, keys), key = V.id("exact", ...keys);
      const compact = gap < Math.min(w, h) * .04, font = Math.min(gap * (compact ? 1.4 : .7), h * .055);
      // Offsets keep the symbol and count boxes apart under typical system fonts.
      if (!compact) text(scene, V.id("zone", ...keys), x, y - font * .68, keys.map(symbol).join(""),
        gap * 1.6, font * .64, `Only ${label}`, key);
      text(scene, key, x, compact ? y : y + font * .58, String(count), gap * 1.5, compact ? font : font * .92,
        `Only ${label}: ${count}`);
    }
    return result;
  }

  function disclosure(config, data, all) {
    const { minCount = 0, minDegree = 1, maxDegree = 24, limit, groupBy } = config;
    V.integer(minCount, "minCount", 0, Number.MAX_SAFE_INTEGER);
    V.integer(minDegree, "minDegree", 1, 24);
    V.integer(maxDegree, "maxDegree", 1, 24);
    if (limit !== undefined) V.integer(limit, "limit", 0, 128);
    if (minDegree > maxDegree) throw new RangeError("minDegree must not exceed maxDegree");
    if (groupBy !== undefined) choice(groupBy, BY, "groupBy");
    const shown = all.filter(i => i.count >= minCount && i.degree >= minDegree && i.degree <= maxDegree).slice(0, limit ?? Infinity);
    const covered = distinct(shown);
    const result = { shown, omitted: { intersections: all.length - shown.length, members: data.members.size - covered } };
    if (!groupBy) return result;
    // Counts describe the full population. A non-disjoint group may repeat an intersection;
    // each column is drawn once, under its first group.
    const { by, disjoint, groups } = group(all, groupBy, data), visible = new Set(shown.map(i => i.id));
    const placed = new Set(), columns = [], bands = [], listed = [];
    for (const g of groups) {
      const items = g.intersections.filter(i => visible.has(i.id)), from = columns.length;
      for (const item of items) if (!placed.has(item.id)) { placed.add(item.id); columns.push(item); }
      if (columns.length > from) bands.push({ id: `${by}:${g.id}`, label: g.label, from, to: columns.length });
      if (items.length) listed.push({ id: g.id, label: g.label, count: g.count, intersections: items.map(i => i.id) });
    }
    return { ...result, shown: columns, bands, disjoint, by, groups: listed };
  }

  /** @param {CracktroSets.Config} config @returns {CracktroSets.Scene} */
  function layout(config) {
    const { view = "upset", areaProportional = false, summary, query: spec } = config;
    if (!["upset", "matrix", "lattice", "venn", "euler"].includes(view)) throw new RangeError("Unknown sets view");
    const circular = view === "euler" || view === "venn";
    if (typeof areaProportional !== "boolean" || (areaProportional && !circular))
      throw new TypeError("areaProportional must be a boolean for an Euler or Venn view");
    if (summary !== undefined && (typeof summary !== "string" || !summary.trim()))
      throw new TypeError("summary must be a nonblank string");
    const size = V.size(config), data = collect(config.sets);
    const mode = choice(config.mode, MODES, "mode", "exact");
    const all = build(data, config), disclose = disclosure(config, data, all);
    const queried = spec === undefined ? undefined : resolve(data, spec);
    if (queried) for (const item of all) item.queryCount = item.members.filter(m => queried.set.has(m)).length;
    const scene = { ...size, view, sets: data.sets, total: data.members.size, intersections: all,
      omitted: { intersections: 0, members: 0 }, marks: [] };
    const match = queried ? ` ${queried.members.length} members match the query.` : "";
    const describe = message => summary ?? `${message} ${scene.sets.length} sets, ${scene.total} distinct members.${match}`;
    const extra = queried ? { queried: { count: queried.members.length, members: queried.members } } : {};
    if (view === "lattice") {
      return { ...scene, view, ...lattice(scene, data.groups), ...extra,
        summary: describe("Intersection lattice. Counts include supersets; each downward link adds requirements.") };
    }
    let fallback;
    if (circular) {
      const result = diagram(scene, data.groups, areaProportional);
      if (!("fallback" in result))
        return { ...scene, view, areaProportional, ...result, ...extra, summary: describe(result.summary) };
      fallback = result.fallback;
    }
    if (view === "matrix") {
      const { membership, columns } = grid(scene, data.members, fallback, { queried: queried?.set });
      return { ...scene, view, columns, membership, ...extra, summary: describe("Membership matrix. Large dots mark membership.") };
    }
    scene.intersections = disclose.shown;
    scene.omitted = disclose.omitted;
    const hidden = disclose.omitted.intersections;
    const { membership } = grid(scene, data.members, fallback, { mode, queried: queried?.set, hidden, bands: disclose.bands });
    let description = describe(mode === "inclusive"
      ? "UpSet. Each bar counts members in at least the marked sets, so bars overlap."
      : "UpSet. Each bar counts members in exactly the marked sets.");
    if (disclose.groups) description += disclose.disjoint ? ` Grouped by ${disclose.by}.`
      : " Grouped by set: an intersection appears under each of its sets, so groups overlap.";
    if (hidden) description += ` Showing ${scene.intersections.length} of ${all.length} intersections;` +
      ` ${disclose.omitted.members} of ${scene.total} members are in none of them.`;
    return { ...scene, view: "upset", membership, ...(fallback && { fallback }), ...extra,
      ...(disclose.groups && { groups: disclose.groups, disjoint: disclose.disjoint }),
      summary: fallback ? `${fallback.message} ${description}` : description };
  }

  const api = { intersection, intersections, query, aggregate, layout };
  return api;
})();

export default engine;
