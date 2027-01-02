#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import createDebug from "./debug.mjs";
import { isMain } from "./is-main.mjs";
import { startPreview } from "./serve.mjs";
import { withBrowserPage } from "./verify/shoot.mjs";

const log = createDebug("cracktro:pdf:export");

const HELP = `Usage: node <skill-dir>/pdf.mjs [--dir DIR] [--serve DIR] [--format slides|spreads|camera|reading]

Export all slides to slides.pdf (default), spreads.pdf, camera.pdf or
reading.html beside the deck's index.html, replacing any
previous export after success. Uses the configured layout unless --dir is set.
Use --serve with --dir for shared assets outside the deck's parent directory.
Requires Playwright and Chromium (or CHROME_PATH). No server setup needed.`;

async function exportSlides(page, temp, format) {
  const started = Date.now();
  await page.locator(".slide.active").first().waitFor();
  log("deck ready after %dms; opening share dialog", Date.now() - started);
  await page.keyboard.press("s");
  const share = page.locator("dialog.cr-shr");
  await share.locator("input[value=pdf]").check();
  const view = share.locator("#shr-tour");
  const tour = await view.inputValue();
  if (tour) await view.selectOption({ value: "" });
  log("tour view selected: %s", tour ? "reset to all slides" : "already all slides");
  if (format !== "slides") await share.locator("#shr-format").selectOption(format);
  const timeout = 600000;
  log("requesting %s download (timeout %dms)", format, timeout);
  const [download] = await Promise.all([
    Promise.race([
      page.waitForEvent("download", { timeout }),
      page.waitForEvent("console", {
        timeout, predicate: message => message.text().startsWith("CracktroDeck: PDF export failed"),
      }).then(message => { throw new Error(message.text()); }),
    ]),
    share.getByRole("button", { name: format === "reading" ? "Download HTML" : "Download PDF" }).click(),
  ]).catch(error => {
    log("%s export failed after %dms: %s", format, Date.now() - started, error.name);
    throw error;
  });
  log("download started after %dms; saving to temporary file", Date.now() - started);
  await download.saveAs(temp);
  log("download saved after %dms", Date.now() - started);
}

export async function generatePDF(options = {}) {
  const { format = "slides" } = options;
  if (!["slides", "spreads", "camera", "reading"].includes(format)) {
    log("rejected export format %s", format);
    throw new Error(`Unknown export format: ${format}`);
  }
  const started = Date.now();
  const { server, url, deck } = await startPreview({ ...options, port: 0 });
  log("format %s; deck %s; preview %s; serve override %s", format, deck, url, options.serve ? "yes" : "no");
  const output = join(deck, format === "reading" ? "reading.html" : `${format}.pdf`);
  const temp = join(deck, `.slides-${randomUUID()}.tmp`);
  try {
    await withBrowserPage({ url, timeout: 30000 }, page => exportSlides(page, temp, format));
    await rename(temp, output);
    log("replaced %s after %dms", output, Date.now() - started);
    return output;
  } finally {
    server.close();
    await rm(temp, { force: true });
    log("closed preview and removed any temporary file");
  }
}

if (isMain(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      dir: { type: "string" }, serve: { type: "string" }, format: { type: "string" }, help: { type: "boolean" },
    } });
    console.log(values.help ? HELP : await generatePDF(values));
  } catch (error) {
    console.error(`pdf: ${error.message}`);
    process.exitCode = 1;
  }
}
