#!/usr/bin/env node
// Eval for ../lsp.md: runs lsp.mjs against real TypeScript, Python and Go servers on the fixtures in
// ./fixtures and scores each query against hand-checked ground truth. Servers come from --tools or
// CRACKTRO_LSP_TOOLS (see lsp.md "Install"). Languages whose server is missing are reported as blocked.
// Usage: CRACKTRO_LSP_TOOLS=/path/to/tools node skills/cracktro/lsp/eval.mjs [--lang go] [--json]

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { main, resolveServer, SERVERS } from "./lsp.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** Ground truth. `sumOfSquares` passes `square` as a value in TypeScript, so that is a reference, not a call. */
export const CASES = {
  typescript: {
    root: "fixtures/ts",
    math: "src/math.ts",
    stats: "src/stats.ts",
    caller: "Stats.sum",
    edges: [
      ["src/math.ts#square", "src/math.ts#multiply"],
      ["src/stats.ts#Stats.sum", "src/math.ts#add"],
      ["src/stats.ts#Stats.sumOfSquares", "src/stats.ts#Stats.sum"],
      ["src/stats.ts#report", "src/stats.ts#Stats"],
      ["src/stats.ts#report", "src/stats.ts#Stats.sum"],
      ["src/stats.ts#report", "src/stats.ts#Stats.sumOfSquares"],
    ],
    addRefs: ["src/math.ts:1", "src/stats.ts:1", "src/stats.ts:5"],
    addCall: "5:44",
  },
  python: {
    root: "fixtures/py",
    math: "app/math.py",
    stats: "app/stats.py",
    caller: "Stats.sum",
    edges: [
      ["app/math.py#square", "app/math.py#multiply"],
      ["app/stats.py#Stats.sum", "app/math.py#add"],
      ["app/stats.py#Stats.sum_of_squares", "app/math.py#square"],
      ["app/stats.py#Stats.sum_of_squares", "app/stats.py#Stats.sum"],
      ["app/stats.py#report", "app/stats.py#Stats"],
      ["app/stats.py#report", "app/stats.py#Stats.sum"],
      ["app/stats.py#report", "app/stats.py#Stats.sum_of_squares"],
    ],
    addRefs: ["app/math.py:1", "app/stats.py:1", "app/stats.py:8"],
    addCall: "8:21",
  },
  go: {
    root: "fixtures/go",
    math: "shapes/math.go",
    stats: "shapes/stats.go",
    caller: "(Stats).Sum",
    edges: [
      ["shapes/math.go#Square", "shapes/math.go#multiply"],
      ["shapes/stats.go#(Stats).Sum", "shapes/math.go#Add"],
      ["shapes/stats.go#(Stats).SumOfSquares", "shapes/math.go#Square"],
      ["shapes/stats.go#(Stats).SumOfSquares", "shapes/stats.go#(Stats).Sum"],
      ["shapes/stats.go#Report", "shapes/stats.go#(Stats).Sum"],
      ["shapes/stats.go#Report", "shapes/stats.go#(Stats).SumOfSquares"],
    ],
    addRefs: ["shapes/math.go:3", "shapes/stats.go:10"],
    addCall: "10:11",
  },
};

async function run(/** @type {string[]} */ argv) {
  let out = "";
  await main(argv, text => (out += text));
  return JSON.parse(out);
}

/** @param {string} language @param {string | undefined} tools */
export async function evaluate(language, tools) {
  const c = CASES[language];
  const root = join(here, c.root);
  const base = ["--root", root, "--lang", language, ...(tools ? ["--tools", tools] : [])];
  const addName = language === "go" ? "Add" : "add";
  const multiplyName = language === "go" ? "multiply" : "multiply";
  /** @type {{ check: string, pass: boolean, detail: string, ms: number }[]} */
  const results = [];
  const check = async (/** @type {string} */ name, /** @type {() => Promise<[boolean, string]>} */ fn) => {
    const started = Date.now();
    try {
      const [pass, detail] = await fn();
      results.push({ check: name, pass, detail, ms: Date.now() - started });
    } catch (error) {
      results.push({ check: name, pass: false, detail: /** @type {Error} */ (error).message.split("\n")[0], ms: Date.now() - started });
    }
  };

  await check("symbols", async () => {
    const rows = await run(["symbols", c.stats, ...base]);
    const names = rows.map((/** @type {any} */ row) => row.qualified);
    return [names.includes(c.caller), names.join(", ")];
  });
  await check("find", async () => {
    const { results: rows } = await run(["find", multiplyName, ...base]);
    const hit = rows.find((/** @type {any} */ row) => row.name === multiplyName && row.path === c.math);
    return [Boolean(hit), hit ? `${hit.path}:${hit.line}` : JSON.stringify(rows).slice(0, 200)];
  });
  await check("def", async () => {
    const { locations } = await run(["def", c.stats, c.addCall, ...base]);
    const ok = locations.some((/** @type {any} */ l) => `${l.path}:${l.line}` === c.addRefs[0]);
    return [ok, locations.map((/** @type {any} */ l) => `${l.path}:${l.line}`).join(", ")];
  });
  await check("refs", async () => {
    const { locations } = await run(["refs", c.math, addName, ...base]);
    const got = locations.map((/** @type {any} */ l) => `${l.path}:${l.line}`).sort();
    return [JSON.stringify(got) === JSON.stringify([...c.addRefs].sort()), got.join(", ")];
  });
  await check("calls-in", async () => {
    const { roots } = await run(["calls", c.math, addName, "--direction", "in", ...base]);
    const callers = roots.flatMap((/** @type {any} */ r) => r.callers ?? []).map((/** @type {any} */ r) => r.name);
    return [callers.some((/** @type {string} */ name) => c.caller.endsWith(name) || name.endsWith(c.caller.split(".").pop() ?? "")), callers.join(", ")];
  });
  await check("graph", async () => {
    const graph = await run(["graph", ...base]);
    const got = new Set(graph.edges.map((/** @type {string[]} */ e) => `${e[0]} -> ${e[1]}`));
    const want = new Set(c.edges.map(e => `${e[0]} -> ${e[1]}`));
    const missing = [...want].filter(e => !got.has(e));
    const extra = [...got].filter(e => !want.has(e));
    const recall = (want.size - missing.length) / want.size;
    const precision = got.size ? (got.size - extra.length) / got.size : 0;
    return [missing.length === 0 && extra.length === 0, `precision ${precision.toFixed(2)} recall ${recall.toFixed(2)}${missing.length ? ` missing: ${missing.join("; ")}` : ""}${extra.length ? ` extra: ${extra.join("; ")}` : ""}`];
  });
  return results;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { values } = parseArgs({ options: { lang: { type: "string", multiple: true }, tools: { type: "string" }, json: { type: "boolean", default: false } } });
  const tools = values.tools ?? process.env.CRACKTRO_LSP_TOOLS;
  const report = {};
  let failed = 0;
  for (const language of values.lang ?? Object.keys(CASES)) {
    if (!resolveServer(SERVERS[language], tools)) {
      report[language] = { blocked: `${SERVERS[language].bin} not found; ${SERVERS[language].install}` };
      continue;
    }
    const results = await evaluate(language, tools);
    failed += results.filter(r => !r.pass).length;
    report[language] = results;
  }
  if (values.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else
    for (const [language, results] of Object.entries(report)) {
      process.stdout.write(`\n${language}\n`);
      if (!Array.isArray(results)) process.stdout.write(`  BLOCKED ${results.blocked}\n`);
      else for (const r of results) process.stdout.write(`  ${r.pass ? "PASS" : "FAIL"} ${r.check.padEnd(9)} ${String(r.ms).padStart(6)} ms  ${r.detail}\n`);
    }
  process.exitCode = failed ? 1 : 0;
}
