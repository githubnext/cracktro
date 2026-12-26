import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { registryDirectory, registryFiles } from "../../skills/cracktro/build/bibliography.js";
import { RUBRIC, boringness, summarizeRanks, total } from "../../skills/cracktro/build/rank.js";
import { parseSlides, readSlidesMarkdown, splitSlidesFile } from "../../skills/cracktro/build/slides.js";
import { isDefinition } from "../../skills/cracktro/build/visualization.js";
import { isMain } from "../../skills/cracktro/is-main.mjs";
import { discover } from "../../skills/cracktro/workspace/discover.mjs";

function demos(root) {
  return discover(root, { roots: ["demos"] }).talks.filter(t => t.id !== ".").sort((a, b) => a.id.localeCompare(b.id));
}

function scores(slides) {
  return slides.filter(s => !s.frozen && !isDefinition(s) && s.rank?.rubric === RUBRIC)
    .map(({ id, rank }) => ({ id, total: total(rank.scores), boringness: boringness(rank.scores) }));
}

export function sweep(current, previous) {
  const drops = [];
  const decks = current.map(({ id, slides }) => {
    const before = new Map(scores(previous.get(id) ?? []).map(row => [row.id, row.total]));
    const rows = scores(slides);
    for (const row of rows) {
      const old = before.get(row.id);
      if (old > row.total) drops.push({ deck: id, slide: row.id, before: old, after: row.total, drop: +(old - row.total).toFixed(1) });
    }
    const eligible = slides.filter(s => !s.frozen && !isDefinition(s)).length;
    const summary = summarizeRanks(rows);
    return { id, eligible, ranked: rows.length, missingOrStale: eligible - rows.length,
      median: summary.median, belowFloor: summary.below, boringnessFailures: summary.boringnessFailures,
      distributionPass: rows.length && rows.length === eligible ? summary.distributionPass : null };
  });
  decks.sort((a, b) => (a.median ?? Infinity) - (b.median ?? Infinity));
  return { rubric: RUBRIC, decks, largestDrop: drops.sort((a, b) => b.drop - a.drop)[0] ?? null };
}

export function trial(talk) {
  const source = readSlidesMarkdown(talk.slidesFile);
  const dir = mkdtempSync(join(tmpdir(), "cracktro-migration-"));
  try {
    const file = join(dir, "slides.md");
    writeFileSync(file, source);
    mkdirSync(registryDirectory(file));
    for (const registry of registryFiles(talk.slidesFile))
      copyFileSync(registry, join(registryDirectory(file), basename(registry)));
    for (let pass = 1; pass <= 2; pass++) {
      splitSlidesFile(file);
      if (readSlidesMarkdown(file) !== source) throw new Error(`Slide Markdown changed on pass ${pass}`);
    }
    return { deck: talk.id, slides: parseSlides(source).length, passes: 2 };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (isMain(import.meta.url)) {
  const talks = demos(process.cwd());
  const [mode, baseline] = process.argv.slice(2);
  if (talks.length < 2) throw new Error("Expected at least two gallery demos");
  if (mode === "sweep") {
    const read = talk => parseSlides(readSlidesMarkdown(talk.slidesFile), talk.slidesFile);
    const previous = new Map(demos(baseline).map(t => [t.id, read(t)]));
    console.log(JSON.stringify(sweep(talks.map(t => ({ id: t.id, slides: read(t) })), previous)));
  } else if (mode === "trial" || mode === "replay") {
    const day = Math.floor(Date.parse(readFileSync(".gallery-day", "utf8").trim()) / 86400000);
    console.log(JSON.stringify(trial(talks[(day + Number(mode === "replay")) % talks.length])));
  } else throw new Error("Expected sweep BASELINE, trial or replay");
}
