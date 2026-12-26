import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Script } from "node:vm";
import { lintSource } from "../verify/arrows.mjs";
import { edgeRoute, layoutDiagram, mapPath, pathSegments, pointAlong, run, toJs, toLayout, toSvg } from "./diagram.mjs";
import { Graph, msagl } from "./layout.mjs";

const SPEC = {
  title: "Request path",
  nodes: [{ id: "web", label: "Web app", group: "client" }, { id: "gw", label: "API gateway", shape: "round", step: 1 },
    { id: "auth", label: "Auth\nservice", step: 2, class: "hot" }, { id: "db", label: "Postgres", group: "data", step: 2 }],
  edges: [["web", "gw"], { source: "gw", target: "auth", label: "verify", step: 2 }, ["gw", "db"], { source: "auth", target: "db", class: "hot" }],
  options: { direction: "LR", fontSize: 28 },
  frame: { w: 1600, h: 600 },
};
const clone = o => JSON.parse(JSON.stringify(o));
const inside = (D, r) => r.x >= -0.1 && r.y >= -0.1 && r.x + r.w <= D.frame.w + 0.1 && r.y + r.h <= D.frame.h + 0.1;

test("semantic icons fit auto labels and bake into standalone fixed and auto output", () => {
  const node = { id: "api", label: "Account\nservice", icon: "infra.server", state: "failure", iconMode: "symbolic" };
  const auto = layoutDiagram({ title: "API", nodes: [node] });
  const plain = layoutDiagram({ title: "API", nodes: [{ id: node.id, label: node.label }] });
  assert.ok(auto.nodes[0].w >= plain.nodes[0].w + auto.fontSize);
  const bounds = { x: 12, y: 28, w: 240, h: 108 };
  const fixed = layoutDiagram({ title: "API", placement: "fixed", nodes: [{ ...node, ...bounds }], edges: [] });
  for (const [key, value] of Object.entries(bounds)) assert.equal(fixed.nodes[0][key], value);
  for (const d of [auto, fixed]) {
    assert.deepEqual(d.diagnostics, []);
    const svg = toSvg(d), js = toJs(d);
    assert.match(svg, /class="dia-icon"/);
    assert.match(svg, /<metadata>lucide: Lucide Contributors \(ISC\)/);
    assert.match(svg, /<svg [^>]*>.*<path /);
    assert.match(js, /class: "dia-icon"/);
    assert.doesNotMatch(js, /CracktroDeck\.icons|innerHTML/);
    assert.match(toLayout(d), /icon: "infra\.server", state: "failure", iconMode: "symbolic"/);
    const x = Number(/class="dia-t" x="([^"]+)"/.exec(svg)[1]);
    assert.ok(d.nodes[0].iconX + d.fontSize < x - 7 * d.fontSize * .3);
  }
  assert.throws(() => layoutDiagram({ nodes: [{ ...node, icon: "missing" }] }), /missing/i);
});

test("layoutDiagram is deterministic and returns slide-pixel boxes inside the frame", () => {
  const a = layoutDiagram(clone(SPEC)), b = layoutDiagram(clone(SPEC));
  assert.deepEqual(a, b);
  assert.equal(a.format, "cracktro-diagram");
  assert.equal(a.viewBox, "0 0 1600 600");
  assert.equal(a.scale, 1, "a small diagram is never enlarged past its designed label size");
  assert.equal(a.fontSize, 28);
  assert.deepEqual(a.nodes.map(n => n.id), ["web", "gw", "auth", "db"]);
  for (const n of a.nodes) assert.ok(inside(a, n), `${n.id} is inside the frame`);
  assert.ok(inside(a, a.box));
  const auth = a.nodes.find(n => n.id === "auth");
  assert.deepEqual(auth.lines, ["Auth", "service"]);
  assert.equal(auth.class, "hot");
  assert.equal(auth.step, 2);
  assert.ok(a.nodes.find(n => n.id === "web").cx < a.nodes.find(n => n.id === "db").cx, "LR puts sources left of sinks");
  const verify = a.edges[1];
  assert.equal(verify.label, "verify");
  assert.equal(verify.step, 2);
  assert.equal(a.edges[3].class, "hot");
  assert.ok(verify.lx > 0 && verify.ly > 0);
  assert.deepEqual(a.groups.map(g => g.group), ["client", "data"]);
  assert.deepEqual(a.diagnostics, []);
});

test("nested diagram clusters are scaled, framed in SVG and included in layout-only output", () => {
  const spec = JSON.parse(readFileSync(new URL("./clusters-example.json", import.meta.url), "utf8"));
  const D = layoutDiagram(spec);
  const clusters = new Map(D.clusters.map(c => [c.id, c]));
  assert.equal(D.clusters.length, spec.clusters.length);
  for (const n of D.nodes) {
    const c = clusters.get(n.parent);
    assert.ok(c && n.x >= c.x && n.y >= c.y && n.x + n.w <= c.x + c.w && n.y + n.h <= c.y + c.h, `${n.id} fits in ${n.parent}`);
  }
  for (const c of D.clusters.filter(c => c.parent)) {
    const p = clusters.get(c.parent);
    assert.ok(c.x >= p.x && c.y >= p.y && c.x + c.w <= p.x + p.w && c.y + c.h <= p.y + p.h, `${c.id} fits in ${c.parent}`);
  }
  const layoutText = toLayout(D);
  const layout = new Function(`return ${layoutText.slice(layoutText.indexOf("\n") + 1)}`)();
  assert.deepEqual(layout.clusters, D.clusters);
  assert.match(toSvg(D), /class="dia-cluster-label"/);
  assert.throws(() => layoutDiagram({ ...spec, placement: "fixed" }), /fixed placement does not support clusters/);
});

test("directed edges end at their target with a head aligned to the shaft, and the emitted snippet passes the arrow linter", () => {
  const D = layoutDiagram(clone(SPEC));
  for (const e of D.edges) {
    assert.ok(e.head, `${e.source}->${e.target} has a head`);
    const tip = e.d.split(/[MLC ]/).filter(Boolean).pop();
    assert.ok(e.head.includes(`L${tip}L`), "the head's apex is the shaft's end point");
  }
  const js = toJs(D, "ct-x-dia");
  assert.deepEqual(lintSource(js), []);
  const undirected = layoutDiagram({ ...clone(SPEC), directed: false });
  assert.ok(undirected.edges.every(e => !e.head));
});

test("arrowLength reserves room for slide-sized arrowheads in layoutSync", () => {
  const g = () => ({ edges: [["a", "b"]] });
  const gap = l => Math.hypot(l.edges[0].arrow[2] - l.edges[0].arrow[0], l.edges[0].arrow[3] - l.edges[0].arrow[1]);
  assert.ok(Math.abs(gap(Graph.layoutSync(msagl(), g(), {})) - 5) < 0.05);
  const long = Graph.layoutSync(msagl(), g(), { arrowLength: 16 });
  assert.ok(Math.abs(gap(long) - 16) < 0.05);
  assert.equal(long.options.arrowLength, 16, "arrowLength is part of the precompute key");
});

test("large diagrams scale down to fit and warn when labels drop below minFont; ellipses become rounded boxes", () => {
  const nodes = Array.from({ length: 12 }, (_, i) => ({ id: `n${i}`, label: `Service number ${i}`, shape: i === 0 ? "ellipse" : undefined }));
  const edges = nodes.slice(1).map((n, i) => [nodes[i].id, n.id]);
  const D = layoutDiagram({ title: "Chain", nodes, edges, options: { direction: "LR" }, frame: { w: 800, h: 300 } });
  assert.ok(D.scale < 1);
  assert.ok(inside(D, D.box));
  for (const n of D.nodes) assert.ok(inside(D, n));
  assert.equal(D.nodes[0].shape, "round");
  assert.ok(D.diagnostics.some(d => /ellipse drawn as round/.test(d)));
  assert.ok(D.diagnostics.some(d => /below minFont/.test(d)));
  assert.ok(layoutDiagram({ edges: [["a", "b"]] }).diagnostics.some(d => /no title/.test(d)));
});

test("toJs emits a static CracktroDeck s() tree with steps, classes and an accessible name", () => {
  const D = layoutDiagram(clone(SPEC));
  const js = toJs(D, "ct-x-dia");
  const calls = [];
  const s = (tag, attrs, ...kids) => { const el = { tag, attrs, kids }; calls.push(el); return el; };
  const svg = new Function("s", `return ${js.replace(/^\/\/.*\n/, "")}`)(s);
  assert.equal(svg.tag, "svg");
  assert.equal(svg.attrs["aria-label"], "Request path");
  assert.equal(svg.attrs.viewBox, D.viewBox);
  const node = id => calls.find(c => c.attrs["data-id"] === id);
  assert.equal(node("auth").attrs["data-step"], 2);
  assert.match(node("auth").attrs.class, /\bhot\b/);
  assert.match(node("web").attrs.class, /\bct-x-dia-g-client\b/);
  assert.equal(calls.filter(c => c.tag === "text" && c.kids[0] === "service").length, 1, "multi-line labels become one text per line");
  assert.ok(!calls.some(c => c.tag === "ellipse"));
  assert.doesNotMatch(js, /innerHTML|msagl|CracktroGraph/);
});

test("edges carry SVG routing: command arrays that rebuild d, end points, angles, length and a shaft before the head", () => {
  const D = layoutDiagram(clone(SPEC));
  const str = segs => segs.map(([c, ...v]) => c + v.reduce((a, x, i) => a + (i ? (i % 2 ? "," : " ") : "") + x, "")).join("");
  for (const e of D.edges) {
    assert.equal(str(e.segments), e.d, `${e.source}->${e.target}`);
    assert.ok(e.segments.every(([c, ...v]) => "MLC".includes(c) && v.length === (c === "C" ? 6 : 2) && v.every(Number.isFinite)));
    assert.deepEqual(e.start, e.segments[0].slice(1, 3));
    assert.deepEqual(e.end, e.segments.at(-1).slice(-2));
    assert.ok(e.d.startsWith(e.shaft) && e.d.length > e.shaft.length && e.head, "directed edges end with a straight tip run past the shaft");
    assert.ok(e.length >= Math.hypot(e.end[0] - e.start[0], e.end[1] - e.start[1]) - 0.2);
  }
  const r = edgeRoute("M0,0C10,0 20,10 20,20L20,40");
  assert.deepEqual([r.start, r.end, r.startAngle, r.endAngle], [[0, 0], [20, 40], 0, 90]);
  assert.ok(r.length > Math.hypot(20, 20) + 20 && r.length < 10 + Math.hypot(10, 10) + 10 + 20, "between the chord and the control polygon");
  assert.deepEqual(edgeRoute("M0,0L-10,0"), { start: [0, 0], mid: [-5, 0], end: [-10, 0], startAngle: 180, midAngle: 180, endAngle: 180, length: 10, segments: [["M", 0, 0], ["L", -10, 0]] });
  assert.deepEqual(pathSegments("M0,0 5,5Z"), [["M", 0, 0], ["L", 5, 5], ["Z"]]);
  const u = layoutDiagram({ ...clone(SPEC), directed: false });
  assert.ok(u.edges.every(e => !e.head && e.shaft === e.d));
});

test("mapPath transforms every coordinate pair of M/L/C/Z paths", () => {
  assert.equal(mapPath("M1,2L3,4C5,6 7,8 9,10Z", ([x, y]) => [x * 2, y + 1]), "M2,3L6,5C10,7 14,9 18,11Z");
});

test("graph/diagram.mjs writes json, js and svg", () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-diagram-"));
  try {
    const spec = join(dir, "spec.json");
    writeFileSync(spec, JSON.stringify(SPEC));
    const quiet = () => {};
    assert.equal(run([spec, "--out", join(dir, "d.json")], quiet, quiet), 0);
    assert.equal(JSON.parse(readFileSync(join(dir, "d.json"), "utf8")).nodes.length, 4);
    assert.equal(run([spec, "--emit", "js", "--prefix", "ct-a", "--out", join(dir, "d.js")], quiet, quiet), 0);
    assert.match(readFileSync(join(dir, "d.js"), "utf8"), /^\/\/ cracktro-diagram: layered\/sugiyama/);
    assert.equal(run([spec, "--emit", "svg", "--out", join(dir, "d.svg")], quiet, quiet), 0);
    const svg = readFileSync(join(dir, "d.svg"), "utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.equal(toSvg(layoutDiagram(clone(SPEC))), svg);
    assert.throws(() => run([spec, "--emit", "png"], quiet, quiet), /--emit/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("lit steps pass through to data-lit on nodes and edges for reveal()", () => {
  const spec = clone(SPEC);
  spec.nodes[2].lit = [3, 4];
  spec.edges[1].lit = 4;
  const calls = [];
  const s = (tag, attrs, ...kids) => { const el = { tag, attrs, kids }; calls.push(el); return el; };
  new Function("s", `return ${toJs(layoutDiagram(spec), "ct-x-dia").replace(/^\/\/.*\n/, "")}`)(s);
  assert.equal(calls.find(c => c.attrs["data-id"] === "auth").attrs["data-lit"], "3 4");
  assert.equal(calls.find(c => c.attrs["data-from"] === "gw" && c.attrs["data-to"] === "auth").attrs["data-lit"], "4");
  assert.ok(!("data-lit" in calls.find(c => c.attrs["data-id"] === "web").attrs), "unlit items carry no data-lit");
});

test("pointAlong and edgeRoute give the arc-length midpoint and its direction", () => {
  assert.deepEqual(pointAlong(pathSegments("M0,0L30,0L30,10"), 0.5), { at: [20, 0], angle: 0 });
  assert.deepEqual(pointAlong(pathSegments("M0,0L30,0L30,10"), 0.9), { at: [30, 6], angle: 90 });
  const r = edgeRoute("M0,0L0,40");
  assert.deepEqual([r.mid, r.midAngle, r.length], [[0, 20], 90, 40]);
});

test("toLayout emits a pasteable object literal of positions and routes only", () => {
  const D = layoutDiagram(clone(SPEC));
  const text = toLayout(D, "spec.json");
  assert.match(text, /^\/\/ cracktro-layout: layered\/sugiyama, scale [\d.]+; generated by graph\/diagram\.mjs from spec\.json/);
  const L = new Function(`return ${text.slice(text.indexOf("\n") + 1)}`)();
  assert.deepEqual([L.w, L.h], [1600, 600]);
  assert.deepEqual(Object.keys(L.nodes), ["web", "gw", "auth", "db"]);
  assert.deepEqual(L.nodes.auth, (({ x, y, w, h, cx, cy, step, class: c }) => ({ x, y, w, h, cx, cy, step, class: c }))(D.nodes[2]));
  const e = L.edges.find(x => x.from === "gw" && x.to === "auth");
  assert.deepEqual(Object.keys(e), ["from", "to", "d", "head", "length", "start", "mid", "end", "startAngle", "midAngle", "endAngle", "label", "step"]);
  assert.ok(!("lines" in L.nodes.web) && !("label" in L.nodes.web), "no text or styling, only geometry");
});

test("bundled routing keeps arrowheads even when padded node boundaries overlap", () => {
  const spec = padding => ({
    nodes: ["a", "b", "c", "d"].map(id => ({ id, w: 100, h: 40 })),
    edges: [["a", "c"], ["b", "c"], ["a", "d"], ["b", "d"]],
    options: { routing: "bundled", nodeSep: 20, edgePadding: padding }, frame: { w: 800, h: 400 },
  });
  for (const padding of [8, 24]) {
    const D = layoutDiagram(spec(padding));
    assert.equal(D.edges.length, 4);
    assert.ok(D.edges.every(e => e.head && e.length > 0));
    assert.ok(!D.diagnostics.some(d => /not routed/.test(d)), D.diagnostics.join("; "));
  }
});

const FIXED = {
  title: "Connections around slide artwork",
  placement: "fixed",
  frame: { w: 800, h: 440, pad: 100, maxScale: 0.5 },
  nodes: [
    { id: "a", x: 30.125, y: 60, w: 100, h: 48 },
    { id: "b", x: 30, y: 185, w: 100, h: 48 },
    { id: "c", x: 30, y: 310, w: 100, h: 48 },
    { id: "panel", x: 260, y: 100, w: 250, h: 240 },
    { id: "out", x: 660, y: 185, w: 110, h: 48 },
  ],
  edges: [["a", "out"], { source: "b", target: "out", step: 1, class: "focus" }, ["c", "out"]],
  options: { edgePadding: 8, edgeSeparation: 4 },
};

test("fixed placement bundles routes around existing artwork without translating or fitting it", () => {
  const D = layoutDiagram(FIXED);
  assert.equal(D.engine.routing, "bundled");
  assert.equal(D.scale, 1);
  assert.equal(D.viewBox, "0 0 800 440");
  assert.deepEqual(D.nodes.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })), FIXED.nodes);
  assert.deepEqual(D.diagnostics, []);
  assert.deepEqual(D, layoutDiagram(FIXED), "repeating a bake with the same source is deterministic");
  const onBoundary = ([x, y], n) => x >= n.x - 0.1 && x <= n.x + n.w + 0.1 && y >= n.y - 0.1 && y <= n.y + n.h + 0.1 &&
    Math.min(Math.abs(x - n.x), Math.abs(x - n.x - n.w), Math.abs(y - n.y), Math.abs(y - n.y - n.h)) < 0.1;
  for (const [i, e] of D.edges.entries()) {
    assert.ok(onBoundary(e.start, FIXED.nodes[i]) && onBoundary(e.end, FIXED.nodes.at(-1)));
    assert.ok(e.head && e.length > 0);
  }
  const [a, b] = D.edges;
  assert.ok(a.mid[0] > 260 && a.mid[0] < 510 && a.mid[1] < 100);
  assert.ok(b.mid[0] > 260 && b.mid[0] < 510 && b.mid[1] < 100);
  assert.ok(Math.abs(a.mid[1] - b.mid[1]) < 12, "two paths share the upper channel");
  assert.deepEqual([b.step, b.class], [1, "focus"]);
  const spline = layoutDiagram({ ...FIXED, options: { ...FIXED.options, routing: "spline" } });
  assert.deepEqual(spline.nodes, D.nodes);
  assert.notEqual(spline.edges[1].d, b.d);
  const moved = layoutDiagram({
    ...FIXED,
    nodes: FIXED.nodes.map(n => n.id === "panel" ? { ...n, y: 124 } : n),
  });
  assert.equal(moved.nodes[3].y, 124);
  assert.deepEqual(moved.nodes.slice(0, 3), D.nodes.slice(0, 3));
  assert.notEqual(moved.edges[1].d, b.d, "moving an obstacle reroutes the same edge");
  const straight = layoutDiagram({ ...FIXED, options: { routing: "straight" } });
  assert.ok(straight.diagnostics.some(d => /edge b -> out passes through node panel/.test(d)));
});

test("fixed routing rejects genuinely missing curves instead of baking center lines", () => {
  const host = { ...msagl(), routeEdges() {} };
  assert.throws(() => Graph.routeFixedSync(host, FIXED), /fixed routing: 3 of 3 edges were not routed/);
});

test("fixed routing CLI previews and bakes routes, but does not overwrite them on invalid input", () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-fixed-"));
  try {
    const spec = join(dir, "spec.json"), svg = join(dir, "preview.svg"), layout = join(dir, "layout.js");
    const quiet = () => {};
    writeFileSync(spec, JSON.stringify(FIXED));
    assert.equal(run([spec, "--emit", "svg", "--out", svg], quiet, quiet), 0);
    assert.match(readFileSync(svg, "utf8"), /<rect [^>]*x="30\.125" y="60"/);
    assert.equal(run([spec, "--emit", "layout", "--out", layout], quiet, quiet), 0);
    const L = new Function(`return (\n${readFileSync(layout, "utf8")})`)();
    assert.equal(L.nodes.a.x, 30.125);
    assert.equal(L.edges[1].d, layoutDiagram(FIXED).edges[1].d);
    assert.throws(() => layoutDiagram({ ...FIXED, edges: [["a", "missing"]] }), /unknown endpoint missing/);
    assert.throws(() => layoutDiagram({ ...FIXED, nodes: [{ ...FIXED.nodes[0], w: 0 }], edges: [] }), /positive w\/h/);
    const padded = { ...FIXED, options: { edgePadding: 70 } };
    writeFileSync(spec, JSON.stringify(padded));
    assert.equal(run([spec, "--emit", "layout", "--out", layout], quiet, quiet), 0);
    const baked = readFileSync(layout, "utf8");
    assert.ok(layoutDiagram(padded).edges.every(e => e.head && e.length > 0));
    writeFileSync(spec, JSON.stringify({ ...FIXED, options: { edgePadding: -1 } }));
    assert.throws(() => run([spec, "--emit", "layout", "--out", layout], quiet, quiet), /edgePadding/);
    assert.equal(readFileSync(layout, "utf8"), baked);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

for (const id of ["feature-diagram", "feature-orbital-loom"]) test(`the #${id} starter slide bakes the current layout of graph/${id}.json`, () => {
  const spec = JSON.parse(readFileSync(new URL(`./${id}.json`, import.meta.url), "utf8"));
  const slide = readFileSync(new URL(`../starter/deck/${id}.js`, import.meta.url), "utf8");
  new Script(slide, { filename: `${id}.js` });
  const D = layoutDiagram(spec);
  assert.deepEqual(D.diagnostics, [], "the spec fits its frame without warnings");
  assert.equal(D.engine.routing, "bundled");
  assert.ok(slide.replaceAll("\r\n", "\n").includes(toLayout(D, `graph/${id}.json`)), `re-run: node graph/diagram.mjs graph/${id}.json --emit layout, and replace L in starter/deck/${id}.js`);
});
