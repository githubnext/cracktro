#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { withDeckPage, walkSlides } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/overflow.mjs <url> [ids] [options]

Check the initial frame and every consumed step for content outside the scaled
slide stage (normally 1920x1080), using shoot.mjs's browser and settled traversal.
ids is an optional comma-separated list of stable slide ids (or more arguments).

  --json <file>     Save the complete report as JSON
  --tolerance <px>  Allowed overflow in unscaled stage pixels (default: 1)
  --timeout <ms>    Load/settle/assets timeout (default: 10000)
  --max-steps <n>   Safety limit per slide (default: 1000)
  --help            Show help without requiring a browser

Exit 0: fits; 1: overflow; 2: browser, URL, runtime or other tool error.
Mark intentional decoration with data-cracktro-overflow="ignore" on the element
or a containing group. Hidden content and content clipped by inner containers
are ignored; the slide/stage/viewport edge itself does not excuse lost content.
Checks DOM text ranges (including SVG text), painted boxes and SVG geometry, not
canvas pixels, filter/shadow effects, pseudo-elements or arbitrary clip shapes.

Uses an existing optional playwright, @playwright/test or playwright-core install
like verify/shoot.mjs; no dependency is installed. Install its Chromium separately
or set CHROME_PATH. Browser flags: CRACKTRO_SHOOT_CHROME_ARGS.
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: {
      help: { type: "boolean" }, json: { type: "string" },
      tolerance: { type: "string", default: "1" },
      timeout: { type: "string", default: "10000" },
      "max-steps": { type: "string", default: "1000" },
    },
  });
  if (values.help) return { help: true };
  if (!positionals.length) throw new Error("A deck URL is required. Use --help for usage.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw new Error("Deck URL must use http:, https: or file:.");
  const timeout = Number(values.timeout), maxSteps = Number(values["max-steps"]), tolerance = Number(values.tolerance);
  if (!Number.isSafeInteger(timeout) || timeout <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps <= 0) throw new Error("--timeout and --max-steps must be positive integers.");
  if (!values.tolerance.trim() || !Number.isFinite(tolerance) || tolerance < 0) throw new Error("--tolerance must be a finite nonnegative number.");
  return { url: url.href, ids: positionals.slice(1).flatMap(s => s.split(",")).filter(Boolean), timeout, maxSteps, tolerance, json: values.json && resolve(values.json) };
}

// Self-contained so Playwright (or another browser driver) can evaluate it in the page.
export function inspectOverflow({ tolerance = 1 } = {}) {
  const deck = window.CracktroDeck.deck(), state = deck.state();
  const stage = document.querySelector(".stage"), slide = deck.slides?.[state.index]?.el || stage?.querySelector(".slide.active");
  if (!stage || !slide || !stage.contains(slide)) throw new Error("No active slide inside .stage.");
  const stageRect = stage.getBoundingClientRect(), width = stage.offsetWidth, height = stage.offsetHeight;
  const scaleX = stageRect.width / width, scaleY = stageRect.height / height;
  if (!(scaleX > 0 && scaleY > 0)) throw new Error("The slide stage has no rendered size.");
  const styles = new Map(), hidden = new Map(), findings = new Map();
  const style = el => {
    if (!styles.has(el)) styles.set(el, getComputedStyle(el));
    return styles.get(el);
  };
  const fullyClipped = s => /^inset\(50%(?:\s+50%){0,3}\)$/.test(s.clipPath) || /^rect\(0px[, ]+0px[, ]+0px[, ]+0px\)$/.test(s.clip);
  const skip = el => {
    if (!el || el === stage) return false;
    if (hidden.has(el)) return hidden.get(el);
    const s = style(el);
    // visibility may be explicitly restored on descendants, unlike display/opacity.
    const result = el.getAttribute("data-cracktro-overflow") === "ignore" || s.display === "none" ||
      Number(s.opacity) === 0 || s.contentVisibility === "hidden" ||
      fullyClipped(s) ||
      /^(defs|clipPath|mask|marker|pattern|symbol|title|desc)$/i.test(el.localName) || skip(el.parentElement);
    hidden.set(el, result);
    return result;
  };
  const selector = el => {
    const parts = [];
    for (let node = el; node && node !== stage && parts.length < 5; node = node.parentElement) {
      if (node.id) { parts.unshift(`#${CSS.escape(node.id)}`); break; }
      let part = node.localName + [...node.classList].slice(0, 2).map(c => `.${CSS.escape(c)}`).join("");
      const peers = node.parentElement && [...node.parentElement.children].filter(n => n.localName === node.localName);
      if (peers?.length > 1) part += `:nth-of-type(${peers.indexOf(node) + 1})`;
      parts.unshift(part);
    }
    return parts.join(" > ");
  };
  const round = n => Math.round(n * 100) / 100;
  const containingBlocks = new Map();
  const containingBlock = el => {
    if (containingBlocks.has(el)) return containingBlocks.get(el);
    const position = style(el).position;
    let block = null;
    if (position === "absolute" || position === "fixed") {
      for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
        const s = style(ancestor);
        const transformed = [s.transform, s.perspective, s.filter, s.backdropFilter, s.translate, s.rotate, s.scale].some(value => value && value !== "none");
        const contained = /\b(layout|paint|strict|content)\b/.test(s.contain) ||
          /\b(transform|perspective|filter|backdrop-filter|translate|rotate|scale|contain)\b/.test(s.willChange) || s.contentVisibility === "auto";
        if (transformed || contained || (position === "absolute" && s.position !== "static")) { block = ancestor; break; }
      }
    }
    containingBlocks.set(el, block);
    return block;
  };
  const escapesOverflow = (el, ancestor) => {
    for (let node = el; node && node !== ancestor; node = node.parentElement) {
      if (!/^(absolute|fixed)$/.test(style(node).position)) continue;
      const block = containingBlock(node);
      if (!block || !ancestor.contains(block)) return true;
    }
    return false;
  };
  const check = (el, raw, kind, ownClip = false) => {
    if (!(raw.width > 0 && raw.height > 0)) return;
    const rect = { left: raw.left, top: raw.top, right: raw.right, bottom: raw.bottom };
    // Ignore clipping at the slide or viewport boundary: that is the fit failure.
    for (let ancestor = ownClip ? el : el.parentElement; ancestor && ancestor !== stage && ancestor !== slide; ancestor = ancestor.parentElement) {
      const s = style(ancestor), box = ancestor.getBoundingClientRect();
      // Out-of-flow descendants escape overflow clips between them and their containing block.
      if (!escapesOverflow(el, ancestor)) {
        if (/^(hidden|clip|auto|scroll)$/.test(s.overflowX)) { rect.left = Math.max(rect.left, box.left); rect.right = Math.min(rect.right, box.right); }
        if (/^(hidden|clip|auto|scroll)$/.test(s.overflowY)) { rect.top = Math.max(rect.top, box.top); rect.bottom = Math.min(rect.bottom, box.bottom); }
      }
      if (s.clip !== "auto" || s.clipPath !== "none") {
        rect.left = Math.max(rect.left, box.left); rect.right = Math.min(rect.right, box.right);
        rect.top = Math.max(rect.top, box.top); rect.bottom = Math.min(rect.bottom, box.bottom);
        if (fullyClipped(s)) return;
      }
    }
    if (rect.left >= rect.right || rect.top >= rect.bottom) return;
    const bounds = {
      left: (rect.left - stageRect.left) / scaleX, top: (rect.top - stageRect.top) / scaleY,
      right: (rect.right - stageRect.left) / scaleX, bottom: (rect.bottom - stageRect.top) / scaleY,
    };
    const overflow = { left: Math.max(0, -bounds.left), top: Math.max(0, -bounds.top), right: Math.max(0, bounds.right - width), bottom: Math.max(0, bounds.bottom - height) };
    if (!Object.values(overflow).some(n => n > tolerance)) return;
    let finding = findings.get(el);
    if (!finding) {
      finding = { selector: selector(el), kinds: [], text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120), bounds: {}, overflow: {} };
      findings.set(el, finding);
    }
    if (!finding.kinds.includes(kind)) finding.kinds.push(kind);
    for (const [edge, n] of Object.entries(bounds)) finding.bounds[edge] = round(finding.bounds[edge] == null ? n : (edge === "left" || edge === "top" ? Math.min : Math.max)(finding.bounds[edge], n));
    for (const [edge, n] of Object.entries(overflow)) finding.overflow[edge] = round(Math.max(finding.overflow[edge] || 0, n));
  };
  const transparent = color => color === "transparent" || /^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(color) || /\/\s*0(?:\.0+)?\s*\)$/.test(color);
  const svgRect = (el, rect) => {
    const s = style(el), matrix = el.getScreenCTM?.();
    if (!matrix || s.stroke === "none" || transparent(s.stroke) || Number(s.strokeOpacity) === 0) return rect;
    const half = parseFloat(s.strokeWidth) / 2;
    const x = half * Math.hypot(matrix.a, matrix.c), y = half * Math.hypot(matrix.b, matrix.d);
    return { left: rect.left - x, top: rect.top - y, right: rect.right + x, bottom: rect.bottom + y, width: rect.width + x * 2, height: rect.height + y * 2 };
  };
  for (const el of [slide, ...slide.querySelectorAll("*")]) {
    if (skip(el)) continue;
    const s = style(el);
    if (s.visibility === "hidden" || s.visibility === "collapse") continue;
    const svg = el.namespaceURI === "http://www.w3.org/2000/svg";
    const svgPainted = (s.fill !== "none" && !transparent(s.fill) && Number(s.fillOpacity) !== 0) ||
      (s.stroke !== "none" && !transparent(s.stroke) && Number(s.strokeOpacity) !== 0);
    if (svg) {
      if (!/^(svg|g|a|switch|text|tspan|textPath|foreignObject)$/i.test(el.localName) &&
          svgPainted) check(el, svgRect(el, el.getBoundingClientRect()), "svg");
    } else {
      const painted = !transparent(s.backgroundColor) || s.backgroundImage !== "none" ||
        ["Top", "Right", "Bottom", "Left"].some(edge => parseFloat(s[`border${edge}Width`]) > 0 && s[`border${edge}Style`] !== "none" && !transparent(s[`border${edge}Color`])) ||
        /^(IMG|VIDEO|CANVAS|IFRAME|INPUT|SELECT|TEXTAREA|BUTTON|OBJECT|EMBED)$/.test(el.tagName);
      if (painted) for (const rect of el.getClientRects()) check(el, rect, "box");
    }
    if (svg ? !svgPainted : transparent(s.color)) continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) check(el, svg ? svgRect(el, rect) : rect, "text", true);
    }
  }
  return { stage: { width, height }, findings: [...findings.values()] };
}

export async function checkOverflow(page, slides, { timeout = 10000, maxSteps = 1000, tolerance = 1, log = console.log } = {}) {
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new Error("tolerance must be a finite nonnegative number.");
  const report = { slides: slides.length, frames: 0, tolerance, findings: [] };
  report.frames = await walkSlides(page, slides, { timeout, maxSteps, async visit({ slide, step }) {
    await page.evaluate(async timeout => {
      let timer;
      try {
        const images = [...document.querySelectorAll(".stage .slide.active img")].filter(img =>
          !img.closest('[data-cracktro-overflow="ignore"]') &&
          (!img.checkVisibility || img.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true })));
        await Promise.race([
          Promise.all([document.fonts.ready, ...images.map(img => img.decode())]),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Timed out waiting for slide fonts/images.")), timeout); }),
        ]);
      } finally { clearTimeout(timer); }
    }, timeout);
    const result = await page.evaluate(inspectOverflow, { tolerance });
    for (const finding of result.findings) {
      report.findings.push({ slide: slide.id, index: slide.index, step, stage: result.stage, ...finding });
      const edges = Object.entries(finding.overflow).filter(([, n]) => n > 0 && n >= tolerance).map(([edge, n]) => `${edge} ${n}px`).join(", ");
      log(`OVERFLOW ${slide.id} step ${step}: ${finding.selector} (${edges})${finding.text ? ` — ${JSON.stringify(finding.text)}` : ""}`);
    }
    if (!result.findings.length) log(`OK ${slide.id} step ${step}`);
  } });
  log(`${report.findings.length ? "FAIL" : "PASS"}: ${report.findings.length} overflow finding(s), ${report.frames} frame(s), ${report.slides} slide(s); tolerance ${tolerance} stage px`);
  return report;
}

export async function verifyOverflow({ timeout = 10000, maxSteps = 1000, tolerance = 1, json, log = console.log, ...options }) {
  const report = await withDeckPage({ ...options, timeout }, (page, slides) => checkOverflow(page, slides, { timeout, maxSteps, tolerance, log }));
  if (json) {
    await mkdir(dirname(resolve(json)), { recursive: true });
    await writeFile(json, JSON.stringify(report, null, 2) + "\n");
  }
  return report;
}

export async function run(args = process.argv.slice(2), log = console.log, { chromium } = {}) {
  const options = parseCLI(args);
  if (options.help) { log(HELP); return 0; }
  const report = await verifyOverflow({ ...options, chromium, log });
  return report.findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { process.exitCode = await run(); }
  catch (error) { console.error(`cracktro overflow: ${error.message}`); process.exitCode = 2; }
}
