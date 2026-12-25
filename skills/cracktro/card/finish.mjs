#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { RANK_FLOOR, boringness } from "../build/rank.js";
import { loadSlides, missingReading } from "../build/slides.js";
import { slideDigest } from "./handoff.mjs";
import { chartFailure } from "../story/rank.mjs";
import { defaultPaths, load } from "../story/check.mjs";
import { verifySlide } from "../verify/slide.mjs";

const usage = "Usage: node <skill-dir>/card/finish.mjs <id> [--story FILE] [--scores FILE] [--shared] [--receipt DIR]";
const tool = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
const line = text => text.trim().replace(/\s*\r?\n\s*/g, "; ");

function run(args, { reportFailure = false } = {}) {
  const { status, error, signal, stdout, stderr } = spawnSync(process.execPath, args, { encoding: "utf8" });
  if (error) throw error;
  if (status !== 0 && !(reportFailure && status === 1 && stdout.trim())) {
    const syntax = stderr.match(/^SyntaxError: .+/m);
    if (syntax) throw new Error(`${stderr.split("\n")[0]}: ${syntax[0]}`);
    const cause = stderr.match(/^(?:error|Error): .+/m)?.[0];
    throw new Error(cause ?? (stderr.trim() || stdout.trim() || `node exited with ${signal ?? status}`));
  }
  return { status, stdout: stdout.trim(), stderr: stderr.trim() };
}

function checkEvidence() {
  const result = run([tool("refresh/evidence.mjs"), "check", "--json"], { reportFailure: true });
  const panels = JSON.parse(result.stdout);
  const failed = panels.find(p => p.status !== "ok" && p.status !== "skipped");
  if (failed) throw new Error(`${failed.deckLine}: ${failed.status}: ${failed.drift?.[0] ?? failed.note}`);
  if (result.status) throw new Error(result.stderr);
  const skipped = panels.filter(p => p.status === "skipped");
  const passed = panels.length - skipped.length;
  const reason = skipped.length ? `; ${skipped.length} skipped: ${line(skipped[0].note)}` : "";
  console.log(`${passed ? "PASS" : "SKIP"} evidence: ${passed} of ${panels.length} panels checked${reason}`);
}

function storyFile(root, id, file) {
  const paths = file ? [resolve(file)] : defaultPaths(root);
  if (!paths.length) return;
  const { dossiers, errors } = load(paths);
  const matches = dossiers.filter(d => d.story?.id === id);
  if (matches.length !== 1) {
    throw new Error(errors[0] ?? `Expected one dossier for #${id} in ${paths.join(", ")}, found ${matches.length}`);
  }
  return matches[0].where.replace(/#\d+$/, "");
}

let step = "usage";
async function finish() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      story: { type: "string" },
      scores: { type: "string" },
      shared: { type: "boolean" },
      receipt: { type: "string" },
    },
  });
  if (values.help) {
    console.log(`${usage}
Check one local slide and save both themes, diagnostics and signals under the temporary directory.
--story selects a dossier instead of layout discovery. --scores totals a review without storing Rank.
--receipt creates a missing private directory and writes ID.json only after success. It replaces only
a stale pass receipt (different slide digest); current or unreadable receipts are never overwritten.
--shared skips the generated captions write. No files are staged or committed.`);
    return;
  }
  const [id] = positionals;
  if (positionals.length !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || values.story === "" || values.scores === "" || values.receipt === "") {
    throw new Error(usage);
  }
  step = "receipt";
  const receiptFile = values.receipt && join(values.receipt, `${id}.json`);
  let prior = null;
  if (receiptFile) {
    mkdirSync(values.receipt, { recursive: true, mode: 0o700 });
    if (!lstatSync(values.receipt).isDirectory()) throw new Error(`Expected receipt directory: ${values.receipt}`);
    if (lstatSync(receiptFile, { throwIfNoEntry: false })) {
      try {
        prior = JSON.parse(readFileSync(receiptFile, "utf8"));
      } catch {}
      if (prior?.id !== id || typeof prior?.digest !== "string") {
        throw new Error(`${receiptFile} already exists; use a fresh receipt directory for this revision`);
      }
    }
  }
  step = "layout";
  const { root, deck, slides } = loadLayout(findLayoutRoot(process.cwd()));
  const path = file => relative(root, file);
  const slideJs = join(deck, "deck", `${id}.js`);
  const js = existsSync(slideJs) ? slideJs : join(deck, "deck.js");

  step = "syntax";
  run(["--check", js]);
  console.log(`PASS syntax: ${path(js)}`);

  step = "story-check";
  const slide = loadSlides(slides).find(slide => slide.id === id);
  if (!slide) throw new Error(`Unknown slide #${id} in ${path(slides)}`);
  const digest = values.receipt && slideDigest(deck, slide);
  if (prior && prior.digest === digest) {
    step = "receipt";
    throw new Error(`${receiptFile} is already current for #${id}; reuse it`);
  }
  if (values.receipt && missingReading([slide]).length) throw new Error(`#${id} needs a Reading equivalent`);
  const story = storyFile(root, id, values.story);
  const check = run([tool("story/check.mjs"), "--deck", deck, "--slides", slides, "--no-rank", ...(story ? [story] : [])]);
  console.log(`PASS story-check: no rank gate; ${check.stdout.split("\n").at(-1)}${check.stderr ? `; ${line(check.stderr)}` : ""}`);

  step = "evidence";
  checkEvidence();

  step = "verify";
  const dir = mkdtempSync(join(tmpdir(), `cracktro-${id}-`));
  const jsonFile = join(dir, "verify.json");
  const brief = [];
  const result = await verifySlide({
    root, ids: [id], themes: ["light", "dark"], diagnose: true, signals: true,
    outDir: join(dir, "shots"), sheet: true, brief: true, jsonFile,
  }, { log: message => brief.push(message) });
  const report = `${brief.join("; ")}; ${jsonFile}; ${result.sheets[0]}`;
  if (!result.ok) throw new Error(report);
  if (result.signals.missing.length) throw new Error(`No signals for #${id}; ${jsonFile}`);
  const record = result.signals.records.find(record => record.id === id);
  if (!record) throw new Error(`No signals for #${id}; ${jsonFile}`);
  if (!record.frozen) {
    if (receiptFile && record.heading !== slide.heading) {
      throw new Error(`#${id}: match the Markdown heading to the initial runtime heading "${record.heading}" before Rank; ${jsonFile}`);
    }
    const reason = chartFailure(record);
    if (reason) throw new Error(`#${id}: ${reason}; ${jsonFile}`);
    if (record.flags.includes("still-switch")) {
      console.warn(`WARN #${id}: still-switch caps encoding at 1. Opacity alone is not step motion; check the reveal before handoff. ${jsonFile}`);
    }
  }
  console.log(`PASS verify: ${report}`);

  step = "reading";
  if (values.shared) console.log("SKIP reading: shared checkout; coordinator regenerates captions");
  else {
    const reading = run([tool("scaffold.mjs"), "--reading", "--only", id]);
    console.log(`PASS reading: ${line(reading.stdout)}${reading.stderr ? `; ${line(reading.stderr)}` : ""}`);
  }

  step = "rank-total";
  let total;
  if (values.scores) {
    total = Number(run([tool("story/rank.mjs"), "total", id, "--scores", resolve(values.scores)]).stdout);
    const source = JSON.parse(readFileSync(resolve(values.scores), "utf8"));
    const entries = Array.isArray(source) ? source : [source];
    const entry = entries.find(candidate => candidate?.id === id);
    if (boringness(entry.scores) >= 2) throw new Error(`boringness ${boringness(entry.scores)}/3 exceeds 1`);
    if (total < RANK_FLOOR) throw new Error(`${total}/100 is below the required ${RANK_FLOOR}`);
    console.log(`PASS rank-total: ${total}/100`);
  } else console.log("SKIP rank-total: no --scores");

  const css = join(deck, "deck", `${id}.css`);
  const sources = [];
  const handoff = values.scores ? [path(resolve(values.scores))] : [];
  for (const file of [js, existsSync(css) && css, slide.sourceFile ?? slides, story].filter(Boolean)) {
    const name = path(file);
    if (name.startsWith(`.cracktro-work${sep}`) || name.startsWith(`..${sep}`) || isAbsolute(name)) handoff.push(name);
    else sources.push(name);
  }
  if (receiptFile) {
    step = "receipt";
    const receipt = { id, status: "pass", digest, chartMotion: record.chartMotion };
    const text = JSON.stringify(receipt) + "\n";
    if (!prior) writeFileSync(receiptFile, text, { flag: "wx", mode: 0o600 });
    else {
      const next = `${receiptFile}.${process.pid}.tmp`;
      writeFileSync(next, text, { flag: "wx", mode: 0o600 });
      renameSync(next, receiptFile);
    }
  }
  console.log(`Commit candidates${values.shared ? " (coordinator only)" : ""}: ${JSON.stringify(sources)}; handoff only: ${JSON.stringify(handoff)}`);
  console.log(`PASS ${id}${total ? ` ${total}/100` : ""}`);
}

try {
  await finish();
} catch (error) {
  console.error(`FAIL ${step}: ${line(error.message)}`);
  process.exitCode = step === "usage" ? 2 : 1;
}
