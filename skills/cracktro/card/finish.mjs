#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { chartFailure } from "../story/rank.mjs";
import { defaultPaths, load } from "../story/check.mjs";
import { verifySlide } from "../verify/slide.mjs";

const usage = "Usage: node <skill-dir>/card/finish.mjs <id> [--story FILE] [--scores FILE] [--scores-only] [--fresh] [--shared]";
const tool = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
const line = text => text.trim().replace(/\s*\r?\n\s*/g, "; ");
const skillRoot = fileURLToPath(new URL("..", import.meta.url));

function hashBytes(hash, file) {
  hash.update(relative(process.cwd(), file).replaceAll(sep, "/"));
  hash.update("\0");
  hash.update(readFileSync(file));
  hash.update("\0");
}

function hashTree(hash, path) {
  if (!existsSync(path)) return;
  const stat = statSync(path);
  if (stat.isFile()) {
    hashBytes(hash, path);
    return;
  }
  if (!stat.isDirectory()) return;
  for (const name of readdirSync(path).sort()) {
    if (name === "node_modules" || name === ".git" || name === ".cracktro-work") continue;
    hashTree(hash, join(path, name));
  }
}

function filesBelow(path) {
  if (!existsSync(path)) return [];
  const stat = statSync(path);
  if (stat.isFile()) return [path];
  if (!stat.isDirectory()) return [];
  return readdirSync(path).sort().flatMap(name => filesBelow(join(path, name)));
}

function fingerprint(root, deck, slides, slideSource, js, story, evidenceFingerprint) {
  const hash = createHash("sha256");
  for (const file of [join(root, ".github", "cracktro.md"), slides, slideSource, js, story].filter(Boolean)) {
    if (existsSync(file)) hashBytes(hash, file);
  }
  hashTree(hash, deck);
  hashTree(hash, join(root, "starter"));
  for (const name of ["engine", "build", "verify", "story", "refresh", "card"]) hashTree(hash, join(skillRoot, name));
  for (const name of ["scaffold.mjs", "package-lock.json"]) {
    const file = join(skillRoot, name);
    if (existsSync(file)) hashBytes(hash, file);
  }
  hash.update(JSON.stringify({
    themes: ["light", "dark"],
    diagnose: true,
    signals: true,
    sheet: true,
    brief: true,
    evidenceFingerprint,
    chromePath: process.env.CHROME_PATH ?? "",
    chromeArgs: process.env.CRACKTRO_SHOOT_CHROME_ARGS ?? "",
  }));
  return hash.digest("hex");
}

function cacheFile(root, id) {
  return join(root, ".cracktro-work", "finish", `${id}.json`);
}

function artifactsMatch(verification) {
  if (!verification || !Array.isArray(verification.files) ||
      typeof verification.report !== "string" || typeof verification.reportHash !== "string") return false;
  for (const entry of [...verification.files, [verification.report, verification.reportHash]]) {
    if (!Array.isArray(entry) || entry.length !== 2 ||
        typeof entry[0] !== "string" || typeof entry[1] !== "string") return false;
    const [file, hash] = entry;
    if (!existsSync(file)) return false;
    const actual = createHash("sha256").update(readFileSync(file)).digest("hex");
    if (actual !== hash) return false;
  }
  return true;
}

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
  return createHash("sha256").update(JSON.stringify(panels)).digest("hex");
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
      "scores-only": { type: "boolean" },
      fresh: { type: "boolean" },
      shared: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(`${usage}
Check one local slide and save both themes, diagnostics and signals under the temporary directory.
--story selects a dossier instead of layout discovery. --scores totals a review without storing Rank.
--scores-only requires an unchanged, artifact-backed successful finish; otherwise use the full finish.
--fresh forces a full verification even when an unchanged cache exists.
--shared skips the generated captions write. No files are staged or committed.`);
    return;
  }
  const [id] = positionals;
  if (values["scores-only"] && !values.scores) throw new Error("--scores-only requires --scores FILE");
  if (values["scores-only"] && values.fresh) throw new Error("--scores-only cannot be combined with --fresh");
  if (positionals.length !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || values.story === "" || values.scores === "") {
    throw new Error(usage);
  }
  step = "layout";
  const { root, deck, slides } = loadLayout(findLayoutRoot(process.cwd()));
  const path = file => relative(root, file);
  const slideJs = join(deck, "deck", `${id}.js`);
  const js = existsSync(slideJs) ? slideJs : join(deck, "deck.js");
  const cachePath = cacheFile(root, id);
  let cache = null;
  if (existsSync(cachePath)) {
    try { cache = JSON.parse(readFileSync(cachePath, "utf8")); } catch { cache = null; }
  }

  step = "syntax";
  run(["--check", js]);
  console.log(`PASS syntax: ${path(js)}`);

  step = "story-check";
  const slide = loadSlides(slides).find(slide => slide.id === id);
  if (!slide) throw new Error(`Unknown slide #${id} in ${path(slides)}`);
  const story = storyFile(root, id, values.story);
  const scoresOnly = values["scores-only"] || (values.scores && !values.fresh);
  if (scoresOnly && values.scores) {
    let usable = cache?.id === id && cache.artifacts && cache.fingerprint;
    if (usable) usable = artifactsMatch(cache.artifacts);
    if (usable) {
      usable = cache.fingerprint === fingerprint(root, deck, slides, slide.sourceFile, js, story, cache.evidenceFingerprint);
    }
    if (!usable) {
      if (values["scores-only"]) {
        throw new Error(`score-only continuation is stale or unavailable; rerun finish without --scores-only`);
      }
    } else {
      step = "evidence";
      const evidenceFingerprint = checkEvidence();
      if (evidenceFingerprint !== cache.evidenceFingerprint) {
        if (values["scores-only"]) {
          throw new Error(`score-only continuation is stale: evidence changed; rerun finish without --scores-only`);
        }
        usable = false;
      } else {
        console.log(`PASS score-only: unchanged verified artifacts for #${id}`);
        step = "rank-total";
        const total = Number(run([tool("story/rank.mjs"), "total", id, "--scores", resolve(values.scores)]).stdout);
        if (total < 80) throw new Error(`${total}/100 is below the required 80`);
        console.log(`PASS rank-total: ${total}/100`);
        const css = join(deck, "deck", `${id}.css`);
        const sources = [];
        const handoff = [path(resolve(values.scores))];
        for (const file of [js, existsSync(css) && css, slide.sourceFile ?? slides, story].filter(Boolean)) {
          const name = path(file);
          if (name.startsWith(`.cracktro-work${sep}`) || name.startsWith(`..${sep}`) || isAbsolute(name)) handoff.push(name);
          else sources.push(name);
        }
        console.log(`Commit candidates${values.shared ? " (coordinator only)" : ""}: ${JSON.stringify(sources)}; handoff only: ${JSON.stringify(handoff)}`);
        console.log(`PASS ${id} ${total}/100`);
        return;
      }
    }
  }
  const check = run([tool("story/check.mjs"), "--deck", deck, "--slides", slides, "--no-rank", ...(story ? [story] : [])]);
  console.log(`PASS story-check: no rank gate; ${check.stdout.split("\n").at(-1)}${check.stderr ? `; ${line(check.stderr)}` : ""}`);

  step = "evidence";
  const evidenceFingerprint = checkEvidence();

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
    const reason = chartFailure(record);
    if (reason) throw new Error(`#${id}: ${reason}; ${jsonFile}`);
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
    if (total < 80) throw new Error(`${total}/100 is below the required 80`);
    console.log(`PASS rank-total: ${total}/100`);
  } else console.log("SKIP rank-total: no --scores");

  mkdirSync(join(root, ".cracktro-work", "finish"), { recursive: true });
  const hashFile = file => createHash("sha256").update(readFileSync(file)).digest("hex");
  const verification = {
    report: jsonFile,
    reportHash: hashFile(jsonFile),
    files: filesBelow(join(dir, "shots")).map(file => [file, hashFile(file)]),
  };
  writeFileSync(cachePath, JSON.stringify({
    id,
    fingerprint: fingerprint(root, deck, slides, slide.sourceFile, js, story, evidenceFingerprint),
    evidenceFingerprint,
    artifacts: verification,
  }, null, 2) + "\n");

  const css = join(deck, "deck", `${id}.css`);
  const sources = [];
  const handoff = values.scores ? [path(resolve(values.scores))] : [];
  for (const file of [js, existsSync(css) && css, slide.sourceFile ?? slides, story].filter(Boolean)) {
    const name = path(file);
    if (name.startsWith(`.cracktro-work${sep}`) || name.startsWith(`..${sep}`) || isAbsolute(name)) handoff.push(name);
    else sources.push(name);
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
