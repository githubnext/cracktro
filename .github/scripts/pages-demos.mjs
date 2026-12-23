import { access, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBuild } from "../../skills/cracktro/build/index.js";
import { writeBibliography } from "../../skills/cracktro/build/bibliography.js";
import { loadLayout } from "../../skills/cracktro/build/layout.js";
import { loadOntology, syncOntology } from "../../skills/cracktro/build/ontology.js";
import { RANK_TARGET_SHARE } from "../../skills/cracktro/build/rank.js";
import { loadSlides } from "../../skills/cracktro/build/slides.js";
import { isMain } from "../../skills/cracktro/is-main.mjs";
import { paperInputFingerprint } from "../../skills/cracktro/paper/finish.mjs";
import { copyOntologyAssets, syncLoaderThumbnail } from "../../skills/cracktro/scaffold.mjs";

const demos = {
  attention: { assets: ["assets", "fonts", "migrations", "operators", "references", "slides", "worker"], paper: true },
  cyp2d6: { assets: ["references", "slides", "bibliography.bib"], paper: true },
  gan: { assets: ["assets", "fonts", "references", "refresh", "slides"], paper: true },
  "low-power-cmos": { assets: ["references", "refresh", "slides"], paper: true },
  "ocean-carbon": { assets: ["references", "refresh"], paper: true },
  "the-last-chlorine": { assets: ["references", "refresh", "slides"], paper: true },
  "onnx-webgpu": { assets: [], paper: false },
  odyssey: { assets: ["references", "refresh"], paper: true },
  "path-dependence": { assets: ["assets", "fonts", "references", "refresh", "sim", "sim.js", "slides"], paper: true },
  "self-determination": { assets: ["references", "slides", "bibliography.bib"], paper: true },
  tokengeist: { assets: ["figures", "references", "slides"], paper: true },
  wanninkhof: { assets: ["references", "refresh", "slides"], paper: true },
  waterloo: { assets: ["armies.js", "fonts", "references", "refresh", "scenes.js", "score.js", "stage.js"], paper: false },
};

async function paperFinishIssue(root) {
  const path = join(root, ".github", "paper-finish.json");
  let report;
  try {
    report = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return "missing .github/paper-finish.json";
    if (error instanceof SyntaxError) return ".github/paper-finish.json is not valid JSON";
    throw error;
  }
  if (!report || typeof report !== "object" || Array.isArray(report))
    return ".github/paper-finish.json must contain a completion report object";
  const reviewers = Array.isArray(report.reviewers) && report.reviewers.every(handle => typeof handle === "string")
    ? report.reviewers.map(handle => handle.trim().replace(/^@/, "").toLowerCase()) : [];
  const author = typeof report.author === "string" ? report.author.trim().replace(/^@/, "").toLowerCase() : "";
  const valid = report.pass === true && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(report.revision || "") &&
    typeof report.author === "string" && report.author.trim() &&
    reviewers.length >= 2 && new Set(reviewers).size >= 2 &&
    reviewers.every(handle => handle && handle !== author) && Number.isSafeInteger(report.ranked) && report.ranked > 0 &&
    Array.isArray(report.below) && report.below.length === 0 &&
    report.distributionPass === true && Number.isSafeInteger(report.targetCount) &&
    report.targetCount <= report.ranked && Number.isSafeInteger(report.targetRequired) &&
    report.targetRequired === Math.ceil(report.ranked * RANK_TARGET_SHARE) &&
    report.targetCount >= report.targetRequired &&
    report.targetShare === Math.round((report.targetCount / report.ranked) * 1000) / 1000 &&
    Array.isArray(report.boringnessFailures) && report.boringnessFailures.length === 0 &&
    Array.isArray(report.missing) && report.missing.length === 0 &&
    Array.isArray(report.errors) && report.errors.length === 0 &&
    typeof report.finale?.id === "string" && report.finale.id.trim() &&
    Number.isFinite(report.finale.score) && report.finale.score >= 90 && report.finale.score <= 100 &&
    report.liveness?.complete === true && report.liveness.pass === true &&
    Array.isArray(report.liveness.chartFailures) && report.liveness.chartFailures.length === 0;
  if (!valid) return "paper finish evidence is incomplete";
  if (report.inputFingerprint !== paperInputFingerprint(root)) return "paper finish evidence is stale";
}

async function hasPaperBibliography(root) {
  for (const file of ["bibliography.bib", "bibliography.csl.json", "bibliography.json"]) {
    try {
      await access(join(root, file));
      return true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return false;
}

export async function stagePages(site) {
  await cp(new URL("../../skills/cracktro/starter/og.png", import.meta.url), join(site, "og.png"));
  const index = join(site, "index.html");
  const starter = await readFile(index, "utf8");
  // Pages scaffolds into _site instead of the configured demo/ directory.
  const layout = loadLayout(fileURLToPath(new URL("../../", import.meta.url)));
  const graph = loadOntology(layout.ontology, loadSlides(join(layout.root, "skills/cracktro/starter/slides.md")));
  await stagePagesDemos(site, !!graph);
  const withDemos = starter.replace(/<html\b/, '<html data-cracktro-demo-base="./demos/"');
  await writeFile(index, syncOntology(syncLoaderThumbnail(withDemos, "./og.png"), graph));
}

export async function stagePagesDemos(site, starterGraph = false, {
  registry = demos,
  sourceRoot = fileURLToPath(new URL("../../demos/", import.meta.url)),
} = {}) {
  await access(join(site, "runtime.js"));
  let graphCopied = false;
  for (const [demo, { assets, paper }] of Object.entries(registry)) {
    const root = join(sourceRoot, demo);
    if (typeof paper !== "boolean") throw new Error(`${demo}: gallery registration must declare whether it is a paper demo`);
    if (paper || await hasPaperBibliography(root)) {
      const issue = await paperFinishIssue(root);
      if (issue) console.warn(`${demo}: Pages staging without verified paper completion: ${issue}; rerun paper/finish.mjs for these inputs`);
    }
    const { html, captions, bibliography, ontology } = await createBuild({ root }).validate();
    if (!graphCopied && (starterGraph || ontology)) {
      copyOntologyAssets(site);
      graphCopied = true;
    }
    const localRuntime = 'src="../../skills/cracktro/engine/runtime.js"';
    const standaloneRuntime = 'src="./runtime.js"';
    if (!html.includes(localRuntime) && !html.includes(standaloneRuntime)) {
      throw new Error(`${demo}: expected the checkout's shared or standalone runtime script`);
    }
    const localSim = 'src="../../skills/cracktro/engine/sim.js"';
    const helpers = ["voxel.js", "measurements.js"].filter(file => html.includes(`src="../../skills/cracktro/engine/${file}"`));
    const publishedHtml = html
      .replace(localRuntime, 'src="../../runtime.js"')
      .replace(standaloneRuntime, 'src="../../runtime.js"')
      .replace(localSim, 'src="../../sim.js"')
      .replace(/src="\.\.\/\.\.\/skills\/cracktro\/engine\/(voxel|measurements)\.js"/g, 'src="../../$1.js"');
    // sim.js loads knobs.js from beside itself, so both sit next to the site runtime.
    if (html.includes(localSim)) await Promise.all(["sim.js", "knobs.js"].map(file =>
      cp(new URL(`../../skills/cracktro/engine/${file}`, import.meta.url), join(site, file))));
    await Promise.all(helpers.map(file => cp(new URL(`../../skills/cracktro/engine/${file}`, import.meta.url), join(site, file))));
    const destination = join(site, "demos", demo);
    await mkdir(destination, { recursive: true });
    // Let in-flight writes finish before callers can clean up a failed staging directory.
    const results = await Promise.allSettled([
      ...["deck", "deck.js", "favicon.svg", "og.png", "slides.md", ...assets].map(file => cp(join(root, file), join(destination, file), { recursive: true })),
      writeFile(join(destination, "index.html"), publishedHtml),
      writeFile(join(destination, "captions.js"), captions),
    ]);
    const failure = results.find(result => result.status === "rejected");
    if (failure) throw failure.reason;
    writeBibliography(destination, bibliography);
  }
}

if (isMain(import.meta.url)) await stagePages("_site");
