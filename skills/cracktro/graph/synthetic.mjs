#!/usr/bin/env node
// A deterministic SYNTHETIC package-dependency graph for the starter deck's #feature-graph slide (see ../graph.md).
// Every package, team and dependency is invented: never present its numbers as measurements of a real codebase.
// Shape: eight teams of packages that mostly depend within their team, a handful of shared core packages that nearly
// everything reaches, and a payments island joined to the rest by exactly two bridges.
//
//   node <skill-dir>/graph/synthetic.mjs           precomputes its layout with the vendored MSAGL into
//                                                   engine/assets/graph/synthetic-deps.layout.json (the slide loads only that)
//   node <skill-dir>/graph/synthetic.mjs --check   exits 1 when that layout is missing or stale (its key no longer matches)
//   import { deps, facts } from "./synthetic.mjs"  (tests)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Graph, msagl } from "./layout.mjs";

export const ASSETS = fileURLToPath(new URL("../engine/assets/graph", import.meta.url));
export const LAYOUT_FILE = join(ASSETS, "synthetic-deps.layout.json");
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

function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The synthetic graph: { directed, nodes: [{ id, label, group }], edges: [[dependent, dependency]] }. */
export function deps(seed = 20261215) {
  const rnd = prng(seed);
  const pick = (/** @type {any[]} */ a) => a[Math.floor(rnd() * a.length)];
  const nodes = [], edges = [], seen = new Set(), byTeam = /** @type {Record<string, string[]>} */ ({});
  const node = (/** @type {string} */ team, /** @type {string} */ name) => {
    const id = `${team}/${name}`;
    if (seen.has(id)) return null;
    seen.add(id); nodes.push({ id, label: name, group: team }); (byTeam[team] ||= []).push(id);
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
  return { directed: true, nodes, edges };
}

/** Numbers the slide's captions quote, recomputed from the graph so the story cannot drift from the data. */
export function facts(g = deps()) {
  const dependents = new Map();
  for (const [a, b] of g.edges) dependents.set(b, (dependents.get(b) || 0) + 1);
  const team = (/** @type {string} */ id) => id.split("/")[0];
  const crossing = g.edges.filter(([a, b]) => (team(a) === "payments") !== (team(b) === "payments"));
  return {
    nodes: g.nodes.length, edges: g.edges.length, teams: TEAMS.length,
    hub: HUBS[0], hubDependents: dependents.get(HUBS[0]) || 0,
    payments: g.nodes.filter(n => n.group === "payments").length, paymentsBridges: crossing.length,
  };
}

const text = (/** @type {any} */ v) => JSON.stringify(v) + "\n";

export function main(argv = process.argv.slice(2)) {
  const g = deps();
  const check = argv.includes("--check");
  if (check) {
    const layout = existsSync(LAYOUT_FILE) ? JSON.parse(readFileSync(LAYOUT_FILE, "utf8")) : null;
    if (!Graph.isStale(layout, g, OPTIONS)) return 0;
    console.error(`synthetic: ${LAYOUT_FILE} is missing or stale; run node graph/synthetic.mjs`);
    return 1;
  }
  mkdirSync(ASSETS, { recursive: true });
  const layout = Graph.layoutSync(msagl(), g, OPTIONS);
  writeFileSync(LAYOUT_FILE, text(layout));
  console.log(`synthetic: ${g.nodes.length} nodes, ${g.edges.length} edges, ${layout.engine.algorithm}/${layout.engine.routing} in ${layout.engine.ms} ms`);
  console.log(`synthetic: ${JSON.stringify(facts(g))}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
