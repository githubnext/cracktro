import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectBands } from "../build/deck.js";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { loadSlides, missingReading } from "../build/slides.js";
import { isDefinition } from "../build/visualization.js";
import { validatePass } from "../metaphors/catalog.mjs";
import { SUBSTANTIVE_BAND } from "../story/rank.mjs";
import { runCiGate } from "../verify/ci.mjs";

// Check assignments against the seeded shell, not the scout's declared band sizes.
export function simulationOwners(slides, { groups, headers }, pass) {
  if (pass !== undefined) {
    const errors = validatePass(pass);
    if (errors.length) throw new Error(errors.join("; "));
  }
  const bands = new Map();
  for (const slide of slides.slice(1)) {
    if (slide.frozen || headers.has(slide.id) || isDefinition(slide)) continue;
    const band = groups.get(slide.id);
    if (!band) throw new Error(`#${slide.id}: specify the slide group before dispatch`);
    if (!bands.has(band)) bands.set(band, new Set());
    bands.get(band).add(slide.id);
  }
  const owners = [];
  for (const [band, ids] of bands) {
    const plan = pass?.bands.find(b => b.id === band);
    if (ids.size >= SUBSTANTIVE_BAND && !plan?.substantive) {
      throw new Error(`${band}: ${ids.size} content slides need a simulation plan or justified still`);
    }
    if (!plan?.selected || plan.still) continue;
    for (const mechanism of [plan, ...(plan.additional ?? [])]) {
      for (const id of mechanism.slides) {
        if (!ids.has(id)) throw new Error(`${band}: #${id} is not an unfrozen content slide in this band`);
        owners.push({ band, id, intervention: mechanism.intervention, observable: mechanism.observable });
      }
    }
  }
  return owners;
}

export function slideDigest(deck, slide) {
  // A merge can move the Markdown fragment or add Rank without changing the slide.
  const { line, sourceFile, rank, ...content } = slide;
  const module = join(deck, "deck", `${slide.id}.js`);
  const css = join(deck, "deck", `${slide.id}.css`);
  const script = existsSync(module) ? module : join(deck, "deck.js");
  return createHash("sha256").update(JSON.stringify([
    content, readFileSync(script, "utf8"), existsSync(css) ? readFileSync(css, "utf8") : null,
  ])).digest("hex");
}

// Returns one problem per missing, failed or stale finish receipt; never throws for bad receipts.
export function receiptProblems(deck, slides, dir) {
  const problems = [];
  for (const slide of slides) {
    let receipt;
    try {
      receipt = JSON.parse(readFileSync(join(dir, `${slide.id}.json`), "utf8"));
    } catch (error) {
      problems.push(`#${slide.id}: ${error.code === "ENOENT" ? "missing" : "unreadable"} finish receipt`);
      continue;
    }
    if (receipt?.id !== slide.id || receipt.status !== "pass") problems.push(`#${slide.id}: invalid finish receipt`);
    else if (receipt.digest !== slideDigest(deck, slide)) problems.push(`#${slide.id}: stale finish receipt`);
  }
  return problems;
}

export function checkReceipts(layout, dir, expected) {
  const slides = loadSlides(layout.slides);
  const seen = new Set();
  for (const spec of expected) {
    const match = /^([a-z0-9]+(?:-[a-z0-9]+)*):(\d+)$/.exec(spec);
    if (!match || seen.has(match[1])) throw new Error(`Expected distinct id:chartCount, got ${spec}`);
    const [, id, count] = match;
    seen.add(id);
    const slide = slides.find(s => s.id === id);
    const receipt = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    if (!slide || receipt.id !== id || receipt.status !== "pass" || receipt.digest !== slideDigest(layout.deck, slide)) {
      throw new Error(`#${id}: invalid or stale finish receipt`);
    }
    if (receipt.chartMotion?.total !== Number(count) || receipt.chartMotion.animated !== Number(count)) {
      throw new Error(`#${id}: expected ${count} animated charts`);
    }
  }
  return slides;
}

async function main() {
  const [mode, dir, ...expected] = process.argv.slice(2);
  const planning = mode === "plan";
  if (planning ? expected.length > 0 : !["check", "integrate"].includes(mode) || !dir || !expected.length) {
    throw new Error("Usage: handoff.mjs plan [METAPHORS.json] | check|integrate RECEIPT_DIR ID:CHART_COUNT...");
  }
  const layout = loadLayout(findLayoutRoot(process.cwd()));
  if (planning) {
    const slides = loadSlides(layout.slides);
    const pass = dir ? JSON.parse(readFileSync(dir, "utf8")) : undefined;
    console.log(JSON.stringify(simulationOwners(slides, inspectBands(layout.deck, slides), pass)));
    return;
  }
  const slides = checkReceipts(layout, dir, expected);
  if (mode === "integrate") {
    const missing = missingReading(slides);
    if (missing.length) throw new Error(`Missing Reading: ${missing.map(s => s.id).join(", ")}`);
    const scaffold = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));
    execFileSync(process.execPath, [scaffold, "--sync-scripts", "--reading"], { cwd: layout.root, stdio: "inherit" });
    const report = await runCiGate({ root: layout.root, serve: true });
    if (!report.ok) throw new Error(report.errors.join("; ") || `Lint errors: ${report.lint.errors}`);
  }
  console.log(`PASS ${mode}: ${expected.length} finish receipt(s)`);
}

if (import.meta.main) await main();
