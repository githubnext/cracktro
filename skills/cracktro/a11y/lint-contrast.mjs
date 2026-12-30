#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findLayoutRoot, findWorkspace } from "../build/layout.js";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright, screenshotURL, selectSlides } from "../verify/shoot.mjs";
import { workspace } from "../workspace.mjs";
import { resolveAxePath } from "./axe-path.mjs";

export const HELP = `Usage: node <skill-dir>/a11y/lint-contrast.mjs (<deck-url> | --serve [--root <dir>]) [--slides <ids>] [--themes light,dark] [--json]

Scan slides and forward reveals using Chromium and axe-core (or the built-in
solid-color checker if axe-core is unavailable). See a11y.md for locked setup.
Unsupported schemes are reported as skipped.
  --serve                   Start an ephemeral local preview server using .github/cracktro.md
  --root <dir>              Layout root or deck directory for --serve (default: process.cwd())
  --slides <ids>            Comma-separated slide IDs (default: all)
  --themes <themes>         Comma-separated light, dark (default: both)
  --scheme light|dark|both  Alternative to --themes
  --json                    Print the detailed report as JSON
Exit 1 for measured contrast failures, 2 if the scan cannot complete.
Unmeasured contrast is reported for manual review and does not fail the lint.`;

async function startLocalPreview(root = process.cwd()) {
  const resolved = resolve(root);
  const layoutRoot = findLayoutRoot(resolved);
  const host = layoutRoot && findWorkspace(layoutRoot);
  return host
    ? workspace(["preview", relative(host, layoutRoot) || ".", "--root", host, "--port", "0"])
    : startPreview(layoutRoot ? { cwd: layoutRoot, port: 0 } : { cwd: resolved, dir: resolved, port: 0 });
}

export function contrastSchemes(value) {
  if (value === "both") return ["light", "dark"];
  if (value === "light" || value === "dark") return [value];
  throw new Error("--scheme must be light, dark, or both.");
}

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, options: {
      serve: { type: "boolean" }, root: { type: "string" },
      slides: { type: "string" }, themes: { type: "string" }, scheme: { type: "string" },
      json: { type: "boolean" }, help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return { help: true };
  let url;
  if (values.serve) {
    if (positionals.length > 0) throw new Error("Provide either a deck URL or --serve, not both.");
  } else {
    if (values.root !== undefined) throw new Error("--root requires --serve.");
    if (positionals.length !== 1) throw new Error("Provide one deck URL (or pass --serve). Use --help for usage.");
    url = new URL(positionals[0]);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Serve the deck over HTTP(S) before scanning.");
  }
  const ids = values.slides?.split(",").map(id => id.trim()) ?? [];
  if (ids.includes("")) throw new Error("--slides requires comma-separated slide IDs.");
  if (values.themes !== undefined && values.scheme !== undefined) throw new Error("Use either --themes or --scheme, not both.");
  const schemes = values.themes === undefined ? contrastSchemes(values.scheme ?? "both")
    : [...new Set(values.themes.split(",").map(theme => theme.trim()))];
  if (schemes.some(theme => !["light", "dark"].includes(theme))) throw new Error("--themes accepts only light and dark, separated by a comma.");
  return {
    ...(values.serve ? { serve: true } : { url }),
    ...(values.root !== undefined ? { root: resolve(values.root) } : {}),
    ids, schemes, json: values.json,
  };
}

export function contrastFindings({ violations, incomplete }, step) {
  const findings = { violations: [], incomplete: [] };
  for (const [status, rules] of Object.entries({ violations, incomplete })) {
    for (const { nodes } of rules) {
      for (const { target, any, failureSummary, text } of nodes) {
        const data = any[0]?.data;
        const { fgColor, bgColor, contrastRatio: ratio, expectedContrastRatio, messageKey } = data ?? {};
        const minimum = parseFloat(expectedContrastRatio);
        const measured = fgColor && bgColor && Number.isFinite(ratio) && Number.isFinite(minimum);
        if (measured && ratio >= minimum && status === "violations") continue;
        const failed = measured && ratio < minimum && (status === "violations" || messageKey === "equalRatio");
        const finding = { step, target };
        if (failed) findings.violations.push({ ...finding, ratio, minimum, foreground: fgColor, background: bgColor, text });
        else findings.incomplete.push({ ...finding, reason: failureSummary });
      }
    }
  }
  return findings;
}

async function scanFrame({ index, scheme, useAxe }) {
  const deck = window.CracktroDeck.deck();
  const state = await deck.whenSettled({ timeout: 10000 });
  const { el: root, id } = deck.slides[index];
  if (state.index !== index || !root.classList.contains("active") ||
      deck.scheme() !== scheme || (scheme === "light" && !document.body.classList.contains("light"))) {
    throw new Error(`Slide "${id}" was not active in ${scheme} mode.`);
  }

  const restore = [];
  let complexStagePaint = false;
  function override(element, property, value) {
    const previous = element.style.getPropertyValue(property);
    const priority = element.style.getPropertyPriority(property);
    const hadStyle = element.hasAttribute("style");
    restore.push(() => {
      element.style.setProperty(property, previous, priority);
      if (!hadStyle && !element.style.length) element.removeAttribute("style");
    });
    element.style.setProperty(property, value, "important");
  }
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
        restore.push(() => layer.remove());
        // Axe can fall back to the page behind a transformed stage, even on an authored light band.
        if (canvas.classList.contains("cr-bg") && a === 255 && x <= 0 && y <= 0 &&
            x + width >= innerWidth && y + height >= innerHeight) {
          override(document.body, "background-color", layer.style.backgroundColor);
        } else complexStagePaint = true;
      }
      override(canvas, "visibility", "hidden");
    }
    if (!useAxe) return scanSolidText();
    const { violations, incomplete } = await window.axe.run(root, {
      runOnly: ["color-contrast"], resultTypes: ["violations", "incomplete"], elementRef: true,
    });
    for (const rule of [...violations, ...incomplete]) {
      for (const node of rule.nodes) {
        node.text = (node.element?.innerText ?? node.element?.textContent ?? "").replace(/\s+/g, " ").trim();
        delete node.element;
      }
    }
    return { violations, incomplete };
  } finally {
    for (const undo of restore.reverse()) undo();
  }

  function scanSolidText() {
    const violations = [], incomplete = [];
    const parseRGB = color => {
      const match = color.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/);
      return match && [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4] ?? 1)];
    };
    const luminance = rgb => rgb.slice(0, 3).reduce((sum, byte, i) => {
      const channel = byte / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    }, 0);
    const hex = rgb => "#" + rgb.slice(0, 3).map(byte => byte.toString(16).padStart(2, "0")).join("");
    const selector = el => {
      if (el.id && document.getElementById(el.id) === el) return `#${CSS.escape(el.id)}`;
      if (!el.parentElement) return CSS.escape(el.localName);
      const index = Array.prototype.indexOf.call(el.parentElement.children, el) + 1;
      return `${selector(el.parentElement)} > ${CSS.escape(el.localName)}:nth-child(${index})`;
    };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const seen = new Set();
    const stageCanvases = [...document.querySelectorAll("body > canvas.cracktro-stage-only")];
    const hasStagePaint = complexStagePaint ||
      stageCanvases.some(canvas => canvas.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    for (let text; (text = walker.nextNode());) {
      const el = text.parentElement;
      if (!text.data.trim() || seen.has(el) || el.closest("script, style, svg, canvas") || !el.checkVisibility({
        visibilityProperty: true, opacityProperty: true,
      })) continue;
      range.selectNodeContents(text);
      if (![...range.getClientRects()].some(r =>
        r.width && r.height && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight)) continue;
      seen.add(el);
      const style = getComputedStyle(el);
      const fg = parseRGB(style.webkitTextFillColor || style.color);
      let bg, scale = 1, complex = style.textShadow !== "none" || style.webkitTextStrokeWidth !== "0px";
      for (let ancestor = el; ancestor; ancestor = ancestor.parentElement) {
        const css = getComputedStyle(ancestor);
        if (css.opacity !== "1" || css.filter !== "none" || css.backdropFilter !== "none" ||
            css.mixBlendMode !== "normal" || css.clipPath !== "none" || css.maskImage !== "none") complex = true;
        if (css.transform !== "none") {
          const matrix = new DOMMatrixReadOnly(css.transform);
          if (!matrix.is2D || matrix.b || matrix.c) complex = true;
          else scale *= Math.abs(matrix.d);
        }
        if (ancestor === document.body && hasStagePaint) complex = true;
        if (!bg) {
          const color = parseRGB(css.backgroundColor);
          if (css.backgroundImage !== "none" || !color || (color[3] > 0 && color[3] < 1)) complex = true;
          if (color?.[3] === 1) bg = color;
        }
      }
      const target = [selector(el)];
      if (complex || !fg || fg[3] < 1 || !bg) {
        incomplete.push({ target, any: [], failureSummary: "Built-in checker needs opaque text and a solid, unobstructed background." });
        continue;
      }
      const size = parseFloat(style.fontSize) * scale * (el.currentCSSZoom ?? 1);
      const minimum = size >= 24 || (size >= 56 / 3 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
      const a = luminance(fg), b = luminance(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < minimum) violations.push({ target, text: el.innerText.replace(/\s+/g, " ").trim(), any: [{ data: {
        fgColor: hex(fg), bgColor: hex(bg), contrastRatio: ratio, expectedContrastRatio: minimum,
      } }] });
    }
    return { violations: [{ nodes: violations }], incomplete: [{ nodes: incomplete }] };
  }
}

export async function scanContrast(page, url, axePath, scheme, ids = []) {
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
  if (axePath) await page.addScriptTag({ path: axePath });
  const reports = [];
  for (const { id, index } of selectSlides(slides, ids)) {
    await page.evaluate(index => window.CracktroDeck.deck().go(index, { restart: true }), index);
    const report = { id, frames: 0, violations: [], incomplete: [] };
    const seen = new Set();
    for (let step = 0; ; step++) {
      const result = await page.evaluate(scanFrame, { index, scheme, useAxe: Boolean(axePath) });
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

export function formatReport({ scanner, scans }) {
  const lines = scans.flatMap(({ scheme, slides, skipped }) => skipped ? [`${scheme}: skipped — ${skipped}`] : [
    `${scheme}:`,
    ...slides.flatMap(({ id, frames, violations, incomplete }) => [
      `  ${id}: ${frames} frame(s), ${violations.length} failure(s), ${incomplete.length} to review`,
      ...violations.map(({ step, target, ratio, minimum, text }) =>
        `${id}@${step} ${scheme} ${Number(ratio.toFixed(2))}/${minimum} ${target.join(" >> ")} ${JSON.stringify(text)}`),
    ]),
  ]);
  return (scanner ? [`Contrast checker: ${scanner}`, ...lines] : lines).join("\n");
}

if (isMain(import.meta.url)) {
  try {
    const { help, serve, root, url: rawUrl, ids, schemes, json } = parseCLI(process.argv.slice(2));
    if (help) console.log(HELP);
    else {
      const axePath = resolveAxePath();
      if (!axePath) console.error("cracktro contrast: axe-core unavailable; using the built-in solid-color text checker.");
      let preview = null;
      let browser = null;
      try {
        const url = serve ? new URL((preview = await startLocalPreview(root)).url) : rawUrl;
        browser = await launchBrowser(await loadPlaywright());
        const scans = [];
        for (const scheme of schemes) {
          const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
          const errors = [];
          page.on("pageerror", error => errors.push(error.message));
          page.setDefaultTimeout(10000);
          scans.push(await scanContrast(page, url, axePath, scheme, ids));
          if (errors.length) throw new Error(`${scheme} browser errors:\n${errors.join("\n")}`);
          await page.close();
        }
        const report = { rule: "color-contrast", scanner: axePath ? "axe-core" : "built-in", scans };
        console.log(json ? JSON.stringify(report, null, 2) : formatReport(report));
        if (scans.every(scan => scan.skipped)) process.exitCode = 2;
        else if (scans.some(scan => scan.slides?.some(slide => slide.violations.length))) process.exitCode = 1;
      } finally {
        if (browser) await browser.close();
        if (preview) await new Promise(res => preview.server.close(res));
      }
    }
  } catch (error) {
    console.error(`cracktro contrast: ${error.message}`);
    process.exitCode = 2;
  }
}
