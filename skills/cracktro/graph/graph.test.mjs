import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Graph, msagl, run } from "./layout.mjs";
import { BRIDGES, deps, facts, HUBS, LAYOUT_FILE, main as synthetic, OPTIONS } from "./synthetic.mjs";
import { ESBUILD_VERSION, LICENSE_OUT, MSAGL_VERSION, OUT, provenance } from "./vendor.mjs";

const read = (/** @type {URL} */ u) => readFileSync(u, "utf8");

test("the vendored MSAGL matches the vendor pins, ships only the layout core and lists every bundled license", () => {
  const text = read(OUT);
  const p = provenance(text);
  assert.equal(p.package, "@msagl/core");
  assert.equal(p.version, MSAGL_VERSION);
  assert.equal(p.esbuild, ESBUILD_VERSION);
  assert.equal(Graph.MSAGL_VERSION, MSAGL_VERSION, "engine/graph.js MSAGL_VERSION must match graph/vendor.mjs");
  assert.ok(!p.bundled.some((/** @type {string} */ b) => /renderer|drawing|viewer/.test(b)), "only @msagl/core is vendored, never an MSAGL renderer");
  const licenses = read(LICENSE_OUT);
  for (const b of p.bundled) assert.ok(licenses.includes(String(b).split(" ")[0]), `msagl-LICENSE.txt lists ${b}`);
  const M = msagl();
  assert.equal(typeof M.layoutGeomGraph, "function");
});

test("engine/graph.js never loads code from the network and never runs MSAGL on the page", () => {
  const src = read(new URL("../engine/graph.js", import.meta.url));
  assert.doesNotMatch(src, /https?:\/\/(?!www\.w3\.org)/, "no remote URLs");
  assert.doesNotMatch(src, /\.innerHTML\s*=|outerHTML/);
  assert.doesNotMatch(src, /createElement\((?!"canvas"\)\?\.getContext)/, "UI DOM is built with CracktroDeck.h / .s (only an offscreen measuring canvas is created directly)");
  assert.match(src, /new root\.Worker\(url, \{ name: "cracktro-graph" \}\)/);
});

test("normalize accepts edge lists, merges duplicates and reports dangling input without throwing", () => {
  const g = Graph.normalize({ nodes: ["a", { id: "a", label: "A" }, { id: "b", shape: "blob" }, {}], edges: [["a", "c"], { source: "a" }] });
  assert.deepEqual(g.nodes.map((/** @type {any} */ n) => [n.id, n.label]), [["a", "A"], ["b", "b"], ["c", "c"]]);
  assert.equal(g.nodes[1].shape, "box");
  assert.equal(g.edges.length, 1);
  assert.equal(g.diagnostics.length, 4);
  const strict = Graph.normalize({ nodes: ["a"], edges: [["a", "z"]], strict: true });
  assert.equal(strict.edges.length, 0);
});

test("auto choices follow MSAGL's scaling limits and the renderer threshold", () => {
  const small = Graph.normalize([["a", "b"]]);
  assert.equal(Graph.chooseAlgorithm(small), "layered");
  assert.equal(Graph.chooseAlgorithm({ ...small, directed: false }), "force");
  const big = { nodes: Array.from({ length: Graph.LAYERED_MAX.nodes + 1 }, (_, i) => ({ id: String(i) })), edges: [], directed: true };
  assert.equal(Graph.chooseAlgorithm(big), "mds");
  assert.equal(Graph.chooseRouting(big, "mds"), "straight");
  assert.equal(Graph.chooseRouting(small, "layered"), "spline");
  assert.equal(Graph.chooseRouting({ ...small, directed: false }, "force"), "bundled");
  const mid = { nodes: Array.from({ length: 500 }, (_, i) => ({ id: String(i) })), edges: Array.from({ length: 500 }), directed: false };
  assert.equal(Graph.chooseRouting(mid, "force"), "spline");
  assert.throws(() => Graph.chooseAlgorithm(small, "circular"), /unknown algorithm/);
  assert.equal(Graph.chooseRenderer({ nodes: [{}], edges: [] }), "svg");
  assert.equal(Graph.chooseRenderer({ nodes: new Array(2000), edges: [] }), "webgl");
  assert.equal(Graph.chooseRenderer({ nodes: new Array(2000), edges: [] }, "svg"), "svg");
});

test("layoutSync lays out a labelled DAG with arrows, curves and stable keys", () => {
  const graph = { nodes: [{ id: "a", shape: "ellipse" }, { id: "b", shape: "diamond" }, "c"], edges: [["a", "b", "calls"], ["b", "c"], ["a", "c"]] };
  const l = Graph.layoutSync(msagl(), graph, { direction: "LR" });
  assert.equal(l.format, Graph.FORMAT);
  assert.equal(l.engine.algorithm, "layered");
  assert.deepEqual(l.options, { direction: "LR" });
  assert.equal(l.key, Graph.graphKey(graph, { direction: "LR" }));
  const x = Object.fromEntries(l.nodes.map((/** @type {any} */ n) => [n.id, n.x]));
  assert.ok(x.a < x.b && x.b < x.c, "LR layers run left to right");
  for (const e of l.edges) { assert.match(e.d, /^M[-\d.]+,[-\d.]+[LC]/); assert.equal(e.arrow.length, 4); }
  assert.equal(l.edges[0].label, "calls");
  assert.equal(typeof l.edges[0].lx, "number");
  assert.ok(l.bbox.w > 0 && l.bbox.h > 0);
  assert.throws(() => Graph.layoutSync(msagl(), graph, { direction: "UP" }), /unknown direction/);
});

test("small undirected graphs bundle their edges into simplified single-move paths", () => {
  const edges = [];
  for (let i = 0; i < 12; i++) edges.push([`a${i % 3}`, `b${i % 4}`], [`b${i % 4}`, `c${i % 5}`]);
  const l = Graph.layoutSync(msagl(), { edges, directed: false });
  assert.deepEqual([l.engine.algorithm, l.engine.routing], ["force", "bundled"]);
  for (const e of l.edges) assert.equal(e.d.match(/M/g).length, 1, e.d);
  const line = Array.from({ length: 101 }, (_, i) => ({ x: i, y: i % 2 ? 0.1 : 0 }));
  assert.deepEqual(Graph.simplifyLine(line, 0.5), [line[0], line[100]]);
  assert.equal(Graph.simplifyLine(line, 0).length, 101);
  assert.equal(Graph.simplifyLine([{ x: 0, y: 0 }, { x: 5, y: 3 }, { x: 10, y: 0 }], 0.5).length, 3);
});

test("massive graphs switch to MDS with straight edges", () => {
  const edges = [];
  for (let i = 1; i < 2600; i++) edges.push([`n${Math.floor(i / 3)}`, `n${i}`]);
  const l = Graph.layoutSync(msagl(), { edges, directed: false });
  assert.deepEqual([l.engine.algorithm, l.engine.routing, l.nodes.length], ["mds", "straight", 2600]);
  assert.ok(l.edges.every((/** @type {any} */ e) => !e.arrow));
});

test("isStale tracks the graph, options and layout format of a precomputed layout", () => {
  const graph = { edges: [["a", "b"], ["b", "c"]] };
  const l = Graph.layoutSync(msagl(), graph, { routing: "straight" });
  assert.equal(Graph.isStale(l, graph), false, "stored options are used by default");
  assert.equal(Graph.isStale(l, graph, { routing: "spline" }), true);
  assert.equal(Graph.isStale(l, { edges: [["a", "b"]] }), true);
  assert.equal(Graph.isStale(l, { edges: [["a", "b", "x"], ["b", "c"]] }), true, "labels change the key");
  assert.equal(Graph.isStale({ ...l, key: undefined }, graph), true);
  assert.equal(Graph.isStale(null, graph), true);
  assert.equal(Graph.graphKey([["a", "b"]]), Graph.graphKey({ edges: [{ source: "a", target: "b" }] }), "equivalent inputs share a key");
});

test("graph/layout.mjs precomputes a layout and --check fails only when it is missing or stale", () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-graph-"));
  try {
    const input = join(dir, "g.json"), out = join(dir, "l.json"), log = /** @type {string[]} */ ([]);
    writeFileSync(input, JSON.stringify({ edges: [["a", "b"], ["b", "c"]] }));
    assert.equal(run([input, "--out", out, "--check"], m => log.push(m)), 1);
    assert.equal(run([input, "--out", out, "--direction", "LR"], m => log.push(m)), 0);
    assert.equal(JSON.parse(readFileSync(out, "utf8")).options.direction, "LR");
    assert.equal(run([input, "--out", out, "--check"], m => log.push(m)), 0);
    assert.equal(run([input, "--out", out, "--check", "--direction", "TB"], m => log.push(m)), 1);
    writeFileSync(input, JSON.stringify({ edges: [["a", "b"]] }));
    assert.equal(run([input, "--out", out, "--check"], m => log.push(m)), 1);
    assert.match(log.join("\n"), /stale/);
    assert.throws(() => run([input, "--bogus"]), /unknown option/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("packed layouts round-trip exactly, stay stale-checkable and give the same WebGL geometry as JSON", () => {
  const graph = { nodes: [{ id: "api", group: "svc", data: { owner: "web" } }, { id: "db", shape: "ellipse", label: "Database", color: "#f00" }, "cache"],
    edges: [["api", "db", "reads"], ["api", "cache"], ["cache", "db"], ["db", "db"]] };
  const layout = Graph.layoutSync(msagl(), graph, { direction: "LR" });
  layout.edges.push({ source: "cache", target: "api", d: "M-1.5,2L3,-4.25C5,6 7,8 9,10Z" });
  const bytes = Graph.encodeLayout(layout);
  assert.equal(Graph.isPacked(bytes), true);
  assert.equal(Graph.isPacked(new TextEncoder().encode(JSON.stringify(layout))), false);
  const back = Graph.decodeLayout(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  assert.equal(JSON.stringify(back), JSON.stringify(layout), "lossless at the default precision");
  assert.equal(Graph.isStale(back, graph, { direction: "LR" }), false);
  assert.equal(Graph.isStale(back, { edges: [["api", "db"]] }), true);
  assert.deepEqual(Graph.edgeGeometry(back), Graph.edgeGeometry(layout), "typed paths flatten exactly like the path strings");
  back.edges[0].d = "M0,0L1,1";
  assert.equal(Graph.edgeGeometry(back).line.length, Graph.edgeGeometry({ ...layout, edges: [{ ...layout.edges[0], d: "M0,0L1,1" }, ...layout.edges.slice(1)] }).line.length, "editing d falls back to the strings");
  assert.deepEqual(Graph.decodeLayout(JSON.stringify(graph)), graph, "anything else decodes as JSON");
  const coarse = Graph.decodeLayout(Graph.encodeLayout(layout, { precision: 0.5 }));
  assert.ok(Math.abs(coarse.nodes[0].x - layout.nodes[0].x) <= 0.25);
  assert.throws(() => Graph.encodeLayout({ ...layout, edges: [{ source: "api", target: "db", d: "M0,0Q1,1 2,2" }] }), /unsupported path command Q/);
  const bad = bytes.slice(); bad[4] = 9;
  assert.throws(() => Graph.decodeLayout(bad), /container version 9/);
  assert.throws(() => Graph.decodeLayout(bytes.slice(0, bytes.length - 3)), /truncated/);
});

test("graph/layout.mjs writes, checks and re-encodes packed .cgl layouts", () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-graph-"));
  try {
    const input = join(dir, "g.json"), cgl = join(dir, "l.cgl"), json = join(dir, "l.json"), log = /** @type {string[]} */ ([]);
    writeFileSync(input, JSON.stringify({ edges: [["a", "b"], ["b", "c"]] }));
    assert.equal(run([input, "--out", cgl], m => log.push(m)), 0);
    assert.equal(Graph.isPacked(readFileSync(cgl)), true);
    assert.equal(run([input, "--out", cgl, "--check"], m => log.push(m)), 0);
    assert.equal(run([cgl, "--out", json], m => log.push(m)), 0, "a layout input is re-encoded");
    assert.equal(JSON.stringify(JSON.parse(readFileSync(json, "utf8"))), JSON.stringify(Graph.decodeLayout(readFileSync(cgl))));
    assert.equal(run([json, "--out", join(dir, "m.bin"), "--format", "packed", "--precision", "0.1"], m => log.push(m)), 0);
    assert.equal(Graph.isPacked(readFileSync(join(dir, "m.bin"))), true);
    writeFileSync(input, JSON.stringify({ edges: [["a", "b"]] }));
    assert.equal(run([input, "--out", cgl, "--check"], m => log.push(m)), 1);
    assert.throws(() => run([input, "--format", "xml"]), /--format/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("skins resolve by name or extend a base, and become --cg-* custom properties", () => {
  assert.equal(Graph.resolveSkin().name, "deck");
  assert.equal(Graph.resolveSkin("neon").edge, "#25f4ee");
  const custom = Graph.resolveSkin({ base: "paper", accent: "#ff0000" });
  assert.equal(custom.accent, "#ff0000");
  assert.equal(custom.bg, Graph.SKINS.paper.bg);
  assert.throws(() => Graph.resolveSkin("plaid"), /unknown skin/);
  const vars = Graph.skinVars(Graph.resolveSkin("mono"));
  assert.equal(vars["--cg-bg"], "#000000");
  assert.equal(vars["--cg-p7"], Graph.SKINS.mono.palette[7]);
});

test("geometry helpers flatten paths, build arrowheads, fit cameras and hit-test nodes", () => {
  const pts = Graph.pathPoints("M0,0C0,10 10,10 10,0L20,0", 4);
  assert.equal(pts.length, 6);
  assert.deepEqual(pts.at(-1), [20, 0]);
  assert.deepEqual(pts[4], [10, 0]);
  assert.deepEqual(Graph.arrowPoints([0, 0, 10, 0]), [[10, 0], [0, 5], [0, -5]]);
  const c = Graph.fitCamera({ x: 0, y: 0, w: 100, h: 50 }, 248, 148, 24, 10);
  assert.deepEqual(c, { x: 50, y: 25, k: 2 });
  const below = Graph.fitCamera({ x: 0, y: 0, w: 100, h: 50 }, 248, 192, 24, 10, 44);
  assert.equal(below.k, 2);
  assert.equal(below.y, 25 - 11, "the fit shifts down to clear the toolbar");
  const idx = Graph.spatialIndex([{ x: 0, y: 0, w: 20, h: 10 }, { x: 100, y: 0, w: 20, h: 10 }]);
  assert.equal(idx.pick(5, 2), 0);
  assert.equal(idx.pick(95, -4), 1);
  assert.equal(idx.pick(50, 0), -1);
});

test("the worker bootstrap imports only the vendored MSAGL and graph.js", () => {
  const src = Graph.workerSource("http://h/engine/msagl.js", "http://h/engine/graph.js");
  assert.match(src, /^try\{importScripts\("http:\/\/h\/engine\/msagl\.js","http:\/\/h\/engine\/graph\.js"\);/);
  assert.match(src, /self\.CracktroGraph\.layoutSync\(self\.msagl/);
});

test("the #feature-graph demo data is deterministic and its committed layout is current", () => {
  const g = deps();
  assert.deepEqual(deps(), g, "the same seed gives the same graph");
  assert.notDeepEqual(deps(1).edges, g.edges);
  assert.match(LAYOUT_FILE, /\.cgl$/, "the demo ships its layout packed");
  const layout = Graph.decodeLayout(readFileSync(LAYOUT_FILE));
  assert.equal(Graph.isStale(layout, g, OPTIONS), false, "re-run node graph/synthetic.mjs");
  assert.equal(synthetic(["--check"]), 0);
  assert.equal(layout.nodes.length, g.nodes.length);
});

test("the #feature-graph story quotes the synthetic graph's own numbers and ids", () => {
  const f = facts();
  const ids = new Set(deps().nodes.map(n => n.id));
  for (const id of [...HUBS, ...BRIDGES.flat()]) assert.ok(ids.has(id), id);
  assert.equal(f.paymentsBridges, BRIDGES.length);
  const slide = read(new URL("../starter/deck/feature-graph.js", import.meta.url));
  const fmt = (/** @type {number} */ n) => n.toLocaleString("en-US");
  for (const n of [f.nodes, f.edges, f.hubDependents, f.payments]) assert.ok(slide.includes(fmt(n)), `the story mentions ${fmt(n)}`);
  assert.match(slide, /only two dependencies cross its border/);
  assert.match(slide, new RegExp(`"${f.hub}"`));
  const md = read(new URL("../starter/slides.md", import.meta.url));
  const entry = md.slice(md.indexOf("{#feature-graph}"), md.indexOf("{#build-with-the-skill}"));
  for (const n of [f.nodes, f.edges, f.hubDependents, f.payments]) assert.ok(entry.includes(fmt(n)), `the summary mentions ${fmt(n)}`);
});
