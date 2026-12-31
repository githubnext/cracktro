// Regenerate only this repository's checked-in preview images, never consumer decks.
import { copyFile, cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readLayout, starterSocial } from "../../skills/cracktro/scaffold.mjs";
import { renderSocial } from "../../skills/cracktro/verify/social.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const skill = join(root, "skills/cracktro");
const layout = readLayout(await readFile(join(root, ".github/cracktro.md"), "utf8"));
const scratch = await mkdtemp(join(tmpdir(), "cracktro-cards-"));
try {
  await cp(join(skill, "engine/fonts"), join(scratch, "fonts"), { recursive: true });
  await copyFile(join(skill, "starter/favicon.svg"), join(scratch, "favicon.svg"));
  const template = join(scratch, "og.html");
  const cards = new Map();
  for (const variant of ["", "minimal", "light"]) {
    const copy = variant ? {
      "social-title": `Cracktro: ${variant === "light" ? "Light" : "Minimal"} starter`,
      "social-description": "Your audience. Your story.",
    } : layout;
    await writeFile(template, starterSocial("Cracktro", copy, variant === "light" ? "light" : "auto"));
    const outFile = join(scratch, `${variant || "tutorial"}.png`);
    await renderSocial({ url: pathToFileURL(template).href, outFile, root });
    cards.set(outFile, join(skill, "starter", variant, "og.png"));
  }
  for (const demo of ["allocation-lab", "attention", "dark-matter", "gan", "dc-traffic", "ocean-carbon", "onnx-webgpu", "odyssey", "path-dependence", "the-last-chlorine", "tokengeist", "wanninkhof", "waterloo"]) {
    const dir = join(root, "demos", demo);
    const outFile = join(scratch, `${demo}.png`);
    await renderSocial({ url: pathToFileURL(join(dir, "og.html")).href, outFile, root: dir });
    cards.set(outFile, join(dir, "og.png"));
  }
  const piDir = join(root, "demos/pi");
  const piOut = join(scratch, "pi.png");
  await renderSocial({ url: pathToFileURL(join(piDir, "og.html")).href, outFile: piOut, root: piDir });
  cards.set(piOut, join(piDir, "public", "og.png"));
  const jacdacDir = join(root, "demos/jacdac");
  const jacdacOut = join(scratch, "jacdac.png");
  await renderSocial({ url: pathToFileURL(join(jacdacDir, "og.html")).href, outFile: jacdacOut, root: jacdacDir });
  cards.set(jacdacOut, join(jacdacDir, "public", "og.png"));
  for (const [image, destination] of cards) await copyFile(image, destination);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
