#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { main as rank } from "../story/rank.mjs";

const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;
const usage = `Usage: node <skill-dir>/paper/finish.mjs --revision SHA --records FILE [options]

Run the full-deck Story Rank and liveness gates for a clean, committed revision.

  --revision SHA    Full audited Git commit SHA (must match HEAD)
  --records FILE    Current full-deck Story Rank records
  --scores FILE     Optional Story Rank scores file
  --slides FILE     Canonical slide list, for layouts without discovery
  --metaphors FILE  Validated metaphor pass for justified still bands
  --help            Show this help
`;

function optionsFrom(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      help: { type: "boolean", short: "h" },
      revision: { type: "string" },
      records: { type: "string" },
      scores: { type: "string" },
      slides: { type: "string" },
      metaphors: { type: "string" },
    },
    allowPositionals: true,
  });
  if (positionals.length) throw new Error(`unexpected argument "${positionals[0]}"`);
  return values;
}

export async function finish({ revision, records, scores, slides, metaphors }, {
  cwd = process.cwd(),
  log = console.log,
  error = console.error,
} = {}) {
  if (!revision || !SHA.test(revision)) throw new Error("--revision must be a full 40- or 64-character commit SHA");
  if (!records?.trim()) throw new Error("--records FILE is required");

  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
  if (head.toLowerCase() !== revision.toLowerCase()) {
    throw new Error(`audited revision ${revision} does not match HEAD ${head}`);
  }
  const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd, encoding: "utf8" }).trim();
  if (dirty) throw new Error("working tree is not clean; commit the audited deck before checking completion");

  const args = ["rank", "--records", records, "--summary", "--require-ranks"];
  if (scores) args.push("--scores", scores);
  if (slides) args.push("--slides", slides);
  if (metaphors) args.push("--metaphors", metaphors);

  const output = [];
  const status = await rank(args, line => output.push(line));
  let summary;
  try {
    summary = JSON.parse(output.at(-1));
  } catch {
    throw new Error(`Story Rank did not produce a valid summary: ${output.join("\n")}`);
  }
  const liveness = summary.liveness;
  const pass = status === 0 && summary.below?.length === 0 && summary.missing?.length === 0 &&
    liveness?.complete === true && liveness.pass === true;
  const report = { revision: head, ...summary, pass };
  log(JSON.stringify(report));
  if (!pass) {
    const reasons = [];
    if (summary.below?.length) reasons.push(`below: ${summary.below.join(", ")}`);
    if (summary.missing?.length) reasons.push(`missing: ${summary.missing.join(", ")}`);
    if (liveness?.complete !== true || liveness?.pass !== true) reasons.push("liveness did not pass");
    error(`paper finish blocked${reasons.length ? `: ${reasons.join("; ")}` : ""}`);
  }
  return pass ? 0 : 1;
}

if (isMain(import.meta.url)) {
  try {
    const options = optionsFrom(process.argv.slice(2));
    if (options.help) console.log(usage);
    else process.exitCode = await finish(options);
  } catch (error) {
    console.error(`paper finish blocked: ${error.message}`);
    process.exitCode = 1;
  }
}
