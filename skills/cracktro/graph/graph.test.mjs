import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Graph, msagl, readLayout, run } from "./layout.mjs";
import { CLI_PATH, COMPILE_PATH, deps, facts, GROUPS, groupOf, JOB_FILES, LAYOUT_FILE, LOCK_FILES, main as ghaw, OPTIONS, PARSE_PATH, snapshot, TOUR, TOUR_FILE } from "./gh-aw-go.mjs";
import * as Flow from "./flow.mjs";
import { layoutDiagram } from "./diagram.mjs";
import { run as tourCli } from "./tour.mjs";
import { exportGraph } from "./codegraph-export.mjs";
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
  assert.match(src, /new root\.Worker\(workerUrl\(\), \{ name: LAYOUT_WORKER \}\)/);
  assert.doesNotMatch(src, /\bBlob\b|createObjectURL|new Function|\beval\(|data:text\/javascript/, "workers are graph.js itself, never inline source");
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
  assert.equal(Graph.chooseRouting(small, "layered"), "sugiyama", "layered graphs default to smooth Sugiyama splines");
  assert.equal(Graph.chooseRouting(small, "layered", "spline"), "spline");
  assert.throws(() => Graph.chooseRouting(small, "force", "sugiyama"), /needs algorithm layered/);
  assert.equal(Graph.chooseRouting({ ...small, directed: false }, "force"), "bundled");
  const mid = { nodes: Array.from({ length: 500 }, (_, i) => ({ id: String(i) })), edges: Array.from({ length: 500 }), directed: false };
  assert.equal(Graph.chooseRouting(mid, "force"), "spline");
  assert.throws(() => Graph.chooseAlgorithm(small, "circular"), /unknown algorithm/);
  assert.equal(Graph.chooseRenderer({ nodes: [{}], edges: [] }), "webgl");
  assert.equal(Graph.chooseRenderer({ nodes: new Array(2000), edges: [] }), "webgl");
  assert.equal(Graph.chooseRenderer({ nodes: [{}], edges: [] }, "auto"), "svg");
  assert.equal(Graph.chooseRenderer({ nodes: new Array(2000), edges: [] }, "auto"), "webgl");
  assert.equal(Graph.chooseRenderer({ nodes: [{}], edges: [] }, "auto", 0), "webgl");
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

test("nested clusters contain their nodes, route cross-cluster edges, and survive packed layouts", () => {
  const graph = JSON.parse(readFileSync(new URL("./clusters-example.json", import.meta.url), "utf8"));
  const layout = Graph.layoutSync(msagl(), graph, graph.options);
  const clusters = new Map(layout.clusters.map(c => [c.id, c]));
  const contains = (outer, inner) => inner.x >= outer.x - 0.1 && inner.y >= outer.y - 0.1
    && inner.x + inner.w <= outer.x + outer.w + 0.1 && inner.y + inner.h <= outer.y + outer.h + 0.1;
  assert.equal(layout.clusters.length, graph.clusters.length);
  for (const n of layout.nodes) {
    const c = clusters.get(n.parent);
    assert.ok(c && contains(c, { x: n.x - n.w / 2, y: n.y - n.h / 2, w: n.w, h: n.h }), `${n.id} fits in ${n.parent}`);
  }
  for (const c of layout.clusters.filter(c => c.parent)) assert.ok(contains(clusters.get(c.parent), c), `${c.id} fits in ${c.parent}`);
  assert.ok(layout.edges.every(e => e.arrow && /^M/.test(e.d)), "cross-cluster routes retain their arrow tips");
  assert.equal(Graph.isStale(layout, graph, graph.options), false);
  const packed = Graph.decodeLayout(Graph.encodeLayout(layout));
  assert.deepEqual(packed.clusters, layout.clusters);
  assert.deepEqual(packed.nodes.map(n => n.parent), layout.nodes.map(n => n.parent));
  assert.equal(Graph.isStale(layout, { ...graph, nodes: graph.nodes.map(n => n.id === "runner" ? { ...n, parent: "web-repo" } : n) }, graph.options), true);
  assert.throws(() => Graph.routeFixedSync(msagl(), graph), /fixed routing does not support clusters/);
});

test("normalize diagnoses invalid cluster parents without leaving cyclic hierarchy", () => {
  const g = Graph.normalize({
    clusters: [{ id: "a", parent: "b" }, { id: "b", parent: "a" }, { id: "orphan" }],
    nodes: [{ id: "n", parent: "missing" }], edges: [],
  });
  assert.ok(g.diagnostics.some(d => /cyclic parent/.test(d)));
  assert.ok(g.diagnostics.some(d => /unknown parent missing/.test(d)));
  assert.ok(g.clusters.every(c => !c.parent || g.clusters.some(p => p.id === c.parent)));
  assert.equal(g.nodes[0].parent, undefined);
});

test("layered and force layouts honor a canceled MSAGL token", () => {
  const M = msagl(), cancelToken = new M.CancelToken();
  cancelToken.canceled = true;
  for (const algorithm of ["layered", "force"]) {
    assert.throws(() => Graph.layoutSync(M, [["a", "b"], ["b", "c"]], { algorithm, cancelToken }), /cancelled/);
  }
});

test("host MSAGL routing modes pass through to layout and produce packed layouts and tours", () => {
  const base = msagl(), seen = [];
  const host = {
    ...base,
    EdgeRoutingMode: { ...base.EdgeRoutingMode, Sleeve: 987, FutureMode: 0 },
    layoutGeomGraph(gg, token) {
      seen.push(gg.layoutSettings.commonSettings.edgeRoutingSettings.EdgeRoutingMode);
      gg.layoutSettings.commonSettings.edgeRoutingSettings.EdgeRoutingMode = base.EdgeRoutingMode.Spline;
      return base.layoutGeomGraph(gg, token);
    },
  };
  const graph = [["a", "b"]], options = { routing: "sleeve" };
  const layout = Graph.layoutSync(host, graph, options);
  assert.deepEqual(seen, [987]);
  assert.equal(layout.engine.routing, "sleeve");
  assert.equal(layout.key, Graph.graphKey(graph, options));
  const decoded = Graph.decodeLayout(Graph.encodeLayout(layout));
  assert.equal(decoded.engine.routing, "sleeve");
  const tour = Graph.tourSync(host, decoded, [{ path: ["a", "b"] }]);
  assert.equal(tour.layout, layout.key);
  assert.ok(tour.stops[0].route.length > 1);
  Graph.layoutSync(host, graph, { routing: "futuremode" });
  assert.equal(seen[1], 0);
  assert.throws(() => Graph.layoutSync(base, graph, { routing: "futuremode" }), /unknown routing futuremode/);
  assert.throws(() => Graph.layoutSync(host, graph, { routing: "987" }), /unknown routing/);
  assert.throws(() => Graph.layoutSync(host, graph, { routing: "missing" }), /unknown routing/);
});

test("avatar and icon nodes size for MSAGL so edges meet the circle, and their fields key, lay out and pack", () => {
  const ev = { kind: "issue", title: "Issue", lines: ["x"], first: 1, href: "https://github.com/o/r/issues/1" };
  const graph = { nodes: [{ id: "mona", image: "https://avatars.githubusercontent.com/u/1?s=96" }, { id: "pr", icon: "pr", evidence: ev }, { id: "bot", icon: "copilot", shape: "circle" }],
    edges: [["mona", "pr"], ["pr", "bot"]] };
  const l = Graph.layoutSync(msagl(), graph);
  const n = Object.fromEntries(l.nodes.map((/** @type {any} */ x) => [x.id, x]));
  assert.deepEqual([n.mona.shape, n.mona.w, n.mona.h, n.mona.image], ["circle", 40, 40, graph.nodes[0].image], "an image node defaults to a 40 px circle");
  assert.deepEqual([n.bot.w, n.bot.h, n.bot.icon], [40, 40, "copilot"], "an icon in a circle is a media node too");
  const plain = Graph.layoutSync(msagl(), { nodes: [{ id: "pr" }], edges: [] }).nodes[0];
  assert.equal(n.pr.w - plain.w, 22, "an icon in a box widens it by the icon and its gap");
  assert.deepEqual([n.pr.shape, n.pr.evidence], ["box", ev]);
  const [mx, my] = /** @type {number[]} */ (l.edges[0].d.match(/^M([-\d.]+),([-\d.]+)/).slice(1).map(Number));
  assert.ok(Math.abs(Math.hypot(mx - n.mona.x, my - n.mona.y) - 20) < 0.6, "the edge leaves the avatar from its circle");
  const [, , tx, ty] = l.edges[1].arrow;
  assert.ok(Math.abs(Math.hypot(tx - n.bot.x, ty - n.bot.y) - 20) < 0.6, "the arrow tip lands on the icon circle");
  assert.ok(l.bbox.y + l.bbox.h >= n.bot.y + 20 + 22 - 0.01, "the bounding box keeps the label below a media node");
  const base = { nodes: [{ id: "a" }], edges: [] };
  assert.notEqual(Graph.graphKey({ nodes: [{ id: "a", image: "x.png" }], edges: [] }), Graph.graphKey(base));
  const m = Graph.normalize({ nodes: [{ id: "m", mascot: "mona" }, { id: "d", mascot: "ducky", image: "x.png" }, { id: "p", mascot: "pip" }, { id: "z", mascot: "zebra" }], edges: [] });
  assert.deepEqual(m.nodes.map(n => n.image), [Graph.MASCOTS.mona, "x.png", "assets/avatars/pip.jpg", undefined], "a mascot is the bundled avatar; an explicit image wins");
  assert.match(m.diagnostics.join("\n"), /unknown mascot zebra/);
  const aw = read(new URL("../engine/runtime.js", import.meta.url)).match(/const AW_MASCOT_NAMES = (\{[^}]*\})/)?.[1];
  assert.deepEqual(Object.keys(Graph.MASCOTS), [...aw.matchAll(/(\w+):/g)].map(x => x[1]), "graph mascots are the deck's aw avatars");
  for (const [id, path] of Object.entries(Graph.MASCOTS)) assert.equal(path, `assets/avatars/${id}.jpg`);
  assert.notEqual(Graph.graphKey({ nodes: [{ id: "a", icon: "pr" }], edges: [] }), Graph.graphKey({ nodes: [{ id: "a", icon: "issue" }], edges: [] }));
  assert.equal(Graph.isStale(l, graph), false);
  assert.equal(Graph.isStale(l, { ...graph, nodes: [{ ...graph.nodes[0], image: "other.png" }, ...graph.nodes.slice(1)] }), true, "a new avatar URL is a new layout");
  assert.equal(JSON.stringify(Graph.decodeLayout(Graph.encodeLayout(l))), JSON.stringify(l), ".cgl keeps image, icon and evidence (node extras)");
  assert.match(Graph.normalize({ nodes: [{ id: "a", evidence: "yes" }] }).diagnostics[0], /evidence must be/);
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

test("node search ranks labels with the slide search's fuzzy matcher", async () => {
  // graph.js keeps its own copy of runtime.js's fuzzy matcher for the search worker; the two must stay identical.
  const runtime = read(new URL("../engine/runtime.js", import.meta.url)), graph = read(new URL("../engine/graph.js", import.meta.url));
  const fuzzySource = (/** @type {string} */ src) => src.slice(src.indexOf("  function fuzzyBounds("), src.indexOf("\n  }\n", src.indexOf("  function fuzzyScore(")));
  assert.equal(fuzzySource(graph), fuzzySource(runtime), "engine/graph.js fuzzyBounds / fuzzyScore match engine/runtime.js");
  const fuzzy = { bounds: Graph.fuzzyBounds, score: Graph.fuzzyScore };
  const rank = Graph.searchRank;
  const labels = ["Graph renderer", "graph", "Paragraph", "Copilot agent", "GitHub Actions", "gh-aw compiler", "agentic workflows"];
  const fields = labels.map((l, i) => [l.toLowerCase(), `n${i}`]);
  const q = (/** @type {string} */ s, limit = 8) => rank(fields, s, limit, fuzzy.bounds, fuzzy.score);
  assert.deepEqual(q("graph").hits.map((/** @type {any} */ h) => labels[h.i]), ["graph", "Graph renderer", "Paragraph"], "exact and word-start matches rank above a mid-word one; shorter labels break ties");
  assert.deepEqual(q("grph").hits.map((/** @type {any} */ h) => labels[h.i]).slice(0, 2), ["graph", "Graph renderer"], "letters in order inside a bounded window match");
  assert.equal(q("rnr").count, 0, "letters scattered past the window never match");
  assert.deepEqual(q("agent copilot").hits.map((/** @type {any} */ h) => labels[h.i]), ["Copilot agent"], "every term must match");
  assert.deepEqual(q("graph r").hits[0].marks, [[0, 5], [6, 7]], "marks are label windows");
  assert.deepEqual(q("n4").hits.map((/** @type {any} */ h) => h.i), [4], "ids match too");
  assert.deepEqual(q("n4").hits[0].marks, [], "an id-only match marks nothing in the label");
  assert.equal(q("a", 2).hits.length, 2, "limit caps the hits but not the count");
  assert.ok(q("a", 2).count > 2);
  assert.deepEqual(q("  "), { count: 0, hits: [] });
  // Without Workers (Node) nodeSearch ranks on the page with the same function.
  const ns = Graph.nodeSearch(labels.map((label, i) => ({ id: `n${i}`, label })));
  assert.deepEqual((await ns.query("copilot")).hits.map((/** @type {any} */ h) => h.i), [3]);
  ns.destroy();
  const big = Array.from({ length: 50000 }, (_, i) => [`node ${i} ${labels[i % labels.length].toLowerCase()}`, null]), t0 = performance.now();
  assert.ok(rank(big, "agentic wrk", 12, fuzzy.bounds, fuzzy.score).count > 0);
  assert.ok(performance.now() - t0 < 1500, "50,000 labels rank well within a second");
});

test("graph.js workers import only the vendored MSAGL beside graph.js, and the name picks the role", () => {
  const scope = (/** @type {string} */ name, /** @type {any} */ importScripts) => {
    /** @type {any} */
    const s = { name, location: { href: "http://h/engine/graph.js" }, posted: [], imported: [], onmessage: null };
    s.importScripts = (/** @type {string} */ url) => { s.imported.push(url); importScripts?.(s); };
    s.postMessage = (/** @type {any} */ m) => s.posted.push(m);
    return s;
  };
  const lay = scope("cracktro-graph", (/** @type {any} */ s) => { s.msagl = msagl(); });
  Graph.workerMain(lay);
  assert.deepEqual(lay.imported, ["http://h/engine/msagl.js"]);
  lay.onmessage({ data: { g: Graph.normalize({ edges: [["a", "b"]] }), o: {} } });
  assert.equal(lay.posted[0].ok.format, Graph.FORMAT, "the layout worker lays out with MSAGL");
  const broken = scope("cracktro-graph", () => { throw new Error("404"); });
  Graph.workerMain(broken);
  assert.deepEqual(broken.posted, [{ boot: "404" }]);
  const search = scope("cracktro-graph-search");
  Graph.workerMain(search);
  search.onmessage({ data: { fields: [["copilot agent", null], ["graph", null]] } });
  search.onmessage({ data: { seq: 1, q: "graph", limit: 8 } });
  assert.deepEqual(search.posted[0].r.hits.map((/** @type {any} */ h) => h.i), [1]);
  assert.deepEqual(search.imported, [], "the search worker loads nothing");
  const other = scope("cracktro-sim:queue");
  Graph.workerMain(other);
  assert.equal(other.onmessage, null, "other workers that load graph.js get no role");
});

// A short chain a-b-c-d beside a long detour a-x1-x2-x3-x4-d, so the shortest drawn path is unambiguous; d is the hub.
const TOUR_GRAPH = { nodes: [{ id: "a", group: "g1" }, { id: "b", group: "g1" }, "c", "d", "x1", "x2", "x3", "x4", "y1", "y2"], edges: [["a", "b"], ["b", "c"], ["c", "d"], ["a", "x1"], ["x1", "x2"], ["x2", "x3"], ["x3", "x4"], ["x4", "d"], ["d", "y1"], ["d", "y2"]] };

test("tourSync resolves stops, follows the shortest drawn path and samples the camera route along MSAGL curves", () => {
  const M = msagl(), L = Graph.layoutSync(M, TOUR_GRAPH);
  const t = Graph.tourSync(M, L, [{ caption: "all" }, { node: "b", neighbors: true, zoom: 3 }, { group: "g1" }, { rank: 1 }, { path: ["a", "d"], caption: "go" }]);
  assert.equal(t.format, Graph.TOUR_FORMAT);
  assert.deepEqual(t.engine, { name: "msagl", version: Graph.MSAGL_VERSION, rank: "pageRank" });
  assert.equal(t.layout, L.key);
  assert.deepEqual(t.stops.map((/** @type {any} */ s) => s.kind), ["overview", "nodes", "nodes", "nodes", "path"]);
  assert.deepEqual(t.stops[0].nodes, []);
  assert.deepEqual(t.stops[0].frame, L.bbox, "an empty stop frames the whole graph");
  assert.deepEqual(t.stops[1].nodes.sort(), ["a", "b", "c"]);
  assert.equal(t.stops[1].zoom, 3);
  assert.deepEqual(t.stops[2].nodes, ["a", "b"]);
  assert.deepEqual(t.stops[3].nodes, ["d"], "pageRank ranks the hub first");
  assert.deepEqual(Graph.tourSync(null, L, [{ rank: 1 }]).stops[0].nodes, ["d"], "degree ranks it first without MSAGL");
  const p = t.stops[4];
  // Shortest by drawn length (native MSAGL Curve.length of each routed edge), not by hop count.
  const len = (/** @type {number[]} */ es) => es.reduce((sum, i) => sum + Graph.edgeCurve(M, L.edges[i].d).length, 0);
  const routes = { "a b c d": [0, 1, 2], "a x1 x2 x3 x4 d": [3, 4, 5, 6, 7] };
  assert.deepEqual(p.edges, routes[p.path.join(" ")], `one of the two routes: ${p.path}`);
  assert.equal(len(p.edges), Math.min(...Object.values(routes).map(len)));
  assert.equal(p.caption, "go");
  assert.equal(p.marks.length, p.path.length);
  assert.equal(p.marks[0], 0); assert.equal(p.marks.at(-1), 1);
  for (let i = 1; i < p.marks.length; i++) assert.ok(p.marks[i] > p.marks[i - 1]);
  // Equal arc-length samples: consecutive chords are nearly equal, and the route starts at a and ends at d.
  const gaps = p.route.slice(1).map((/** @type {number[]} */ q, /** @type {number} */ i) => Math.hypot(q[0] - p.route[i][0], q[1] - p.route[i][1]));
  assert.ok(Math.max(...gaps) / Math.min(...gaps) < 1.5, `even route spacing ${Math.min(...gaps)}..${Math.max(...gaps)}`);
  const near = (/** @type {number[]} */ q, /** @type {string} */ id) => { const n = L.nodes.find((/** @type {any} */ m) => m.id === id); return Math.hypot(q[0] - n.x, q[1] - n.y) <= Math.max(n.w, n.h); };
  assert.ok(near(p.route[0], "a") && near(p.route.at(-1), "d"));
  for (const [x, y] of p.route) assert.ok(x >= p.frame.x - 1e-6 && y >= p.frame.y - 1e-6 && x <= p.frame.x + p.frame.w + 1e-6 && y <= p.frame.y + p.frame.h + 1e-6, "the frame holds the route");
  // Without MSAGL (a page that cannot start the worker) the same tour comes from flattened polylines.
  const js = Graph.tourSync(null, L, [{ path: ["a", "d"] }]);
  assert.equal(js.engine.name, "js");
  assert.deepEqual(js.stops[0].path, p.path);
  assert.ok(Math.abs(js.stops[0].length - p.length) / p.length < 0.02, `${js.stops[0].length} ≈ ${p.length}`);
});

test("tourSync walks reversed edges, honours directed tours and rejects unknown stops", () => {
  const M = msagl(), L = Graph.layoutSync(M, TOUR_GRAPH);
  const back = Graph.tourSync(M, L, [{ path: ["c", "b"] }]).stops[0];
  assert.deepEqual(back.path, ["c", "b"]);
  const n = (/** @type {string} */ id) => L.nodes.find((/** @type {any} */ m) => m.id === id);
  const d0 = (/** @type {string} */ id, /** @type {number[]} */ q) => Math.hypot(q[0] - n(id).x, q[1] - n(id).y);
  assert.ok(d0("c", back.route[0]) < d0("b", back.route[0]) && d0("b", back.route.at(-1)) < d0("c", back.route.at(-1)), "a reversed edge is walked from its target");
  assert.throws(() => Graph.tourSync(M, L, { directed: true, stops: [{ path: ["d", "a"] }] }), /no directed path from d to a/);
  assert.deepEqual(Graph.tourSync(M, L, { directed: true, stops: [{ path: ["a", "c", "d"] }] }).stops[0].path, ["a", "b", "c", "d"]);
  assert.throws(() => Graph.tourSync(M, L, [{ node: "zz" }]), /stop 1 names unknown node zz/);
  assert.throws(() => Graph.tourSync(M, L, [{}, { group: "nope" }]), /stop 2 names unknown group nope/);
  assert.throws(() => Graph.tourSync(M, L, [{ path: ["a"] }]), /at least two nodes/);
  assert.throws(() => Graph.tourSync(M, L, []), /non-empty stops/);
  assert.throws(() => Graph.tourSync(M, L, [{ select: "zz" }]), /stop 1 names unknown node zz/);
  assert.throws(() => Graph.tourSync(M, L, { start: { node: "zz" }, stops: [{}] }), /start names unknown node zz/);
});

test("tourSync compiles a start state and each stop's selection", () => {
  const M = msagl(), L = Graph.layoutSync(M, TOUR_GRAPH);
  const t = Graph.tourSync(M, L, { start: { view: { x: 0, y: 0, w: 40, h: 30 }, select: "d", caption: "in" }, stops: [{ node: "b", neighbors: true, select: ["b", "b"] }, { node: "a" }] });
  assert.deepEqual(t.start, { kind: "overview", frame: L.bbox, nodes: [], caption: "in", view: { x: 0, y: 0, w: 40, h: 30 }, select: ["d"] });
  assert.deepEqual(t.stops[0].select, ["b"], "the selection is deduplicated ids");
  assert.equal(t.stops[1].select, undefined, "a stop without select selects nothing");
  assert.equal(Graph.tourSync(M, L, [{}]).start, undefined, "a tour without start opens on the whole graph");
  assert.notEqual(Graph.tourKey(L, { start: { node: "a" }, stops: [{}] }), Graph.tourKey(L, [{}]), "the start state is part of the key");
});

test("a compiled tour is stale when its layout or spec changes, and graph/tour.mjs precompiles and checks it", () => {
  const M = msagl(), L = Graph.layoutSync(M, TOUR_GRAPH), spec = [{ node: "a" }, { path: ["a", "d"] }];
  const t = Graph.tourSync(M, L, spec);
  assert.equal(Graph.isTourStale(t, L), false);
  assert.equal(Graph.isTourStale(t, L, spec), false);
  assert.equal(Graph.isTourStale(t, L, [{ node: "b" }]), true);
  assert.equal(Graph.isTourStale(JSON.parse(JSON.stringify(t)), L, { stops: spec }), false, "an array spec and { stops } have the same key");
  const L2 = Graph.layoutSync(M, { ...TOUR_GRAPH, edges: [...TOUR_GRAPH.edges, ["c", "x4"]] });
  assert.equal(Graph.isTourStale(t, L2), true);
  assert.deepEqual(t.spec, Graph.normalizeTourSpec(spec), "the tour keeps its spec so a stale one can be recompiled");
  const dir = mkdtempSync(join(tmpdir(), "cg-tour-"));
  try {
    const lf = join(dir, "l.json"), sf = join(dir, "s.json"), out = join(dir, "t.json"), log = /** @type {string[]} */ ([]);
    writeFileSync(lf, JSON.stringify(L)); writeFileSync(sf, JSON.stringify(spec));
    assert.equal(tourCli([lf, sf, "--out", out, "--check"], m => log.push(m)), 1, "a missing tour is stale");
    assert.equal(tourCli([lf, sf, "--out", out], m => log.push(m)), 0);
    assert.deepEqual(JSON.parse(readFileSync(out, "utf8")), t);
    assert.equal(tourCli([lf, sf, "--out", out, "--check"], m => log.push(m)), 0);
    writeFileSync(lf, JSON.stringify(L2));
    assert.equal(tourCli([lf, sf, "--out", out, "--check"], m => log.push(m)), 1);
    assert.match(log.join("\n"), /compiled 2 stops \(1 routed\)/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("tour() fetches a precompiled tour from its URL and reuses it while fresh", async () => {
  const M = msagl(), L = Graph.layoutSync(M, TOUR_GRAPH), t = Graph.tourSync(M, L, [{ node: "a" }, { path: ["a", "d"] }]);
  const url = `data:application/json,${encodeURIComponent(JSON.stringify(t))}`;
  assert.deepEqual(await Graph.tour(L, url), t);
});

test("the #feature-graph demo is gh-aw's real Go file graph and its committed layout is current", () => {
  const data = snapshot(), g = deps(data);
  assert.equal(data.source.repository, "github/gh-aw");
  assert.match(data.source.commit, /^[0-9a-f]{40}$/, "the snapshot records the gh-aw commit it was extracted from");
  assert.equal(data.source.coverage.failed, 0, "gopls analyzed every file");
  assert.equal(new Set(data.files).size, data.files.length, "file ids are unique");
  for (const f of data.files) assert.match(f, /\.go$/);
  assert.ok(!data.files.some(f => f.endsWith("_test.go")), "test files are left out");
  for (const [a, b] of data.edges) assert.ok(a !== b && data.files[a] && data.files[b], "edges join two different known files");
  const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");
  const known = runtime.slice(runtime.indexOf("const AW_ICONS = {"), runtime.indexOf("\n  };", runtime.indexOf("const AW_ICONS = {")));
  const icons = g.nodes.map(n => n.icon).filter(Boolean);
  for (const i of new Set(icons)) assert.match(known, new RegExp(`^\\s+"?${i}"?:`, "m"), `${i} is a Cracktro Octicon`);
  assert.ok(icons.length > g.nodes.length / 3 && icons.length < g.nodes.length * 2 / 3, "about half the files carry a role icon");
  assert.equal(g.nodes.find(n => n.id === "cmd/gh-aw/main.go")?.icon, "github", "the entry point is marked");
  assert.match(LAYOUT_FILE, /\.cgl$/, "the demo ships its layout packed");
  const layout = Graph.decodeLayout(readFileSync(LAYOUT_FILE));
  assert.equal(Graph.isStale(layout, g, OPTIONS), false, "re-run node graph/gh-aw-go.mjs");
  assert.equal(ghaw(["--check"]), 0);
  assert.equal(layout.nodes.length, g.nodes.length);
  assert.deepEqual([...new Set(g.nodes.map(n => n.group))].sort(), [...GROUPS].sort(), "eight package groups (graph.md: 8 or fewer)");
  assert.equal(groupOf("pkg/workflow/lint/rule.go"), "workflow");
  assert.equal(groupOf("cmd/gh-aw/main.go"), "cmd");
});

test("the #feature-graph story quotes the gh-aw graph's own numbers and ids", () => {
  const f = facts();
  const ids = new Set(deps().nodes.map(n => n.id));
  for (const id of [...CLI_PATH, ...PARSE_PATH, ...COMPILE_PATH, ...JOB_FILES, ...LOCK_FILES]) assert.ok(ids.has(id), id);
  const out = new Set(deps().edges.map(([a, b]) => `${a} ${b}`));
  const calls = (/** @type {string} */ a, /** @type {string} */ b) => assert.ok(out.has(`${a} ${b}`), `${a} calls ${b}`);
  for (const p of [CLI_PATH, PARSE_PATH, COMPILE_PATH]) for (let i = 1; i < p.length; i++) calls(p[i - 1], p[i]);
  assert.equal(PARSE_PATH[0], CLI_PATH[CLI_PATH.length - 1], "parsing starts where the CLI path ends");
  assert.equal(COMPILE_PATH[0], CLI_PATH[CLI_PATH.length - 1], "compiling starts where the CLI path ends");
  assert.equal(JOB_FILES[0], COMPILE_PATH[COMPILE_PATH.length - 1], "the job builders hang off buildJobs");
  for (const j of JOB_FILES.slice(1)) calls(JOB_FILES[0], j);
  calls(LOCK_FILES[1], LOCK_FILES[0]);
  calls(LOCK_FILES[1], LOCK_FILES[2]);
  const fmt = (/** @type {number} */ n) => n.toLocaleString("en-US");
  const quoted = [f.nodes, f.edges, f.workflow, f.cli];
  const entry = read(new URL("../starter/slides/feature-graph.md", import.meta.url));
  const slide = read(new URL("../starter/deck/feature-graph.js", import.meta.url));
  for (const n of quoted) assert.ok(entry.includes(fmt(n)), `the summary mentions ${fmt(n)}`);
  for (const n of [f.nodes, f.edges, f.workflow, f.cli]) assert.ok(slide.includes(fmt(n)), `the speaker notes mention ${fmt(n)}`);
  assert.doesNotMatch(entry + slide, /synthetic/i, "the data is real, not synthetic");
});

test("the #feature-graph tour is precompiled against the committed layout and follows one gh aw compile", () => {
  const layout = readLayout(LAYOUT_FILE);
  const t = JSON.parse(readFileSync(TOUR_FILE, "utf8"));
  assert.equal(Graph.isTourStale(t, layout, TOUR), false, "gh-aw-go.tour.json is fresh (run node graph/gh-aw-go.mjs)");
  const slide = read(new URL("../starter/deck/feature-graph.js", import.meta.url));
  assert.match(slide, new RegExp(`const STOPS = ${TOUR.stops.length};`));
  assert.match(slide, /assets\/graph\/gh-aw-go\.tour\.json/);
  assert.match(slide, /assets\/graph\/gh-aw-go\.layout\.cgl/);
  const f = facts(), fmt = (/** @type {number} */ n) => n.toLocaleString("en-US");
  const text = [TOUR.start, ...TOUR.stops].map(s => s.caption).join(" ");
  for (const n of [f.nodes, f.edges, f.workflow, f.cli]) assert.ok(text.includes(fmt(n)), `the tour mentions ${fmt(n)}`);
  assert.equal(t.stops.length, 5);
  assert.equal(t.start.kind, "overview");
  assert.ok(t.start.view && !t.start.select, "the tour opens zoomed in with nothing selected");
  // The camera flies each traced call path exactly, hop by hop, along edge direction.
  assert.equal(TOUR.directed, true);
  for (const [k, p] of /** @type {[number, string[]][]} */ ([[0, CLI_PATH], [1, PARSE_PATH], [2, COMPILE_PATH]])) {
    assert.equal(t.stops[k].kind, "path");
    assert.deepEqual(t.stops[k].path, p);
    assert.ok(t.stops[k].route.length > 8);
  }
  assert.deepEqual([...t.stops[3].nodes].sort(), [...JOB_FILES].sort());
  assert.deepEqual([...t.stops[4].nodes].sort(), [...LOCK_FILES].sort());
});

test("the #feature-graph-flow demo is a small layered flow laid out at design time and baked into the slide as static SVG", () => {
  const g = Flow.flow(), f = Flow.facts(g);
  const ids = new Set(g.nodes.map(n => n.id));
  assert.equal(ids.size, g.nodes.length, "step ids are unique");
  for (const [a, b] of g.edges) assert.ok(ids.has(a) && ids.has(b), `${a} -> ${b} joins known steps`);
  assert.ok(f.nodes + f.edges < Graph.WEBGL_THRESHOLD, "small enough for SVG");
  assert.equal(Flow.main(["--check"]), 0, "re-run node graph/flow.mjs");
  const spec = Flow.spec(g), order = Object.keys(Flow.STAGES);
  const step = new Map(spec.nodes.map(n => [n.id, n.step]));
  for (const n of spec.nodes) assert.equal(n.step, order.indexOf(/** @type {string} */ (n.group)), `${n.id} joins with its stage`);
  for (const e of spec.edges) assert.equal(e.step, Math.max(step.get(e.source), step.get(e.target)), `${e.source} -> ${e.target} appears with its later box`);
  assert.equal(spec.edges.filter(e => e.step === 0).length, 0, "the opening triggers have no wires yet");
  const D = layoutDiagram(spec);
  assert.equal(D.engine.algorithm, "layered");
  assert.equal(D.engine.routing, "sugiyama", "auto routing picks Sugiyama splines for a layered flow");
  const [tests, gate, path] = Flow.stops(g);
  assert.deepEqual([...tests.nodes].sort(), [...Flow.STAGES.test].sort());
  assert.equal(gate.nodes.length, f.gateInputs + 2, "the gate, its checks and the deploy it feeds");
  assert.deepEqual([path.nodes[0], path.nodes.at(-1)], ["push", "deploy-prod"]);
  assert.ok(path.nodes.includes(Flow.GATE));
  const caps = Flow.captions(g);
  assert.equal(caps.length, order.length + 3, "one caption per reveal step");
  for (const n of [f.nodes, f.edges, f.tests, f.gateInputs]) assert.ok(caps.join(" ").includes(String(n)), `the captions mention ${n}`);
  const entry = read(new URL("../starter/slides/feature-graph-flow.md", import.meta.url));
  for (const n of [f.nodes, f.edges, f.tests, f.gateInputs]) assert.ok(entry.includes(String(n)), `the summary mentions ${n}`);
  const slide = read(new URL("../starter/deck/feature-graph-flow.js", import.meta.url));
  assert.doesNotMatch(slide, /"graph\.js"|\.CracktroGraph|innerHTML|assets\/graph\//, "no layout engine or assets at run time");
  assert.match(slide, /reveal\(/, "stages and stops are reveal steps");
  assert.match(slide, /data-step="4"/, "stops dim everything not lit");
  assert.match(slide, /stage\.before\(layer\)/, "fills the window like #feature-graph's screen option");
  assert.match(slide, /leave: fromScreen/, "the drawing returns to the slide on leave");
});

test("codegraph-export folds a CodeGraph index into graph.md input, scoped and without tests", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const dir = mkdtempSync(join(tmpdir(), "cg-export-"));
  try {
    const db = join(dir, "codegraph.db");
    const sql = new DatabaseSync(db);
    sql.exec(`create table files (path text primary key);
      create table nodes (id text primary key, kind text, name text, file_path text, start_line integer);
      create table edges (id integer primary key autoincrement, source text, target text, kind text);
      insert into files values ('src/a.ts'), ('src/b.ts'), ('src/a.test.ts'), ('vendor/v.js');
      insert into nodes values ('a1', 'function', 'run', 'src/a.ts', 3), ('a2', 'function', 'stop', 'src/a.ts', 9),
        ('b1', 'function', 'helper', 'src/b.ts', 1), ('t1', 'function', 'testRun', 'src/a.test.ts', 2),
        ('v1', 'function', 'lib', 'vendor/v.js', 1), ('b2', 'variable', 'flag', 'src/b.ts', 7);
      insert into edges (source, target, kind) values ('a1', 'b1', 'calls'), ('a2', 'b1', 'calls'), ('a1', 'a2', 'calls'),
        ('t1', 'a1', 'calls'), ('a1', 'v1', 'calls'), ('a1', 'b2', 'references'), ('a1', 'b2', 'calls');`);
    sql.close();
    const file = await exportGraph(db, { include: ["src/"], noTests: true });
    assert.deepEqual(file.nodes.map(n => [n.id, n.group]), [["src/a.ts", "src"], ["src/b.ts", "src"]]);
    // Two calls from a.ts into b.ts merge into one edge; the call inside a.ts and the out-of-scope ones drop.
    assert.deepEqual(file.edges, [["src/a.ts", "src/b.ts"]]);
    assert.deepEqual(file.callSites, [3]);
    assert.equal(file.coverage.outOfScopeEdges, 2);
    const symbol = await exportGraph(db, { level: "symbol", include: ["src/"], noTests: true });
    // A "call" to a variable is not a call between callables.
    assert.deepEqual(symbol.edges, [["a1", "a2"], ["a1", "b1"], ["a2", "b1"]]);
    await assert.rejects(exportGraph(db, { kinds: ["calls", "nope"] }), /unknown edge kind nope/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
