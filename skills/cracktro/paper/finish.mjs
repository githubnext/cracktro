#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { join, relative, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import { isMain } from "../is-main.mjs";
import { loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { isDefinition } from "../build/visualization.js";
import { generationLogPath } from "../story/generation-log.mjs";

const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;
const rankScript = fileURLToPath(new URL("../story/rank.mjs", import.meta.url));
const usage = `Usage: node <skill-dir>/paper/finish.mjs --revision SHA --extract FILE --records FILE --author HANDLE --reviewers HANDLES [options]

Run the full-deck Story Rank and liveness gates for a clean, committed revision.

  --revision SHA    Full audited Git commit SHA (must match HEAD)
  --extract FILE    Full-motion extract for the audited revision
  --records FILE    Current full-deck Story Rank records
  --scores FILE     Optional Story Rank scores file
  --slides FILE     Canonical slide list, for layouts without discovery
  --metaphors FILE  Validated metaphor pass for justified still bands
  --author HANDLE   Deck author's stable GitHub handle
  --reviewers LIST  At least two independent reviewers, comma-separated GitHub
                    handles or reviewer subagents as agent:<name>@<run-uuid>
                    Each score entry must carry its record's fingerprint
  --inputs DIR      Inputs to fingerprint (default: current directory)
  --report-out FILE Write passing completion evidence to this path
  --help            Show this help
`;

export function paperInputFingerprint(root) {
  const inputRoot = resolve(root);
  const hash = createHash("sha256");
  const visit = dir => {
    for (const entry of readdirSync(dir).sort()) {
      const path = join(dir, entry);
      const name = relative(inputRoot, path).split(sep).join("/");
      if (name === ".github/paper-finish.json" || name === generationLogPath ||
          name.split("/").some(part => part === ".git" || part === "node_modules")) continue;
      const stat = lstatSync(path);
      if (stat.isSymbolicLink()) throw new Error(`paper input contains a symbolic link: ${name}`);
      if (stat.isDirectory()) visit(path);
      else if (stat.isFile()) {
        hash.update(name);
        hash.update("\0");
        hash.update(readFileSync(path));
        hash.update("\0");
      }
    }
  };
  visit(inputRoot);
  return hash.digest("hex");
}

function optionsFrom(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      help: { type: "boolean", short: "h" },
      revision: { type: "string" },
      extract: { type: "string" },
      records: { type: "string" },
      scores: { type: "string" },
      slides: { type: "string" },
      metaphors: { type: "string" },
      author: { type: "string" },
      reviewers: { type: "string" },
      inputs: { type: "string" },
      "report-out": { type: "string" },
    },
    allowPositionals: true,
  });
  if (positionals.length) throw new Error(`unexpected argument "${positionals[0]}"`);
  return values;
}

export async function finish({ revision, extract, records, scores, slides, metaphors, author, reviewers, inputs, "report-out": reportOut }, {
  cwd = process.cwd(),
  log = console.log,
  error = console.error,
} = {}) {
  if (!revision || !SHA.test(revision)) throw new Error("--revision must be a full 40- or 64-character commit SHA");
  if (!extract?.trim()) throw new Error("--extract FILE is required");
  if (!records?.trim()) throw new Error("--records FILE is required");
  if (!author?.trim()) throw new Error("--author HANDLE is required");
  if (!reviewers?.trim()) throw new Error("--reviewers HANDLES is required");

  const root = resolve(cwd);
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  if (head.toLowerCase() !== revision.toLowerCase()) {
    throw new Error(`audited revision ${revision} does not match HEAD ${head}`);
  }
  const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: root, encoding: "utf8" }).trim();
  if (dirty) throw new Error("working tree is not clean; commit the audited deck before checking completion");

  const inputRoot = resolve(root, inputs || ".");
  const relativeInputs = relative(root, inputRoot);
  if (relativeInputs === ".." || relativeInputs.startsWith(`..${sep}`))
    throw new Error("--inputs must be inside the audited repository");
  const inputFingerprint = paperInputFingerprint(inputRoot);
  if (reportOut) {
    const reportPath = resolve(root, reportOut);
    if (relative(inputRoot, reportPath).split(sep).join("/") !== ".github/paper-finish.json")
      throw new Error("--report-out must be .github/paper-finish.json inside --inputs");
  }

  const reviewerList = reviewers.split(",").map(handle => handle.trim());
  if (reviewerList.some(handle => !handle)) throw new Error("--reviewers must be a comma-separated list of nonempty handles");
  const scratch = mkdtempSync(resolve(tmpdir(), "cracktro-paper-finish-"));
  const livenessFile = resolve(scratch, "liveness.json");
  const rankedFile = resolve(scratch, "ranked.json");
  try {
    const slideFile = slides ? resolve(root, slides) : loadLayout(root).slides;
    const finaleSlide = loadSlides(slideFile).filter(slide => !isDefinition(slide)).at(-1);
    const livenessArgs = ["liveness", "--extract", resolve(root, extract), "--revision", head];
    livenessArgs.push("--slides", slideFile);
    if (metaphors) livenessArgs.push("--metaphors", resolve(root, metaphors));
    const livenessResult = spawnSync(process.execPath, [rankScript, ...livenessArgs], { cwd: root, encoding: "utf8" });
    if (livenessResult.error) throw livenessResult.error;
    const livenessOutput = livenessResult.stdout.split(/\r?\n/).filter(Boolean).at(-1);
    let liveness;
    try {
      liveness = JSON.parse(livenessOutput);
    } catch {
      const report = {
        revision: head, author: author.trim(), reviewers: reviewerList, ranked: 0,
        below: [], missing: [], errors: [`liveness did not produce a valid report: ${livenessResult.stdout}${livenessResult.stderr}`],
        liveness: null, pass: false,
      };
      log(JSON.stringify(report));
      error("paper finish blocked: liveness did not produce a valid report");
      return 1;
    }
    writeFileSync(livenessFile, `${JSON.stringify(liveness)}\n`);

    const args = [
      "rank", "--records", resolve(root, records), "--summary", "--require-ranks", "--verify-current",
      "--report", "--revision", head, "--author", author.trim(), "--reviewers", reviewerList.join(","),
      "--liveness", livenessFile, "--json", rankedFile, "--slides", slideFile,
    ];
    if (scores) args.push("--scores", resolve(root, scores));
    if (metaphors) args.push("--metaphors", resolve(root, metaphors));
    const result = spawnSync(process.execPath, [rankScript, ...args], { cwd: root, encoding: "utf8" });
    if (result.error) throw result.error;
    const output = result.stdout.split(/\r?\n/).filter(Boolean);
    let summary;
    try {
      summary = JSON.parse(output.at(-1));
    } catch {
      summary = {
        ranked: 0, below: [], missing: [], errors: [`Story Rank did not produce a valid report: ${result.stdout}${result.stderr}`],
        liveness,
      };
    }
    const finale = { id: finaleSlide?.id ?? null, score: null };
    // Validation errors stop Rank before it writes rows; threshold failures still produce them.
    if (!summary.errors?.length) {
      try {
        const rankedRows = JSON.parse(readFileSync(rankedFile, "utf8"));
        if (!Array.isArray(rankedRows)) throw new Error("ranked output is not an array");
        const row = rankedRows.find(row => row.id === finale.id);
        if (Number.isFinite(row?.total)) finale.score = row.total;
      } catch (error) {
        summary.errors = [`could not read current Rank rows: ${error.message}`];
      }
    }
    if (!finale.id) {
      summary.errors = [...(summary.errors ?? []), "finale slide is missing"];
    } else if (finale.score === null) {
      if (!summary.errors?.length || summary.missing?.includes(finale.id))
        summary.errors = [...(summary.errors ?? []), `finale ${finale.id} has no current Rank`];
    } else if (finale.score < 90) {
      summary.errors = [...(summary.errors ?? []), `finale ${finale.id} Rank ${finale.score}/100 is below 90/100`];
    }
    delete summary.path;
    const currentLiveness = summary.liveness ?? liveness;
    const pass = result.status === 0 && !summary.errors?.length && summary.below?.length === 0 &&
      summary.distributionPass === true && summary.boringnessFailures?.length === 0 &&
      summary.missing?.length === 0 && currentLiveness?.complete === true && currentLiveness.pass === true &&
      finale.score !== null && finale.score >= 90;
    const report = {
      revision: head, author: author.trim(), reviewers: reviewerList, inputFingerprint,
      ...summary, errors: summary.errors ?? [], finale, pass,
    };
    if (pass && reportOut) {
      const reportPath = resolve(root, reportOut);
      mkdirSync(resolve(reportPath, ".."), { recursive: true });
      writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    }
    log(JSON.stringify(report));
    if (!pass) {
      const reasons = [];
      if (summary.below?.length) reasons.push(`below: ${summary.below.join(", ")}`);
      if (summary.distributionPass === false) reasons.push(`85+ distribution: ${summary.targetCount}/${summary.ranked} slides, need ${summary.targetRequired}`);
      if (summary.boringnessFailures?.length) reasons.push(`boringness: ${summary.boringnessFailures.join(", ")}`);
      if (summary.missing?.length) reasons.push(`missing: ${summary.missing.join(", ")}`);
      if (currentLiveness?.complete !== true || currentLiveness.pass !== true) reasons.push("liveness did not pass");
      if (summary.errors?.length) reasons.push(...summary.errors);
      error(`paper finish blocked${reasons.length ? `: ${reasons.join("; ")}` : ""}`);
    }
    return pass ? 0 : 1;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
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
