#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, LAYOUT, readLayout, thumbnailMode } from "../build/layout.js";
import { withBrowserPage } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/social.mjs <og.html URL> [options]

Render an editable social template to a 1200x630 PNG using verify/shoot.mjs.
No deck runtime is needed. Waits for fonts and images before capturing.

  --out <file.png>  Output file (default: og.png); refuses to replace any file
  --timeout <ms>    Load/asset timeout (default: 10000)
  --help            Show help without requiring a browser

Uses shoot.mjs's existing optional Playwright install and CHROME_PATH settings.
No dependency is installed. Serve the deck first, then pass its og.html URL.
This command never edits talk HTML, layout metadata, or the template.
It respects thumbnailGeneration: off independently of slide imageGeneration.
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: "boolean" }, out: { type: "string", default: "og.png" }, timeout: { type: "string", default: "10000" } },
  });
  if (values.help) return { help: true };
  if (positionals.length !== 1) throw new Error("One social template URL is required. Use --help for usage.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw new Error("Template URL must use http:, https: or file:.");
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  if (!/\.png$/i.test(values.out)) throw new Error("--out must name a .png file.");
  return { url: url.href, outFile: resolve(values.out), timeout };
}

export async function renderSocial({ outFile = resolve("og.png"), timeout = 10000, log = console.log, root, ...options }) {
  const template = new URL(options.url);
  const layouts = new Set([root, findLayoutRoot(dirname(outFile)),
    template.protocol === "file:" && findLayoutRoot(dirname(fileURLToPath(template)))].filter(Boolean));
  if (!layouts.size) layouts.add(findLayoutRoot(process.cwd()));
  for (const layoutRoot of layouts) {
    if (!layoutRoot) continue;
    const layout = readLayout(await readFile(join(layoutRoot, LAYOUT), "utf8"));
    if (thumbnailMode(layout.thumbnailGeneration) === "off") throw new Error("Thumbnail rendering disabled by thumbnailGeneration: off.");
  }
  const existing = await lstat(outFile).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (existing) throw new Error(`Refusing to replace existing social image: ${outFile}. Choose another --out path.`);
  const png = await withBrowserPage({ ...options, timeout, viewport: { width: 1200, height: 630 } }, async page => {
    await page.waitForFunction(async () => {
      await document.fonts.ready;
      if ([...document.fonts].some(font => font.status === "error")) throw new Error("A social template font failed to load.");
      await Promise.all([...document.images].map(image => image.decode()));
      return true;
    }, undefined, { timeout });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight);
    if (overflow) throw new Error("Social template overflows 1200x630. Shorten the copy or adjust og.html before rendering.");
    return page.screenshot({ type: "png", animations: "disabled" });
  });
  await mkdir(dirname(outFile), { recursive: true });
  // Exclusive creation protects custom assets even if another writer races the render.
  await writeFile(outFile, png, { flag: "wx" });
  log(`Rendered social preview at 1200x630: ${outFile}`);
  return { outFile, width: 1200, height: 630 };
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else await renderSocial(options);
  } catch (error) {
    console.error(`cracktro social: ${error.message}`);
    process.exitCode = 1;
  }
}
