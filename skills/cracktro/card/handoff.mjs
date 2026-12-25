import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { loadSlides, missingReading } from "../build/slides.js";
import { runCiGate } from "../verify/ci.mjs";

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

if (import.meta.main) {
  const [mode, dir, ...expected] = process.argv.slice(2);
  if (!["check", "integrate"].includes(mode) || !dir || !expected.length) {
    throw new Error("Usage: handoff.mjs check|integrate RECEIPT_DIR ID:CHART_COUNT...");
  }
  const layout = loadLayout(findLayoutRoot(process.cwd()));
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
