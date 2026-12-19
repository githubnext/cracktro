#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { loadPlaywright, screenshotURL } from "../verify/shoot.mjs";

const HELP = `Usage: node <skill-dir>/a11y/lint-contrast.mjs <deck-url> [--scheme light|dark|both] [--json]

Scan each slide and its forward reveals using Chromium and axe-core. Both
color schemes are checked by default; unsupported schemes are reported as skipped.
Exit 1 for measured contrast failures, 2 if the scan cannot complete.
Unmeasured contrast is reported for manual review and does not fail the lint.`;

export function contrastSchemes(value) {
  if (value === "both") return ["light", "dark"];
  if (value === "light" || value === "dark") return [value];
  throw new Error("--scheme must be light, dark, or both.");
}

export function contrastFindings({ violations, incomplete }, step) {
  const findings = { violations: [], incomplete: [] };
  for (const [status, rules] of Object.entries({ violations, incomplete })) {
    for (const { nodes } of rules) {
      for (const { target, any, failureSummary } of nodes) {
        const data = any[0]?.data;
        const { fgColor, bgColor, contrastRatio: ratio, expectedContrastRatio, messageKey } = data ?? {};
        const minimum = parseFloat(expectedContrastRatio);
        const measured = fgColor && bgColor && Number.isFinite(ratio) && Number.isFinite(minimum);
        if (measured && ratio >= minimum && status === "violations") continue;
        const failed = measured && ratio < minimum && (status === "violations" || messageKey === "equalRatio");
        const finding = { step, target };
        if (failed) findings.violations.push({ ...finding, ratio, minimum, foreground: fgColor, background: bgColor });
        else findings.incomplete.push({ ...finding, reason: failureSummary });
      }
    }
  }
  return findings;
}

async function scanFrame({ index, scheme }) {
  const deck = window.CracktroDeck.deck();
  const state = await deck.whenSettled({ timeout: 10000 });
  const { el: root, id } = deck.slides[index];
  if (state.index !== index || !root.classList.contains("active") ||
      deck.scheme() !== scheme || (scheme === "light" && !document.body.classList.contains("light"))) {
    throw new Error(`Slide "${id}" was not active in ${scheme} mode.`);
  }

  const restore = [];
  try {
    // Axe treats even empty canvases as images. Expose identical CSS paint for flat runtime layers only.
    for (const canvas of document.querySelectorAll("body > canvas.cracktro-stage-only:is(.cr-bg, .cr-gridc)")) {
      const style = getComputedStyle(canvas);
      if (style.position !== "fixed" || style.visibility !== "visible" || style.opacity !== "1" ||
          style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.backgroundImage !== "none" ||
          style.transform !== "none" || style.mixBlendMode !== "normal" || style.filter !== "none" ||
          style.backdropFilter !== "none" || style.clipPath !== "none" || style.maskImage !== "none" ||
          style.boxShadow !== "none" || style.borderRadius !== "0px" || style.borderWidth !== "0px" ||
          style.padding !== "0px") continue;
      const { x, y, width, height } = canvas.getBoundingClientRect();
      if (!width || !height || !canvas.width || !canvas.height) continue;

      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      let rgba;
      try {
        rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      } catch (error) {
        if (error.name !== "SecurityError") throw error;
        continue;
      }
      const pixels = new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.length / 4);
      if (!pixels.every(pixel => pixel === pixels[0])) continue;

      const [r, g, b, a] = rgba;
      const layer = a ? document.createElement("div") : null;
      if (layer) {
        layer.setAttribute("aria-hidden", "true");
        Object.assign(layer.style, {
          position: "fixed", left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`,
          zIndex: style.zIndex, pointerEvents: "none", backgroundColor: `rgba(${r}, ${g}, ${b}, ${a / 255})`,
        });
        canvas.after(layer);
      }
      const value = canvas.style.getPropertyValue("visibility");
      const priority = canvas.style.getPropertyPriority("visibility");
      const hadStyle = canvas.hasAttribute("style");
      restore.push(() => {
        canvas.style.setProperty("visibility", value, priority);
        if (!hadStyle && !canvas.style.length) canvas.removeAttribute("style");
        layer?.remove();
      });
      canvas.style.setProperty("visibility", "hidden", "important");
    }
    return await window.axe.run(root, { runOnly: ["color-contrast"], resultTypes: ["violations", "incomplete"] });
  } finally {
    for (const undo of restore) undo();
  }
}

export async function scanContrast(page, url, axePath, scheme) {
  const target = new URL(screenshotURL(url));
  target.searchParams.set("motion", "1");
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "no-preference" });
  const response = await page.goto(target.href, { waitUntil: "domcontentloaded" });
  if (response && !response.ok()) throw new Error(`Deck returned HTTP ${response.status()}.`);
  await page.waitForFunction(() => window.CracktroDeck?.deck?.());
  const { actual, slides } = await page.evaluate(scheme => {
    const deck = window.CracktroDeck.deck();
    deck.setView("stage");
    deck.kiosk(false);
    deck.tour(null);
    deck.motion(true);
    return { actual: deck.scheme(scheme), slides: deck.list().map(({ id, index }) => ({ id, index })) };
  }, scheme);
  if (actual !== scheme) {
    return { scheme, skipped: `The deck renders in ${actual} mode with the current skin.` };
  }
  if (!slides.length) throw new Error("No slides were found.");
  await page.addScriptTag({ path: axePath });
  const reports = [];
  for (const { id, index } of slides) {
    await page.evaluate(index => window.CracktroDeck.deck().go(index, { restart: true }), index);
    const report = { id, frames: 0, violations: [], incomplete: [] };
    const seen = new Set();
    for (let step = 0; ; step++) {
      const result = await page.evaluate(scanFrame, { index, scheme });
      const findings = contrastFindings(result, step);
      for (const [status, entries] of Object.entries(findings)) {
        for (const entry of entries) {
          const key = JSON.stringify([status, entry.target, entry.foreground, entry.background, entry.minimum, entry.reason]);
          if (seen.has(key)) continue;
          seen.add(key);
          report[status].push(entry);
        }
      }
      report.frames++;
      if (!await page.evaluate(() => window.CracktroDeck.deck().step(1))) break;
      if (step >= 1000) throw new Error(`Slide "${id}" exceeded 1000 reveal steps.`);
    }
    reports.push(report);
  }
  return { scheme, slides: reports };
}

function formatReport({ scans }) {
  return scans.flatMap(({ scheme, slides, skipped }) => skipped ? [`${scheme}: skipped — ${skipped}`] : [
    `${scheme}:`,
    ...slides.flatMap(({ id, frames, violations, incomplete }) => [
      `  ${id}: ${frames} frame(s), ${violations.length} failure(s), ${incomplete.length} to review`,
      ...violations.map(({ step, target, ratio, minimum, foreground, background }) =>
        `    step ${step}: ${target.join(" >> ")} — ${ratio}:1 (need ${minimum}:1; ${foreground} on ${background})`),
    ]),
  ]).join("\n");
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true, options: {
        scheme: { type: "string", default: "both" }, json: { type: "boolean" }, help: { type: "boolean" },
      },
    });
    if (values.help) console.log(HELP);
    else {
      if (positionals.length !== 1) throw new Error("Provide one deck URL. Use --help for usage.");
      const schemes = contrastSchemes(values.scheme);
      const url = new URL(positionals[0]);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Serve the deck over HTTP(S) before scanning.");
      const requireBase = process.env.CRACKTRO_NODE_MODULES
        ? join(resolve(process.env.CRACKTRO_NODE_MODULES), "package.json")
        : resolve("package.json");
      const require = createRequire(requireBase);
      const axePath = require.resolve("axe-core/axe.min.js");
      const chromium = await loadPlaywright();
      const browser = await chromium.launch({
        headless: true,
        ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
      });
      try {
        const scans = [];
        for (const scheme of schemes) {
          const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
          const errors = [];
          page.on("pageerror", error => errors.push(error.message));
          page.setDefaultTimeout(10000);
          scans.push(await scanContrast(page, url, axePath, scheme));
          if (errors.length) throw new Error(`${scheme} browser errors:\n${errors.join("\n")}`);
          await page.close();
        }
        const report = { rule: "color-contrast", scans };
        console.log(values.json ? JSON.stringify(report, null, 2) : formatReport(report));
        if (scans.every(scan => scan.skipped)) process.exitCode = 2;
        else if (scans.some(scan => scan.slides?.some(slide => slide.violations.length))) process.exitCode = 1;
      } finally {
        await browser.close();
      }
    }
  } catch (error) {
    console.error(`cracktro contrast: ${error.message}`);
    process.exitCode = 2;
  }
}
