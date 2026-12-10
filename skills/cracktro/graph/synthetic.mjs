#!/usr/bin/env node
// A deterministic SYNTHETIC package-dependency graph for the starter deck's #feature-graph slide (see ../graph.md).
// Every package, team and dependency is invented: never present its numbers as measurements of a real codebase.
// Shape: eight teams of packages that mostly depend within their team, a handful of shared core packages that nearly
// everything reaches, and a payments island joined to the rest by exactly two bridges.
//
//   node <skill-dir>/graph/synthetic.mjs           precomputes its layout with the vendored MSAGL into
//                                                   engine/assets/graph/synthetic-deps.layout.cgl (packed; the slide loads only that)
//                                                   when it is missing or stale (--force re-lays out anyway), then compiles
//                                                   the slide's TOUR into engine/assets/graph/synthetic-deps.tour.json
//   node <skill-dir>/graph/synthetic.mjs --check   exits 1 when the layout or the tour is missing or stale
//   import { deps, facts, TOUR } from "./synthetic.mjs"  (tests)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Graph, msagl, readLayout, serialize } from "./layout.mjs";

export const ASSETS = fileURLToPath(new URL("../engine/assets/graph", import.meta.url));
export const LAYOUT_FILE = join(ASSETS, "synthetic-deps.layout.cgl");
export const TOUR_FILE = join(ASSETS, "synthetic-deps.tour.json");
// Layout options for the precomputed file; the slide reuses them when it has to lay out again. Bundled routing merges
// parallel dependencies into shared trunks (about a minute offline for this graph, too slow for a live worker), and
// simplify drops routed points within 2 layout units of the drawn line to keep the file small.
export const OPTIONS = { algorithm: "mds", routing: "bundled", simplify: 2 };

export const TEAMS = ["core", "web", "data", "search", "mobile", "infra", "ml", "payments"];
const SIZE = { core: 60, web: 420, data: 380, search: 300, mobile: 360, infra: 320, ml: 280, payments: 280 };
const WORDS = ["api", "auth", "cache", "cli", "codec", "config", "cron", "diff", "feed", "flags", "gate", "graph", "hash", "index", "ingest",
  "kit", "ledger", "lint", "log", "mail", "map", "meter", "parse", "pipe", "pool", "proto", "queue", "rank", "retry", "route", "rpc",
  "schema", "shard", "sink", "sync", "table", "trace", "ui", "vault", "view"];
// Core packages that nearly everything depends on, most-used first.
export const HUBS = ["core/log", "core/config", "core/http", "core/trace"];
// The only dependencies that cross into or out of payments.
export const BRIDGES = [["payments/ledger", "core/log"], ["web/checkout", "payments/api"]];
// A Cracktro Octicon per team (CracktroDeck.aw.icons), drawn in each package's node chip before its label; the core
// hubs are stars and the packages at either end of a payments bridge are branches.
export const ICONS = { core: "package", web: "globe", data: "file", search: "tag", mobile: "person", infra: "shieldCheck", ml: "copilot", payments: "lock" };
// One maintainer per team, alternating the deck's mascots (CracktroGraph.MASCOTS): a round avatar node that maintains
// the team's first package. People are not packages, so facts() leaves them and their edges out.
export const MAINTAINERS = TEAMS.map((team, i) => ({ id: `${team}/@${i % 2 ? "ducky" : "mona"}`, team, mascot: i % 2 ? "ducky" : "mona" }));
export const isPerson = (/** @type {string} */ id) => id.includes("/@");
const iconOf = (/** @type {string} */ id) => HUBS.includes(id) ? "star" : BRIDGES.flat().includes(id) ? "branch" : ICONS[/** @type {keyof typeof ICONS} */ (id.split("/")[0])];

// The #feature-graph tour, one stop per press, precompiled into TOUR_FILE with MSAGL (pageRank, shortest drawn paths
// and a camera route along the routed edge curves). Its numbers match facts(), MSAGL's pageRank top four are HUBS,
// and the path crosses both BRIDGES (graph.test.mjs checks all three).
export const TOUR = {
  // The state the slide opens in, before the first press: zoomed in on the dense middle of the graph rather than the
  // whole, mostly empty, bounding box, with nothing selected.
  start: { view: { x: 10664, y: -6900, w: 5104, h: 5626 }, caption: "2,400 synthetic packages and 3,852 dependencies, in eight teams, each with a Mona or Ducky maintainer: one precomputed layout, drawn with WebGL." },
  stops: [
    { rank: 4, select: HUBS, caption: "MSAGL's pageRank finds the four core hubs that almost every team leans on: log, config, http and trace." },
    { node: "core/log", neighbors: true, select: "core/log", caption: "core/log: 297 packages depend on it directly, so one change here reaches every team." },
    {
      group: "payments",
      path: ["web/checkout", "payments/api", "payments/ledger", "core/log"],
      select: BRIDGES.flat(),
      caption: "Payments is an island of 280 packages: only two dependencies cross its border.",
    },
  ],
};

function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * The synthetic graph: { directed, nodes: [{ id, label, group, icon } | { id, label, group, mascot }], edges:
 * [[dependent, dependency] | [maintainer, package]] }.
 */
export function deps(seed = 20261215) {
  const rnd = prng(seed);
  const pick = (/** @type {any[]} */ a) => a[Math.floor(rnd() * a.length)];
  const nodes = [], edges = [], seen = new Set(), byTeam = /** @type {Record<string, string[]>} */ ({});
  const node = (/** @type {string} */ team, /** @type {string} */ name) => {
    const id = `${team}/${name}`;
    if (seen.has(id)) return null;
    seen.add(id); nodes.push({ id, label: name, group: team, icon: iconOf(id) }); (byTeam[team] ||= []).push(id);
    return id;
  };
  const edge = (/** @type {string} */ a, /** @type {string} */ b) => { const k = `${a}>${b}`; if (a !== b && !seen.has(k)) { seen.add(k); edges.push([a, b]); } };
  for (const h of HUBS) node("core", h.slice(5));
  for (const [a, b] of BRIDGES) for (const id of [a, b]) if (id.startsWith("payments/") || !id.startsWith("core/")) node(id.split("/")[0], id.split("/")[1]);
  for (const team of TEAMS) {
    while ((byTeam[team]?.length || 0) < SIZE[team]) {
      const id = node(team, `${pick(WORDS)}-${pick(WORDS)}${rnd() < 0.5 ? "" : `-${Math.floor(rnd() * 90) + 10}`}`);
      if (!id) continue;
      const own = byTeam[team];
      // Preferential attachment inside the team: early packages become the team's own hubs.
      const n = 1 + (rnd() < 0.35 ? 1 : 0);
      for (let i = 0; i < n && own.length > 1; i++) edge(id, own[Math.floor(own.length * rnd() * rnd())]);
      if (team === "payments") continue;
      if (rnd() < 0.3) edge(id, HUBS[Math.min(HUBS.length - 1, Math.floor(rnd() * rnd() * HUBS.length * 1.6))]);
      if (team !== "core" && rnd() < 0.04) {
        const other = pick(TEAMS.filter(t => t !== team && t !== "payments" && t !== "core"));
        if (byTeam[other]?.length) edge(id, pick(byTeam[other].slice(0, 12)));
      }
    }
  }
  for (const [a, b] of BRIDGES) edge(a, b);
  for (const m of MAINTAINERS) { nodes.push({ id: m.id, label: m.mascot, group: m.team, mascot: m.mascot }); edge(m.id, byTeam[m.team][0]); }
  return { directed: true, nodes, edges };
}

/** Numbers the slide's captions quote, recomputed from the graph so the story cannot drift from the data. */
export function facts(g = deps()) {
  const dependents = new Map(), packages = g.nodes.filter(n => !isPerson(n.id)), dependencies = g.edges.filter(([a]) => !isPerson(a));
  for (const [a, b] of dependencies) dependents.set(b, (dependents.get(b) || 0) + 1);
  const team = (/** @type {string} */ id) => id.split("/")[0];
  const crossing = dependencies.filter(([a, b]) => (team(a) === "payments") !== (team(b) === "payments"));
  return {
    nodes: packages.length, edges: dependencies.length, teams: TEAMS.length, maintainers: g.nodes.length - packages.length,
    hub: HUBS[0], hubDependents: dependents.get(HUBS[0]) || 0,
    payments: packages.filter(n => n.group === "payments").length, paymentsBridges: crossing.length,
  };
}

export function main(argv = process.argv.slice(2)) {
  const g = deps();
  const current = existsSync(LAYOUT_FILE) ? readLayout(LAYOUT_FILE) : null;
  const stale = Graph.isStale(current, g, OPTIONS);
  if (argv.includes("--check")) {
    const tour = existsSync(TOUR_FILE) ? JSON.parse(readFileSync(TOUR_FILE, "utf8")) : null;
    const bad = [stale && LAYOUT_FILE, !stale && Graph.isTourStale(tour, current, TOUR) && TOUR_FILE].filter(Boolean);
    for (const f of bad) console.error(`synthetic: ${f} is missing or stale; run node graph/synthetic.mjs`);
    return bad.length ? 1 : 0;
  }
  mkdirSync(ASSETS, { recursive: true });
  let layout = current;
  if (stale || argv.includes("--force")) {
    layout = Graph.layoutSync(msagl(), g, OPTIONS);
    writeFileSync(LAYOUT_FILE, serialize(layout, "packed"));
    layout = readLayout(LAYOUT_FILE);
    console.log(`synthetic: ${g.nodes.length} nodes, ${g.edges.length} edges, ${layout.engine.algorithm}/${layout.engine.routing} in ${layout.engine.ms} ms`);
  }
  const tour = Graph.tourSync(msagl(), layout, TOUR);
  writeFileSync(TOUR_FILE, JSON.stringify(tour) + "\n");
  console.log(`synthetic: tour of ${tour.stops.length} stops (${tour.stops.filter((/** @type {any} */ t) => t.route).length} routed) -> ${TOUR_FILE}`);
  console.log(`synthetic: ${JSON.stringify(facts(g))}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
