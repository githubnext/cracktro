#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Exports a CodeGraph (colbymchenry/codegraph) index as graph.md input, in the same shape as `lsp/lsp.mjs graph`:
// { directed, source, coverage, nodes, edges, callSites }. Read-only: it opens .codegraph/codegraph.db with node:sqlite
// (Node 22.5+) and never runs codegraph itself. See ../codegraph.md.
//
//   node <skill-dir>/graph/codegraph-export.mjs <repo> [--level file|symbol] [--kinds calls,imports]
//        [--include <path prefix>]... [--no-tests] [--out graph.json]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const KINDS = ["calls", "imports", "extends", "implements", "instantiates", "references"];
const CALLABLE = new Set(["function", "method", "constructor", "component", "route"]);
// Usual test locations across languages; files the graph should usually leave out of an architecture view.
const TEST = /(^|\/)(tests?|__tests__|testdata|spec)\/|[._-](test|spec)\.[^/]+$|_test\.go$|(^|\/)test_[^/]+\.py$/;

/**
 * @param {string} db path to codegraph.db
 * @param {{ level?: "file" | "symbol", kinds?: string[], include?: string[], noTests?: boolean }} [options]
 */
export async function exportGraph(db, { level = "file", kinds = ["calls"], include = [], noTests = false } = {}) {
  for (const kind of kinds) if (!KINDS.includes(kind)) throw new Error(`unknown edge kind ${kind}; use ${KINDS.join(", ")}`);
  const { DatabaseSync } = await import("node:sqlite");
  const sql = new DatabaseSync(db, { readOnly: true });
  try {
    const keep = (/** @type {string} */ path) => (!include.length || include.some(prefix => path.startsWith(prefix))) && !(noTests && TEST.test(path));
    const rows = /** @type {any[]} */ (sql.prepare(`
      select e.kind, s.id sid, s.name sname, s.kind skind, s.file_path spath, s.start_line sline,
             t.id tid, t.name tname, t.kind tkind, t.file_path tpath, t.start_line tline
      from edges e join nodes s on s.id = e.source join nodes t on t.id = e.target
      where e.kind in (${kinds.map(() => "?").join(", ")})`).all(...kinds));
    /** @type {Map<string, { id: string, label: string, kind: string, path: string, line: number }>} */
    const nodes = new Map();
    /** @type {Map<string, [string, string, number]>} */
    const edges = new Map();
    let skipped = 0;
    const nodeFor = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ kind, /** @type {string} */ path, /** @type {number} */ line) =>
      level === "file" ? { id: path, label: path.slice(path.lastIndexOf("/") + 1), kind: "file", path, line: 1 } : { id, label: name, kind, path, line };
    for (const r of rows) {
      if (!keep(r.spath) || !keep(r.tpath)) {
        skipped++;
        continue;
      }
      if (level === "symbol" && r.kind === "calls" && !(CALLABLE.has(r.skind) && CALLABLE.has(r.tkind))) continue;
      const from = nodeFor(r.sid, r.sname, r.skind, r.spath, r.sline);
      const to = nodeFor(r.tid, r.tname, r.tkind, r.tpath, r.tline);
      if (from.id === to.id) continue;
      nodes.set(from.id, from);
      nodes.set(to.id, to);
      const key = `${from.id}\0${to.id}`;
      const edge = edges.get(key) ?? [from.id, to.id, 0];
      edge[2]++;
      edges.set(key, edge);
    }
    const stats = /** @type {any} */ (sql.prepare("select (select count(*) from files) files, (select count(*) from nodes) nodes, (select count(*) from edges) edges").get());
    const sorted = [...nodes.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
    const ordered = [...edges.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
    return {
      directed: true,
      source: { tool: "codegraph", level, kinds },
      coverage: { indexedFiles: stats.files, indexedNodes: stats.nodes, indexedEdges: stats.edges, outOfScopeEdges: skipped },
      nodes: sorted.map(node => ({ id: node.id, label: node.label, group: node.path.includes("/") ? node.path.slice(0, node.path.lastIndexOf("/")) : ".", data: { kind: node.kind, path: node.path, line: node.line } })),
      edges: ordered.map(([from, to]) => [from, to]),
      // Merged CodeGraph edges per graph edge, aligned with `edges`.
      callSites: ordered.map(edge => edge[2]),
    };
  } finally {
    sql.close();
  }
}

if (isMain(import.meta.url)) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      level: { type: "string", default: "file" },
      kinds: { type: "string", default: "calls" },
      include: { type: "string", multiple: true, default: [] },
      "no-tests": { type: "boolean", default: false },
      out: { type: "string" },
    },
  });
  const repo = positionals[0] ?? ".";
  if (values.level !== "file" && values.level !== "symbol") throw new Error("--level is file or symbol");
  const graph = await exportGraph(join(repo, ".codegraph", "codegraph.db"), {
    level: values.level,
    kinds: values.kinds.split(","),
    include: values.include,
    noTests: values["no-tests"],
  });
  const text = JSON.stringify(graph);
  if (values.out) writeFileSync(values.out, text + "\n");
  else process.stdout.write(text + "\n");
  process.stderr.write(`${graph.nodes.length} nodes, ${graph.edges.length} edges (${graph.coverage.outOfScopeEdges} out of scope)\n`);
}
