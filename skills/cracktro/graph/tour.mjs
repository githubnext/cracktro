#!/usr/bin/env node
// Precompiles a Cracktro graph tour offline with the vendored MSAGL (engine/msagl.js): resolves every stop of a tour
// spec against a precomputed layout (graph/layout.mjs output) into a `cracktro-graph-tour` JSON, with shortest drawn
// paths, MSAGL curve routes for the camera and pageRank-ranked stops. See graph.md.
//
//   node graph/tour.mjs <layout.cgl|layout.json> <tour-spec.json> [--out <tour.json>] [--check]
//
// The spec is an array of stops or { stops, directed }. The tour records a key of the layout and the spec
// (CracktroGraph.tourKey); a slide reuses it while it matches the layout and recompiles it in its worker when not.
// --check (with --out) exits 1 when the tour file is missing or stale for this layout and spec, for CI.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Graph, msagl } from "./layout.mjs";

export function run(argv = process.argv.slice(2), log = console.log) {
  const o = { files: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" || a === "-o") o.out = argv[++i];
    else if (a === "--check") o.check = true;
    else if (a === "--help" || a === "-h") o.help = true;
    else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else o.files.push(a);
  }
  if (o.help || o.files.length !== 2) { log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter(l => l.startsWith("//")).map(l => l.slice(3)).join("\n")); return o.help ? 0 : 2; }
  const [layoutFile, specFile] = o.files;
  const layout = Graph.validateLayout(Graph.decodeLayout(readFileSync(layoutFile)));
  const spec = JSON.parse(readFileSync(specFile, "utf8"));
  if (o.check) {
    if (!o.out) throw new Error("--check needs --out <tour.json>");
    let current = null;
    try { current = JSON.parse(readFileSync(o.out, "utf8")); } catch { /* missing or unreadable: stale */ }
    const stale = Graph.isTourStale(current, layout, spec);
    log(stale ? `cracktro: ${o.out} is missing or stale; run node graph/tour.mjs ${layoutFile} ${specFile} --out ${o.out}` : `cracktro: ${o.out} is up to date`);
    return stale ? 1 : 0;
  }
  const tour = Graph.tourSync(msagl(), layout, spec);
  const json = JSON.stringify(tour);
  if (o.out) writeFileSync(o.out, json + "\n"); else process.stdout.write(json + "\n");
  (o.out ? log : console.error)(`cracktro: compiled ${tour.stops.length} stops (${tour.stops.filter(s => s.route).length} routed)${o.out ? ` -> ${o.out}` : ""}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = run(); } catch (err) { console.error(`cracktro: ${err.message}`); process.exitCode = 1; }
}
