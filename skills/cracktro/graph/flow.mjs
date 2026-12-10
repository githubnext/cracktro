#!/usr/bin/env node
// A small SYNTHETIC release pipeline for the starter deck's #feature-graph-flow slide (see ../graph.md): a few dozen
// steps that the SVG renderer draws crisply, the counterpart of the massive WebGL demo in synthetic.mjs.
// Every step, stage and dependency is invented: never present it as a real project's pipeline.
// Shape: four stages (trigger, build, test, ship) flowing left to right, every check fanning into one publish gate.
//
//   node <skill-dir>/graph/flow.mjs           precomputes its layered layout with the vendored MSAGL into
//                                              engine/assets/graph/flow.layout.cgl when it is missing or stale
//                                              (--force re-lays out anyway), then compiles TOUR into flow.tour.json
//   node <skill-dir>/graph/flow.mjs --check   exits 1 when the layout or the tour is missing or stale
//   import { flow, facts, TOUR } from "./flow.mjs"  (tests)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Graph, msagl, readLayout, serialize } from "./layout.mjs";

export const ASSETS = fileURLToPath(new URL("../engine/assets/graph", import.meta.url));
export const LAYOUT_FILE = join(ASSETS, "flow.layout.cgl");
export const TOUR_FILE = join(ASSETS, "flow.tour.json");
// Layered (Sugiyama) left to right with spline routing: the right layout for a small directed flow, a fraction of a
// second offline.
export const OPTIONS = { algorithm: "layered", routing: "spline", direction: "LR", fontSize: 16, layerSep: 24, nodeSep: 8 };

export const STAGES = {
  trigger: ["push", "pull-request", "nightly", "release-tag"],
  build: ["checkout", "restore-cache", "install", "lint", "typecheck", "compile-web", "compile-api", "compile-worker", "bundle", "image-web", "image-api", "image-worker"],
  test: ["unit-web", "unit-api", "unit-worker", "integration", "contract", "e2e-chrome", "e2e-firefox", "a11y", "perf-budget", "secret-scan", "license-scan"],
  ship: ["sbom", "sign", "publish", "deploy-staging", "smoke", "canary", "approve", "deploy-prod", "notify", "changelog"],
};
// The gate every check must pass before anything ships.
export const GATE = "publish";
// Checks that gate publishing directly.
export const CHECKS = ["lint", "typecheck", ...STAGES.test, "sign"];

const EDGES = [
  ...STAGES.trigger.map(t => [t, "checkout"]),
  ["checkout", "restore-cache"], ["restore-cache", "install"],
  ...["lint", "typecheck", "compile-web", "compile-api", "compile-worker", "secret-scan", "license-scan"].map(s => ["install", s]),
  ["compile-web", "bundle"], ["bundle", "image-web"], ["compile-api", "image-api"], ["compile-worker", "image-worker"],
  ["compile-web", "unit-web"], ["compile-api", "unit-api"], ["compile-worker", "unit-worker"],
  ["image-api", "integration"], ["image-worker", "integration"], ["image-api", "contract"], ["image-web", "contract"],
  ["image-web", "e2e-chrome"], ["image-api", "e2e-chrome"], ["image-web", "e2e-firefox"], ["image-api", "e2e-firefox"],
  ["bundle", "a11y"], ["bundle", "perf-budget"],
  ["image-web", "sbom"], ["image-api", "sbom"], ["image-worker", "sbom"], ["license-scan", "sbom"], ["sbom", "sign"],
  ...CHECKS.map(c => [c, GATE]),
  [GATE, "deploy-staging"], ["deploy-staging", "smoke"], ["smoke", "canary"], ["canary", "approve"], ["release-tag", "approve"],
  ["approve", "deploy-prod"], ["deploy-prod", "notify"], ["deploy-prod", "changelog"],
];

/** The synthetic flow: { directed, nodes: [{ id, label, group }], edges: [[from, to]] }. */
export function flow() {
  const nodes = Object.entries(STAGES).flatMap(([group, ids]) => ids.map(id => ({ id, label: id, group })));
  return { directed: true, nodes, edges: EDGES.map(e => [...e]) };
}

/** Numbers the slide quotes, recomputed from the graph so the story cannot drift from the data. */
export function facts(g = flow()) {
  return {
    nodes: g.nodes.length, edges: g.edges.length, stages: Object.keys(STAGES).length,
    tests: STAGES.test.length, gateInputs: g.edges.filter(([, b]) => b === GATE).length,
  };
}

// The #feature-graph-flow tour, one stop per press, precompiled into TOUR_FILE with MSAGL. Its numbers match facts()
// and the path runs from a push to production through the gate (graph.test.mjs checks both).
export const TOUR = {
  start: { caption: "37 synthetic pipeline steps and 57 dependencies in four stages, laid out left to right and drawn as SVG." },
  stops: [
    { group: "test", select: STAGES.test, caption: "The test stage: 11 checks run side by side once the build is done." },
    { node: GATE, neighbors: true, select: GATE, caption: "Publish waits on 14 checks; any one of them can stop a release." },
    { path: ["push", GATE, "deploy-prod"], select: ["push", "deploy-prod"], caption: "One push, followed through the publish gate, staging and a canary to production." },
  ],
  directed: true,
};

export function main(argv = process.argv.slice(2)) {
  const g = flow();
  const current = existsSync(LAYOUT_FILE) ? readLayout(LAYOUT_FILE) : null;
  const stale = Graph.isStale(current, g, OPTIONS);
  if (argv.includes("--check")) {
    const tour = existsSync(TOUR_FILE) ? JSON.parse(readFileSync(TOUR_FILE, "utf8")) : null;
    const bad = [stale && LAYOUT_FILE, !stale && Graph.isTourStale(tour, current, TOUR) && TOUR_FILE].filter(Boolean);
    for (const f of bad) console.error(`flow: ${f} is missing or stale; run node graph/flow.mjs`);
    return bad.length ? 1 : 0;
  }
  mkdirSync(ASSETS, { recursive: true });
  let layout = current;
  if (stale || argv.includes("--force")) {
    layout = Graph.layoutSync(msagl(), g, OPTIONS);
    writeFileSync(LAYOUT_FILE, serialize(layout, "packed"));
    layout = readLayout(LAYOUT_FILE);
    console.log(`flow: ${g.nodes.length} nodes, ${g.edges.length} edges, ${layout.engine.algorithm}/${layout.engine.routing} in ${layout.engine.ms} ms`);
  }
  const tour = Graph.tourSync(msagl(), layout, TOUR);
  writeFileSync(TOUR_FILE, JSON.stringify(tour) + "\n");
  console.log(`flow: tour of ${tour.stops.length} stops (${tour.stops.filter((/** @type {any} */ t) => t.route).length} routed) -> ${TOUR_FILE}`);
  console.log(`flow: ${JSON.stringify(facts(g))}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
