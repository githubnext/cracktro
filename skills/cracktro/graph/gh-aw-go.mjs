#!/usr/bin/env node
// The starter deck's #feature-graph data: the REAL file-level dependency graph of github/gh-aw's Go code (see ../graph.md
// Starter demo). gh-aw-go.json is a snapshot extracted with gopls through ../lsp/lsp.mjs (../lsp.md): one node per
// non-test Go file that takes part in at least one call between gh-aw's own files, one edge [caller, callee] per pair
// of files where a function in the first calls a function in the second. Its `source` records the commit and server.
//
//   node <skill-dir>/graph/gh-aw-go.mjs           precomputes its layout with the vendored MSAGL into
//                                                  engine/assets/graph/gh-aw-go.layout.cgl (packed; the slide loads only that)
//                                                  when it is missing or stale (--force re-lays out anyway, about 8 minutes),
//                                                  then compiles the slide's TOUR into engine/assets/graph/gh-aw-go.tour.json
//   node <skill-dir>/graph/gh-aw-go.mjs --check   exits 1 when the layout or the tour is missing or stale
//   node <skill-dir>/graph/gh-aw-go.mjs --refresh <gh-aw checkout> [--tools <dir>]
//                                                  re-extracts gh-aw-go.json with gopls first (about 2 minutes); then update
//                                                  HUBS, COMPILE_PATH and the captions to the new numbers
//   import { deps, facts, TOUR } from "./gh-aw-go.mjs"  (tests)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Graph, msagl, readLayout, serialize } from "./layout.mjs";

export const ASSETS = fileURLToPath(new URL("../engine/assets/graph", import.meta.url));
export const DATA_FILE = fileURLToPath(new URL("gh-aw-go.json", import.meta.url));
export const LAYOUT_FILE = join(ASSETS, "gh-aw-go.layout.cgl");
export const TOUR_FILE = join(ASSETS, "gh-aw-go.tour.json");
// Layout options for the precomputed file; the slide reuses them when it has to lay out again. Bundled routing merges
// parallel dependencies into shared trunks (about 8 minutes offline for 11,120 edges, far too slow for a live worker),
// and simplify drops routed points within 2 layout units of the drawn line to keep the file small.
export const OPTIONS = { algorithm: "mds", routing: "bundled", simplify: 2 };

// Eight groups (graph.md: keep groups to 8 or fewer) folded from gh-aw's package directories.
export const GROUPS = ["workflow", "cli", "parser", "linters", "console", "util", "other", "cmd"];
/** @param {string} file */
export const groupOf = file => {
  const [top, pkg] = file.split("/");
  if (top !== "pkg") return "cmd";
  if (["workflow", "cli", "parser", "linters"].includes(pkg)) return pkg;
  if (["console", "logger", "tty", "styles", "envutil"].includes(pkg)) return "console";
  if (/util$/.test(pkg) || pkg === "constants" || pkg === "types") return "util";
  return "other";
};
// The four files MSAGL's pageRank ranks highest, most-called first (graph.test.mjs checks the tour agrees).
export const HUBS = ["pkg/logger/logger.go", "pkg/console/console.go", "pkg/linters/internal/astutil/astutil.go", "pkg/linters/internal/analyzerutil/analyzerutil.go"];
// A shortest chain of calls from the gh-aw CLI's entry point to the workflow compiler.
export const COMPILE_PATH = ["cmd/gh-aw/main.go", "pkg/cli/compile_orchestrator.go", "pkg/cli/compile_validation.go", "pkg/workflow/compiler.go"];

// The #feature-graph tour, one stop per press, precompiled into TOUR_FILE with MSAGL (pageRank, shortest drawn paths
// and a camera route along the routed edge curves). Its numbers match facts(), MSAGL's pageRank top four are HUBS,
// and the path follows COMPILE_PATH (graph.test.mjs checks all three).
export const TOUR = {
  // The state the slide opens in, before the first press: zoomed in on the dense middle of the graph rather than the
  // whole bounding box, with nothing selected.
  start: { view: { x: 4200, y: -6160, w: 7000, h: 5600 }, caption: "gh-aw's Go code: 1,937 files and 11,120 call dependencies between them, extracted with gopls. One precomputed layout, drawn with WebGL." },
  stops: [
    { rank: 4, select: HUBS, caption: "MSAGL's pageRank finds the four files everything leans on: the logger, the console and two shared linter helpers." },
    { node: HUBS[0], neighbors: true, select: HUBS[0], caption: "pkg/logger/logger.go: 1,132 files call into it directly, more than half of the codebase." },
    {
      path: COMPILE_PATH,
      select: [COMPILE_PATH[0], COMPILE_PATH[COMPILE_PATH.length - 1]],
      caption: "From the CLI's main.go to the workflow compiler in three calls, through the 711-file cli package into the 839-file workflow package.",
    },
  ],
};

/** @returns {{ source: Record<string, any>, files: string[], edges: [number, number][] }} */
export const snapshot = () => JSON.parse(readFileSync(DATA_FILE, "utf8"));

/** The graph: { directed, nodes: [{ id, label, group }], edges: [[caller file, callee file]] }, in gopls's order. */
export function deps(data = snapshot()) {
  const nodes = data.files.map(id => ({ id, label: id.split("/").pop() || id, group: groupOf(id) }));
  return { directed: true, nodes, edges: data.edges.map(([a, b]) => [data.files[a], data.files[b]]) };
}

/** Numbers the slide's captions quote, recomputed from the graph so the story cannot drift from the data. */
export function facts(g = deps()) {
  const dependents = new Map(), size = /** @type {Record<string, number>} */ ({});
  for (const [, b] of g.edges) dependents.set(b, (dependents.get(b) || 0) + 1);
  for (const n of g.nodes) size[n.group] = (size[n.group] || 0) + 1;
  const top = [...dependents].sort((a, b) => b[1] - a[1])[0];
  return {
    nodes: g.nodes.length, edges: g.edges.length, groups: Object.keys(size).length,
    hub: top[0], hubDependents: top[1], workflow: size.workflow, cli: size.cli, compileHops: COMPILE_PATH.length - 1,
  };
}

/** Re-extract DATA_FILE from a gh-aw checkout with gopls (../lsp/lsp.mjs graph --level file). */
function refresh(/** @type {string} */ root, /** @type {string | undefined} */ tools) {
  const lsp = fileURLToPath(new URL("../lsp/lsp.mjs", import.meta.url));
  const args = [lsp, "graph", "--root", root, "--lang", "go", "--no-tests", "--level", "file", "--max-files", "100000", "--max-symbols", "1000000"];
  if (tools) args.push("--tools", tools);
  const g = JSON.parse(execFileSync(process.execPath, args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "inherit"] }));
  const git = (/** @type {string[]} */ a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8" }).trim();
  const files = g.nodes.map((/** @type {{ id: string }} */ n) => n.id);
  const ix = new Map(files.map((/** @type {string} */ f, /** @type {number} */ i) => [f, i]));
  const edges = g.edges.map((/** @type {string[]} */ [a, b]) => [ix.get(a), ix.get(b)]);
  const source = { repository: "github/gh-aw", commit: git(["rev-parse", "HEAD"]), date: git(["log", "-1", "--format=%cs"]), server: snapshot().source.server, command: "node lsp/lsp.mjs graph --lang go --no-tests --level file", coverage: g.coverage };
  writeFileSync(DATA_FILE, JSON.stringify({ source, files, edges }) + "\n");
  console.log(`gh-aw-go: ${files.length} files, ${edges.length} edges at ${source.commit} -> ${DATA_FILE}`);
}

export function main(argv = process.argv.slice(2)) {
  const at = argv.indexOf("--refresh");
  if (at >= 0) refresh(argv[at + 1], argv.includes("--tools") ? argv[argv.indexOf("--tools") + 1] : undefined);
  const g = deps();
  const current = existsSync(LAYOUT_FILE) ? readLayout(LAYOUT_FILE) : null;
  const stale = Graph.isStale(current, g, OPTIONS);
  if (argv.includes("--check")) {
    const tour = existsSync(TOUR_FILE) ? JSON.parse(readFileSync(TOUR_FILE, "utf8")) : null;
    const bad = [stale && LAYOUT_FILE, !stale && Graph.isTourStale(tour, current, TOUR) && TOUR_FILE].filter(Boolean);
    for (const f of bad) console.error(`gh-aw-go: ${f} is missing or stale; run node graph/gh-aw-go.mjs`);
    return bad.length ? 1 : 0;
  }
  mkdirSync(ASSETS, { recursive: true });
  let layout = current;
  if (stale || argv.includes("--force")) {
    layout = Graph.layoutSync(msagl(), g, OPTIONS);
    writeFileSync(LAYOUT_FILE, serialize(layout, "packed"));
    layout = readLayout(LAYOUT_FILE);
    console.log(`gh-aw-go: ${g.nodes.length} nodes, ${g.edges.length} edges, ${layout.engine.algorithm}/${layout.engine.routing} in ${layout.engine.ms} ms`);
  }
  const tour = Graph.tourSync(msagl(), layout, TOUR);
  writeFileSync(TOUR_FILE, JSON.stringify(tour) + "\n");
  console.log(`gh-aw-go: tour of ${tour.stops.length} stops (${tour.stops.filter((/** @type {any} */ t) => t.route).length} routed) -> ${TOUR_FILE}`);
  console.log(`gh-aw-go: ${JSON.stringify(facts(g))}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
