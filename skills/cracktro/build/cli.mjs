#!/usr/bin/env node
import { join, relative, resolve } from "node:path";
import { lstatSync, writeFileSync } from "node:fs";
import { loadLayout } from "./layout.js";
import { checkImages, renderImages } from "./images.js";
import { buildDeck, createBuild, formatFinding, runLint, splitDeck } from "./index.js";
import { formatSummary, verificationSummary } from "./staleness.js";

const HELP = `Usage: node <build>/cli.mjs [options]

Enhance an existing static build: JSON-LD, agent slide index and captions.js.
Run after your site's build, which must copy the deck into outDir/<page>/
(outDir itself for a deck published at the site root).

  --root DIR         Repository root (default: nearest layout above cwd)
  --deck DIR         Source deck directory, relative to root
  --slides FILE      Canonical slides file, relative to root
  --public-dir DIR   Static source directory (default: layout serve or public)
  --out-dir DIR      Static build output (default: dist), relative to root
  --page PATH        Deck directory under the output root, or / for the
                     site root (default: layout)
  --base PATH        Deployment base, e.g. /project/ (default: /)
  --page-url URL     Exact canonical deck URL (default: layout url)
  --site URL         Site origin, used with base and page if no canonical URL
  --short-url URL    External short link to the deck (default: layout short-url)
  --check            Validate source slides/index and report deck diagnostics; write nothing
  --images           Validate images.json and refresh an existing legacy images.js
  --lint             Statically lint deck JS, CSS, slides.md parity, and optional --tests
  --lint-animations  Include warnings for animation outside the graph (implies --lint)
  --tests PATH       Test file or directory to lint with --lint (repeatable)
  --strict           Treat --lint warnings as non-zero exit errors
  --split            Break monolithic deck.js / multi-slide deck/*.js into one file per slide
  --dry-run          Preview --split changes without writing files
  --no-scope         Omit scope: true on slide modules extracted by --split
  --help             Show this help
`;

const flags = new Map([
  ["--root", "root"], ["--deck", "deck"], ["--slides", "slides"],
  ["--public-dir", "publicDir"], ["--out-dir", "outDir"], ["--page", "page"],
  ["--base", "base"], ["--page-url", "pageUrl"], ["--site", "site"], ["--short-url", "shortUrl"],
]);

try {
  const options = {};
  const tests = [];
  let check = false;
  let images = false;
  let lint = false;
  let animations = false;
  let strict = false;
  let split = false;
  let dryRun = false;
  let scope = true;
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(HELP);
  } else {
    for (let i = 0; i < args.length; i++) {
      const flag = args[i];
      if (flag === "--check") { check = true; continue; }
      if (flag === "--images") { images = true; continue; }
      if (flag === "--lint") { lint = true; continue; }
      if (flag === "--lint-animations") { lint = true; animations = true; continue; }
      if (flag === "--strict") { strict = true; continue; }
      if (flag === "--split") { split = true; continue; }
      if (flag === "--dry-run") { dryRun = true; continue; }
      if (flag === "--no-scope") { scope = false; continue; }
      if (flag === "--tests") {
        const value = args[++i];
        if (!value || value.startsWith("--")) throw new Error("--tests needs a value");
        tests.push(value);
        continue;
      }
      const key = flags.get(flag);
      if (!key) throw new Error(`unknown option "${flag}" (use --help)`);
      const value = args[++i];
      if (!value || value.startsWith("--")) throw new Error(`${flag} needs a value`);
      options[key] = value;
    }
    if (images) {
      if (check || lint || split || dryRun) throw new Error("run --images separately from other commands");
      const deck = options.deck ? resolve(options.root ?? ".", options.deck) : loadLayout(options.root).deck;
      const manifest = checkImages(deck);
      if (!manifest) throw new Error("missing-provenance: expected images.json");
      const file = join(deck, "images.js");
      const old = lstatSync(file, { throwIfNoEntry: false });
      if (old) {
        if (!old.isFile() || old.nlink !== 1) throw new Error("expected a regular, unlinked images.js");
        writeFileSync(file, renderImages(manifest));
      }
      console.log(`cracktro: validated ${join(deck, "images.json")} (${manifest.assets.length} images)`);
    } else if (split) {
      const effectiveDryRun = dryRun || check;
      const res = splitDeck({ root: options.root, deck: options.deck, slides: options.slides, scope, dryRun: effectiveDryRun });
      const rel = p => relative(res.root, p) || p;
      if (!res.changed) {
        console.log(`cracktro: ${rel(res.deckDir)} is already split into one file per slide`);
      } else {
        const modePrefix = check ? "needs split" : effectiveDryRun ? "dry-run" : "split";
        console.log(`cracktro: ${modePrefix} ${rel(res.deckDir)} (${res.slidesCreated.length} slide file(s))`);
        for (const [index, slide] of res.slideIds.entries()) console.log(`  slide ${index + 1}: ${slide.id} (${slide.source})`);
        for (const f of res.written) console.log(`  create ${rel(f)}`);
        for (const f of res.updated) console.log(`  update ${rel(f)}`);
        for (const f of res.removed) console.log(`  remove ${rel(f)}`);
        if (check) process.exitCode = 1;
      }
    } else if (lint && !check) {
      const report = runLint({ root: options.root, deck: options.deck, slides: options.slides, tests, animations });
      for (const finding of report.findings) console.error(`cracktro: ${formatFinding(finding)}`);
      const summary = `linted ${report.slides.length} slides${report.testFiles.length ? ` + ${report.testFiles.length} test file(s)` : ""}: ${report.errors.length} error(s), ${report.warnings.length} warning(s)`;
      console.log(`cracktro: ${summary}`);
      if (report.errors.length || (strict && report.warnings.length)) process.exitCode = 1;
    } else {
      const result = check ? await createBuild(options).validate() : await buildDeck(options);
      if (check) {
        console.log(`cracktro: validated ${result.slides.length} slides`);
        console.log(`cracktro: ${formatSummary(verificationSummary(result.slides))}`);
      } else {
        console.log(`cracktro: enhanced ${result.indexFile}; generated ${result.captionsFile} (${result.slides.length} slides)`);
      }
      console.log("cracktro: slide order (from canonical slides):");
      for (const { band, slides } of result.order) console.log(`  ${band} -> ${slides.map(id => `#${id}`).join(" -> ")}`);
      if (lint) {
        const report = runLint({ root: options.root, deck: options.deck, slides: options.slides, tests, animations });
        for (const finding of report.findings) console.error(`cracktro: ${formatFinding(finding)}`);
        console.log(`cracktro: linted ${report.slides.length} slides: ${report.errors.length} error(s), ${report.warnings.length} warning(s)`);
        if (report.errors.length || (strict && report.warnings.length)) process.exitCode = 1;
      }
    }
  }
} catch (error) {
  console.error(`cracktro: ${error.message}`);
  process.exitCode = 1;
}
