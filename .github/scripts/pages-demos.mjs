import { access, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBuild } from "../../skills/cracktro/build/index.js";
import { writeBibliography } from "../../skills/cracktro/build/bibliography.js";
import { loadLayout } from "../../skills/cracktro/build/layout.js";
import { loadOntology, syncOntology } from "../../skills/cracktro/build/ontology.js";
import { loadSlides } from "../../skills/cracktro/build/slides.js";
import { isMain } from "../../skills/cracktro/is-main.mjs";
import { copyOntologyAssets, syncLoaderThumbnail } from "../../skills/cracktro/scaffold.mjs";

const demos = {
  attention: ["assets", "fonts", "migrations", "operators", "references", "slides", "worker"],
  gan: ["assets", "fonts", "references", "refresh", "slides"],
  "onnx-webgpu": [],
  odyssey: ["references", "refresh"],
  "path-dependence": ["assets", "data", "fonts", "references", "refresh", "slides"],
  "self-determination": ["references", "slides", "bibliography.bib"],
  tokengeist: ["figures", "references", "slides"],
  wanninkhof: ["references", "refresh", "slides"],
};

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

export async function stagePagesDemos(site, starterGraph = false) {
  await access(join(site, "runtime.js"));
  let graphCopied = false;
  for (const [demo, assets] of Object.entries(demos)) {
    const root = fileURLToPath(new URL(`../../demos/${demo}/`, import.meta.url));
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
