#!/usr/bin/env node
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { withDeckPage } from "./shoot.mjs";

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

// Executed in the page so it observes the actual selected and reframed parts.
export function inspectSpread() {
  const visible = node => {
    const r = node.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const graphic = node => {
    if (!visible(node)) return false;
    if (node.matches("svg")) return [...node.querySelectorAll("path,rect,circle,ellipse,line,polyline,polygon,image,use,foreignObject")]
      .some(visible);
    if (node.matches("canvas,img,video,[role=img],[data-cr-chart]")) return true;
    const s = getComputedStyle(node);
    const painted = s.backgroundImage !== "none" || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(s.backgroundColor) ||
      ["Top", "Right", "Bottom", "Left"].some(edge => parseFloat(s[`border${edge}Width`]) > 0 && s[`border${edge}Style`] !== "none");
    return painted && !node.textContent.trim();
  };
  return [...document.querySelectorAll(".stage > [data-cr-frame]")].map(frame => {
    const title = frame.querySelector('[data-cr-part="title"]');
    const visuals = [...frame.querySelectorAll('[data-cr-part="visual"]')].filter(visible);
    const text = visuals.map(node => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const parts = [];
      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement;
        if (parent && !parent.closest("defs,title,desc") && visible(parent)) parts.push(walker.currentNode.textContent);
      }
      return parts.join(" ").replace(/\s+/g, " ").trim();
    }).join(" ").trim();
    const selector = "p,li,h1,h2,h3,h4,pre,td,th";
    const blocks = visuals.reduce((count, node) => count +
      [node, ...node.querySelectorAll(selector)].filter(child => child.matches(selector) && visible(child)).length, 0);
    return {
      id: frame.dataset.crFrame,
      title: !!title && !!title.textContent.trim() && visible(title),
      graphic: visuals.some(node => graphic(node) || [...node.querySelectorAll("*")].some(graphic)),
      characters: text.length,
      textBlocks: blocks,
    };
  });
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
  await page.evaluate(async ({ index, timeout }) => {
    const deck = window.CracktroDeck.deck();
    deck.go(index, { restart: true });
    await deck.setLayout("spatial");
    await deck.whenSettled({ timeout });
  }, { index: slides[0].index, timeout });
  if (!await page.locator(".stage[data-overview]").count()) await page.keyboard.press("Escape");
  await page.locator(".stage[data-overview]").waitFor({ timeout });
  const panes = new Map();
  while (true) {
    await page.evaluate(timeout => window.CracktroDeck.deck().whenSettled({ timeout }), timeout);
    const spread = await page.evaluate(inspectSpread);
    if (!spread.length) throw new Error("Spatial spread has no panes.");
    for (const pane of spread) {
      if (panes.has(pane.id)) throw new Error(`Spatial traversal repeated pane "${pane.id}".`);
      panes.set(pane.id, pane);
    }
    const next = page.getByRole("button", { name: "Next spread", exact: true });
    if (await next.isDisabled()) break;
    await next.click();
    await page.waitForFunction(id => !document.querySelector(`.stage > [data-cr-frame="${CSS.escape(id)}"]`), spread[0].id, { timeout });
  }
  const missing = slides.filter(slide => !panes.has(slide.id)).map(slide => slide.id);
  if (missing.length) throw new Error(`Spatial traversal missed slides: ${missing.join(", ")}`);
  return summarize([...panes.values()]);
}

export async function spatial({ log = console.log, timeout = 10000, ...options }) {
  const report = await withDeckPage({ ...options, timeout }, (page, slides) => inspectSpatial(page, slides, { timeout }));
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
