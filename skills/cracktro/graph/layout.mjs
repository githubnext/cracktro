#!/usr/bin/env node
// Precomputes a Cracktro graph layout offline with the vendored MSAGL (engine/msagl.js), so a slide with a massive graph
// loads a ready layout instead of laying out in the browser. See graph.md.
//
//   node graph/layout.mjs <graph.json> [--out <layout.cgl|layout.json>] [--algorithm auto|layered|mds|force]
//        [--routing auto|sugiyama|spline|bundled|straight|rectilinear|none] [--direction TB|LR|BT|RL]
//        [--node-sep <n>] [--layer-sep <n>] [--shape box|round|ellipse|circle|diamond|point] [--font-size <px>]
//        [--simplify <tolerance>] [--format packed|json] [--precision <units>] [--check]
//
// Output format: packed (a compact binary `.cgl` that the viewer turns into WebGL geometry without parsing path
// strings) when --out ends in .cgl or with --format packed, else `cracktro-graph-layout` JSON. --precision (layout
// units, default 0.01 = lossless) quantizes packed coordinates; 0.1 is smaller and still sub-pixel at most zooms.
// Given an existing layout (packed or JSON) instead of a graph, it is re-encoded without laying out again.
//
// The layout records a content key of the graph and its options (CracktroGraph.graphKey). A slide given both the graph
// and the precomputed layout uses the layout while the key matches and re-lays out in its worker when it does not.
// --check (with --out) recomputes only the key and exits 1 when the layout file is missing or stale, for CI.
//
// Input: { nodes?: [...], edges: [...], directed?: boolean } or an edge list [[source, target, label?], ...].
// Labels are sized with a 0.6em-per-character estimate; pass node w/h in the input for exact boxes.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ENGINE = new URL("../engine/", import.meta.url);
export const Graph = require(fileURLToPath(new URL("graph.js", ENGINE)));

let cached = null;
/** The vendored msagl namespace, evaluated in an isolated vm context (it is a classic IIFE defining `msagl`). */
export function msagl() {
  if (cached) return cached;
  const ctx = vm.createContext({ console: { log() {}, warn() {}, error() {}, time() {}, timeEnd() {} } });
  vm.runInContext(`${readFileSync(new URL("msagl.js", ENGINE), "utf8")}\n;this.msagl = msagl;`, ctx, { filename: "engine/msagl.js" });
  return (cached = ctx.msagl);
}

/** Reads a layout or graph file: packed bytes are detected by their magic, anything else is parsed as JSON. */
export const readLayout = (path) => Graph.decodeLayout(readFileSync(path));

/** "packed" for a .cgl path or format, else "json". */
export const formatOf = (path, format) => {
  const f = format || (/\.cgl$/i.test(path || "") ? "packed" : "json");
  if (f !== "packed" && f !== "json") throw new Error(`--format must be packed or json, not ${f}`);
  return f;
};

/** Layout -> file bytes in `format` (packed: Uint8Array, json: text). */
export const serialize = (layout, format = "json", precision) =>
  format === "packed" ? Graph.encodeLayout(layout, precision == null ? {} : { precision }) : JSON.stringify(layout) + "\n";

const FLAGS = { "--algorithm": "algorithm", "--routing": "routing", "--direction": "direction", "--node-sep": "nodeSep", "--layer-sep": "layerSep", "--shape": "shape", "--font-size": "fontSize", "--simplify": "simplify" };
const NUMERIC = new Set(["nodeSep", "layerSep", "fontSize", "simplify"]);

export function parseArgs(argv) {
  const o = { options: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" || a === "-o") o.out = argv[++i];
    else if (a === "--help" || a === "-h") o.help = true;
    else if (a === "--check") o.check = true;
    else if (a === "--format") { o.format = argv[++i]; if (o.format == null) throw new Error("--format needs a value"); }
    else if (a === "--precision") { o.precision = Number(argv[++i]); if (!(o.precision > 0 && o.precision <= 1)) throw new Error("--precision needs a number in (0, 1]"); }
    else if (FLAGS[a]) { const k = FLAGS[a], v = argv[++i]; if (v == null) throw new Error(`${a} needs a value`); o.options[k] = NUMERIC.has(k) ? Number(v) : v; }
    else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else if (!o.input) o.input = a;
    else throw new Error(`unexpected argument ${a}`);
  }
  return o;
}

export function run(argv = process.argv.slice(2), log = console.log) {
  const o = parseArgs(argv);
  if (o.help || !o.input) { log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter(l => l.startsWith("//")).map(l => l.slice(3)).join("\n")); return o.help ? 0 : 2; }
  const graph = readLayout(o.input);
  const format = formatOf(o.out, o.format);
  if (o.check) {
    if (!o.out) throw new Error("--check needs --out <layout.cgl|layout.json>");
    let current = null;
    try { current = readLayout(o.out); } catch { /* missing or unreadable: stale */ }
    const stale = Graph.isStale(current, graph, Object.keys(o.options).length ? o.options : undefined);
    log(stale ? `cracktro: ${o.out} is missing or stale for ${o.input}; run node graph/layout.mjs ${o.input} --out ${o.out}` : `cracktro: ${o.out} is up to date`);
    return stale ? 1 : 0;
  }
  if (graph && graph.format === Graph.FORMAT) {
    const data = serialize(graph, format, o.precision);
    if (o.out) writeFileSync(o.out, data); else process.stdout.write(data);
    (o.out ? log : console.error)(`cracktro: re-encoded ${o.input} as ${format} (${Buffer.byteLength(data)} bytes)${o.out ? ` -> ${o.out}` : ""}`);
    return 0;
  }
  const layout = Graph.layoutSync(msagl(), graph, o.options);
  const data = serialize(layout, format, o.precision);
  if (o.out) writeFileSync(o.out, data); else process.stdout.write(data);
  const e = layout.engine;
  (o.out ? log : console.error)(`cracktro: laid out ${layout.nodes.length} nodes, ${layout.edges.length} edges (${e.algorithm}, ${e.routing}) in ${e.ms} ms${o.out ? ` -> ${o.out}` : ""}${layout.diagnostics.length ? `; ${layout.diagnostics.length} diagnostics` : ""}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = run(); } catch (err) { console.error(`cracktro: ${err.message}`); process.exitCode = 1; }
}
