#!/usr/bin/env node
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { settleSlide, withDeckPage } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/spatial.mjs <deck-url> [--json] [--timeout <ms>]

Inspect every spatial spread at 1280x720. Report the percentage of panes
with a visible title and graphic and no dense, miniature-slide-like visual.
Dense means more than 120 characters or four text blocks in a selected visual.
This is a heuristic, not a substitute for inspecting the spread.

  --json          Print the complete report as JSON
  --timeout <ms>  Load and settle timeout (default: 10000)
  --help          Show help

Exit 0: all panes pass; 1: one or more panes need review; 2: tool error.
Requires the optional Playwright and Chromium used by verify/shoot.mjs.
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: "boolean" }, json: { type: "boolean" }, timeout: { type: "string", default: "10000" } },
  });
  if (values.help) return { help: true };
  if (positionals.length !== 1) throw new Error("Provide exactly one deck URL.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Deck URL must use http: or https:.");
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  url.searchParams.set("layout", "spatial");
  return { url: url.href, timeout, json: !!values.json };
}

async function visibleCount(locator) {
  let visible = 0;
  for (let i = 0, count = await locator.count(); i < count; i++)
    if (await locator.nth(i).isVisible()) visible++;
  return visible;
}

async function hasVisible(locator) {
  for (let i = 0, count = await locator.count(); i < count; i++)
    if (await locator.nth(i).isVisible()) return true;
  return false;
}

// Inspect the rendered parts through locators, without executing page scripts.
export async function inspectSpread(page) {
  const frames = page.locator(".stage > [data-cr-frame]");
  const panes = [];
  for (let i = 0, count = await frames.count(); i < count; i++) {
    const frame = frames.nth(i), title = frame.locator('[data-cr-part="title"]').first();
    const visuals = frame.locator('[data-cr-part="visual"]');
    let graphic = false, textBlocks = 0;
    const text = [];
    for (let j = 0, total = await visuals.count(); j < total; j++) {
      const visual = visuals.nth(j);
      if (!await visual.isVisible()) continue;
      const svg = await visual.locator("xpath=self::*[namespace-uri()='http://www.w3.org/2000/svg']").count();
      const media = await visual.locator("xpath=self::canvas | self::img | self::video").count();
      const role = await visual.getAttribute("role");
      const svgShape = svg && await visual.locator("xpath=self::*[local-name()='path' or local-name()='rect' or local-name()='circle' or local-name()='ellipse' or local-name()='line' or local-name()='polyline' or local-name()='polygon' or local-name()='image' or local-name()='use' or local-name()='foreignObject']").count();
      graphic ||= !!media || (!svg && role === "img") || await visual.getAttribute("data-cr-chart") !== null ||
        !!svgShape ||
        await hasVisible(visual.locator("svg :is(path,rect,circle,ellipse,line,polyline,polygon,image,use,foreignObject), canvas, img, video, :not(svg)[role=img], [data-cr-chart]")) ||
        (svg && await hasVisible(visual.locator(":is(path,rect,circle,ellipse,line,polyline,polygon,image,use,foreignObject)")));
      if (svg) {
        const labels = visual.locator("text");
        const parts = [];
        for (let k = 0, n = await labels.count(); k < n; k++)
          if (await labels.nth(k).isVisible()) parts.push(await labels.nth(k).textContent() || "");
        if (await visual.locator("xpath=self::*[local-name()='text']").count())
          parts.push(await visual.textContent() || "");
        text.push(parts.join(" ").replace(/\s+/g, " ").trim());
      } else {
        text.push((await visual.innerText()).replace(/\s+/g, " ").trim());
      }
      const blocks = "p,li,h1,h2,h3,h4,pre,td,th";
      textBlocks += await visibleCount(visual.locator(blocks));
      textBlocks += await visual.locator("xpath=self::p | self::li | self::h1 | self::h2 | self::h3 | self::h4 | self::pre | self::td | self::th").count();
    }
    panes.push({
      id: await frame.getAttribute("data-cr-frame"),
      title: !!await title.count() && await title.isVisible() && !!(await title.textContent() || "").trim(),
      graphic: !!graphic,
      characters: text.join(" ").trim().length,
      textBlocks,
    });
  }
  return panes;
}

export function summarize(panes) {
  if (!panes.length) throw new Error("No spatial panes were inspected.");
  const results = panes.map(pane => ({
    ...pane,
    findings: [
      ...(!pane.title ? ["missing-title"] : []),
      ...(!pane.graphic ? ["missing-graphic"] : []),
      ...(pane.characters > 120 || pane.textBlocks > 4 ? ["dense-visual"] : []),
    ],
  }));
  const passed = results.filter(p => !p.findings.length).length;
  return { total: results.length, passed, percent: Math.round(passed * 1000 / results.length) / 10, panes: results };
}

export async function inspectSpatial(page, slides, { timeout = 10000 } = {}) {
  if (!slides.length) throw new Error("The deck has no slides.");
  await page.locator('.stage[data-layout="spatial"]').waitFor({ timeout });
  if (!await page.locator(".stage[data-overview]").count()) await page.keyboard.press("Escape");
  await page.locator(".stage[data-overview]").waitFor({ timeout });
  const panes = new Map();
  while (true) {
    await page.locator(".stage > [data-cr-frame]").first().waitFor({ timeout });
    await settleSlide(page, slides[0], timeout, "while inspecting the spatial spread");
    const spread = await inspectSpread(page);
    if (!spread.length) throw new Error("Spatial spread has no panes.");
    for (const pane of spread) {
      if (panes.has(pane.id)) throw new Error(`Spatial traversal repeated pane "${pane.id}".`);
      panes.set(pane.id, pane);
    }
    const next = page.getByRole("button", { name: "Next spread", exact: true });
    if (await next.isDisabled()) break;
    const first = await page.locator(".stage > [data-cr-frame]").first().elementHandle();
    await next.click();
    await first.waitForElementState("hidden", { timeout });
  }
  const missing = slides.filter(slide => !panes.has(slide.id)).map(slide => slide.id);
  if (missing.length) throw new Error(`Spatial traversal missed slides: ${missing.join(", ")}`);
  return summarize([...panes.values()]);
}

export async function spatial({ log = console.log, timeout = 10000, ...options }) {
  const url = new URL(options.url);
  url.searchParams.set("layout", "spatial");
  url.hash = "";
  const report = await withDeckPage({ ...options, url: url.href, timeout }, (page, slides) => inspectSpatial(page, slides, { timeout }));
  if (options.json) log(JSON.stringify(report, null, 2));
  else {
    log(`Spatial pane quality: ${report.passed}/${report.total} (${report.percent}%)`);
    for (const pane of report.panes) if (pane.findings.length)
      log(`#${pane.id}: ${pane.findings.join(", ")} (${pane.characters} characters, ${pane.textBlocks} text blocks)`);
  }
  return report;
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else {
      const report = await spatial(options);
      if (report.passed !== report.total) process.exitCode = 1;
    }
  } catch (error) {
    console.error(`cracktro spatial: ${error.message}`);
    process.exitCode = 2;
  }
}
