#!/usr/bin/env node
import { relative } from "node:path";
import { splitDeck } from "./build/split.js";
import { isMain } from "./is-main.mjs";

const HELP = `Usage: node <skill-dir>/split-deck.mjs [options]

Break a monolithic deck.js (or multi-slide deck/*.js modules) into one file per
slide under <deck>/deck/<id>.js and sync <script> tags in index.html.

  --root DIR     Repository root (default: nearest layout above cwd)
  --deck DIR     Deck directory, relative to root (alias: --dir)
  --slides FILE  Canonical slides.md file, relative to root
  --no-scope     Omit scope: true on newly extracted CracktroDeck.slide() files
  --dry-run      Print planned file writes, updates, and removals without writing
  --check        Exit non-zero if deck.js or deck/*.js needs splitting; write nothing
  -h, --help     Show this help
`;

export function runSplitCli(argv = process.argv.slice(2)) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const options = { scope: true, dryRun: false };
  let check = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--no-scope") { options.scope = false; continue; }
    if (arg === "--dry-run") { options.dryRun = true; continue; }
    if (arg === "--check") { check = true; options.dryRun = true; continue; }
    if (arg === "--root" || arg === "--deck" || arg === "--dir" || arg === "--slides") {
      const val = argv[++i];
      if (!val || val.startsWith("--")) throw new Error(`${arg} needs a value`);
      if (arg === "--root") options.root = val;
      else if (arg === "--slides") options.slides = val;
      else options.deck = val;
      continue;
    }
    throw new Error(`unknown option "${arg}" (use --help)`);
  }

  const res = splitDeck(options);
  const rel = p => relative(res.root, p) || p;

  if (!res.changed) {
    console.log(`cracktro: ${rel(res.deckDir)} is already split into one file per slide`);
    return 0;
  }

  const modePrefix = check ? "needs split" : options.dryRun ? "dry-run" : "split";
  console.log(`cracktro: ${modePrefix} ${rel(res.deckDir)} (${res.slidesCreated.length} slide file(s))`);
  for (const [index, slide] of res.slideIds.entries()) console.log(`  slide ${index + 1}: ${slide.id} (${slide.source})`);
  for (const f of res.written) console.log(`  create ${rel(f)}`);
  for (const f of res.updated) console.log(`  update ${rel(f)}`);
  for (const f of res.removed) console.log(`  remove ${rel(f)}`);
  return check ? 1 : 0;
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = runSplitCli();
  } catch (error) {
    console.error(`split-deck: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
