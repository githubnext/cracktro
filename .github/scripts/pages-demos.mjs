import { access, cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBuild } from "../../skills/cracktro/build/index.js";
import { writeBibliography } from "../../skills/cracktro/build/bibliography.js";
import { isMain } from "../../skills/cracktro/is-main.mjs";

const demos = {
  "onnx-webgpu": [],
  tokengeist: ["figures", "references", "slides"],
};

export async function stagePagesDemos(site) {
  await access(join(site, "runtime.js"));
  for (const [demo, assets] of Object.entries(demos)) {
    const root = fileURLToPath(new URL(`../../demos/${demo}/`, import.meta.url));
    const { html, captions, bibliography } = await createBuild({ root }).validate();
    const localRuntime = 'src="../../skills/cracktro/engine/runtime.js"';
    if (!html.includes(localRuntime)) throw new Error(`${demo}: expected the checkout's shared runtime script`);
    const publishedHtml = html.replace(localRuntime, 'src="../../runtime.js"');
    const destination = join(site, "demos", demo);
    await mkdir(destination, { recursive: true });
    await Promise.all([
      ...["deck", "deck.js", "favicon.svg", "slides.md", ...assets].map(file => cp(join(root, file), join(destination, file), { recursive: true })),
      writeFile(join(destination, "index.html"), publishedHtml),
      writeFile(join(destination, "captions.js"), captions),
    ]);
    writeBibliography(destination, bibliography);
  }
}

if (isMain(import.meta.url)) await stagePagesDemos("_site");
