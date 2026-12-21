#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "./is-main.mjs";
import { startPreview } from "./serve.mjs";
import { withBrowserPage } from "./verify/shoot.mjs";

const HELP = `Usage: node <skill-dir>/pdf.mjs [--dir DIR] [--serve DIR]

Export all slides to slides.pdf beside the deck's index.html, replacing any
previous export after success. Uses the configured layout unless --dir is set.
Use --serve with --dir for shared assets outside the deck's parent directory.
Requires Playwright and Chromium (or CHROME_PATH). No server setup needed.`;

async function exportSlides(page, temp) {
  await page.locator(".slide.active").first().waitFor();
  await page.keyboard.press("s");
  const share = page.locator("dialog.cr-shr");
  await share.locator("input[value=pdf]").check();
  const view = share.locator("#shr-tour");
  if (await view.inputValue()) await view.selectOption({ value: "" });
  const timeout = 600000;
  const [download] = await Promise.all([
    Promise.race([
      page.waitForEvent("download", { timeout }),
      page.waitForEvent("console", {
        timeout, predicate: message => message.text().startsWith("CracktroDeck: PDF export failed"),
      }).then(message => { throw new Error(message.text()); }),
    ]),
    share.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  await download.saveAs(temp);
}

export async function generatePDF(options = {}) {
  const { server, url, deck } = await startPreview({ ...options, port: 0 });
  const output = join(deck, "slides.pdf");
  const temp = join(deck, `.slides-${randomUUID()}.tmp`);
  try {
    await withBrowserPage({ url, timeout: 30000 }, page => exportSlides(page, temp));
    await rename(temp, output);
    return output;
  } finally {
    server.close();
    await rm(temp, { force: true });
  }
}

if (isMain(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      dir: { type: "string" }, serve: { type: "string" }, help: { type: "boolean" },
    } });
    console.log(values.help ? HELP : await generatePDF(values));
  } catch (error) {
    console.error(`pdf: ${error.message}`);
    process.exitCode = 1;
  }
}
