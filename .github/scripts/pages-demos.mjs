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
  cyp2d6: {
    assets: ["references", "slides", "bibliography.bib"],
    paper: true,
    paperFinishOverride: "Publish the CYP2D6 demo while independent Story Rank review is pending.",
  },
  gan: { assets: ["assets", "fonts", "references", "refresh", "slides"], paper: true },
  "onnx-webgpu": { assets: [], paper: false },
  odyssey: { assets: ["references", "refresh"], paper: true },
  "path-dependence": { assets: ["assets", "fonts", "references", "refresh", "sim", "sim.js", "slides"], paper: true },
  "self-determination": { assets: ["references", "slides", "bibliography.bib"], paper: true },
  tokengeist: { assets: ["figures", "references", "slides"], paper: true },
  wanninkhof: { assets: ["references", "refresh", "slides"], paper: true },
};

// Preserve the already-published paper demos only while their source inputs remain byte-for-byte unchanged.
const legacyPaperInputs = {
  attention: "e162da3fd36ed3bdc67f37cd7d9c89fc86410147a7ecfa4c3587ad1d54de00d5",
  gan: "653874ad75ecc80135c95789f353b71d1ae45d935c3c268f85866b1985698b1a",
  odyssey: "3063cb9587720738657658553b2aeb943824e221476529d92b46fbad0af0c892",
  "path-dependence": "c36fbedd4a028a069da31316efc8dfb427e2199e58476c45048b12503120e0f9",
  "self-determination": "6ee6880095d6d7485798217136e9c2c3b2ea7ff9223051e3eeb3baecbf95c110",
  tokengeist: "7580196f1158f44379e7fb6a91894430e2f76bc423eb298154f6ffa36b69cb2a",
  wanninkhof: "68fc23b15b4b0163493f45350fde68d509ab6b4484679337369010f87c26d1f5",
};

async function requirePaperFinish(root, demo, fingerprint) {
  if (legacyPaperInputs[demo] === fingerprint) return;
  const path = join(root, ".github", "paper-finish.json");
  let report;
  try {
    report = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") throw new Error(`${demo}: paper gallery staging requires current finish evidence at .github/paper-finish.json`);
    if (error instanceof SyntaxError) throw new Error(`${demo}: .github/paper-finish.json is not valid JSON`);
    throw error;
  }
  if (!report || typeof report !== "object" || Array.isArray(report))
    throw new Error(`${demo}: .github/paper-finish.json must contain a completion report object`);
  const reviewers = Array.isArray(report.reviewers) && report.reviewers.every(handle => typeof handle === "string")
    ? report.reviewers.map(handle => handle.trim().replace(/^@/, "").toLowerCase()) : [];
  const author = typeof report.author === "string" ? report.author.trim().replace(/^@/, "").toLowerCase() : "";
  const valid = report.pass === true && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(report.revision || "") &&
    report.inputFingerprint === fingerprint && typeof report.author === "string" && report.author.trim() &&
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
  if (!valid) throw new Error(`${demo}: paper finish evidence is incomplete or stale; rerun paper/finish.mjs for the staged inputs`);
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
  for (const [demo, { assets, paper, paperFinishOverride }] of Object.entries(registry)) {
    const root = join(sourceRoot, demo);
    if (typeof paper !== "boolean") throw new Error(`${demo}: gallery registration must declare whether it is a paper demo`);
    if (paperFinishOverride !== undefined) {
      if (!paper || typeof paperFinishOverride !== "string" || !paperFinishOverride.trim())
        throw new Error(`${demo}: paperFinishOverride requires paper: true and a nonempty operator reason`);
      console.warn(`${demo}: Pages operator skipped the paper finish check: ${paperFinishOverride.trim()}`);
    } else if (paper || await hasPaperBibliography(root)) {
      await requirePaperFinish(root, demo, paperInputFingerprint(root));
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
    const publishedHtml = html
      .replace(localRuntime, 'src="../../runtime.js"')
      .replace(standaloneRuntime, 'src="../../runtime.js"');
    const destination = join(site, "demos", demo);
    await mkdir(destination, { recursive: true });
    await Promise.all([
      ...["deck", "deck.js", "favicon.svg", "og.png", "slides.md", ...assets].map(file => cp(join(root, file), join(destination, file), { recursive: true })),
      writeFile(join(destination, "index.html"), publishedHtml),
      writeFile(join(destination, "captions.js"), captions),
    ]);
    writeBibliography(destination, bibliography);
  }
}

if (isMain(import.meta.url)) await stagePages("_site");
