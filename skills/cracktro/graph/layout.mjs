#!/usr/bin/env node
// Precomputes a Cracktro graph layout offline with the vendored MSAGL (engine/msagl.js), so a slide with a massive graph
// loads a ready `cracktro-graph-layout` JSON instead of laying out in the browser. See graph.md.
//
//   node graph/layout.mjs <graph.json> [--out <layout.json>] [--algorithm auto|layered|mds|force]
//        [--routing auto|spline|bundled|straight|rectilinear|none] [--direction TB|LR|BT|RL]
//        [--node-sep <n>] [--layer-sep <n>] [--shape box|round|ellipse|circle|diamond|point] [--font-size <px>]
//        [--simplify <tolerance>] [--check]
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

const FLAGS = { "--algorithm": "algorithm", "--routing": "routing", "--direction": "direction", "--node-sep": "nodeSep", "--layer-sep": "layerSep", "--shape": "shape", "--font-size": "fontSize", "--simplify": "simplify" };
const NUMERIC = new Set(["nodeSep", "layerSep", "fontSize", "simplify"]);

export function parseArgs(argv) {
  const o = { options: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" || a === "-o") o.out = argv[++i];
    else if (a === "--help" || a === "-h") o.help = true;
    else if (a === "--check") o.check = true;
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
  const graph = JSON.parse(readFileSync(o.input, "utf8"));
  if (o.check) {
    if (!o.out) throw new Error("--check needs --out <layout.json>");
    let current = null;
    try { current = JSON.parse(readFileSync(o.out, "utf8")); } catch { /* missing or unreadable: stale */ }
    const stale = Graph.isStale(current, graph, Object.keys(o.options).length ? o.options : undefined);
    log(stale ? `cracktro: ${o.out} is missing or stale for ${o.input}; run node graph/layout.mjs ${o.input} --out ${o.out}` : `cracktro: ${o.out} is up to date`);
    return stale ? 1 : 0;
  }
  const layout = Graph.layoutSync(msagl(), graph, o.options);
  const json = JSON.stringify(layout);
  if (o.out) writeFileSync(o.out, json + "\n"); else process.stdout.write(json + "\n");
  const e = layout.engine;
  (o.out ? log : console.error)(`cracktro: laid out ${layout.nodes.length} nodes, ${layout.edges.length} edges (${e.algorithm}, ${e.routing}) in ${e.ms} ms${o.out ? ` -> ${o.out}` : ""}${layout.diagnostics.length ? `; ${layout.diagnostics.length} diagnostics` : ""}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = run(); } catch (err) { console.error(`cracktro: ${err.message}`); process.exitCode = 1; }
}
