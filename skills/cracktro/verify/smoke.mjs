#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { withDeckPage } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/smoke.mjs <url> [ids...] [--timeout <ms>]

Load a static deck and resolve runtime slide ids through their hash links.
ids is an optional comma-separated list of stable slide ids (or more arguments);
when omitted, every slide in the deck is checked. Deck-wide empty/duplicate id
checks always run.
Fail on empty/duplicate ids, unresolved slides, malformed SVG namespaces,
stringified DOM nodes, broken stepped-slide contracts, console errors or page errors.
No layout file, docs build, screenshot output or recorded voice is required.

  --timeout <ms>  Load/navigation/settle timeout (default: 10000)
  --help          Show help without requiring a browser

Uses verify/shoot.mjs's existing Playwright/Chromium installation and 1280x720
reduced-motion page. No packages are installed and no voice is generated.
Set CHROME_PATH for an existing browser if needed.
This is not a recorded-voice sync check: run tts/voice.mjs check separately
whenever the host has a recorded track.
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: "boolean" }, timeout: { type: "string", default: "10000" } },
  });
  if (values.help) return { help: true };
  if (!positionals.length) throw new Error("A deck URL is required. Use --help for usage.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Deck URL must use http: or https:; serve the static deck first.");
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  const ids = positionals.slice(1).flatMap(s => s.split(",")).filter(Boolean);
  return { url: url.href, ...(ids.length ? { ids } : {}), timeout };
}

export function validateSlideIds(slides) {
  if (!slides.length) throw new Error("The deck has no slides.");
  const ids = new Set();
  for (const { id } of slides) {
    if (typeof id !== "string" || !id.trim()) throw new Error("Every slide needs a nonempty stable id.");
    if (ids.has(id)) throw new Error(`Duplicate slide id "${id}".`);
    ids.add(id);
  }
}

export async function checkSlides(page, slides, { timeout = 10000, allSlides = slides, viewport } = {}) {
  validateSlideIds(allSlides);
  validateSlideIds(slides);
  for (const { id, index } of slides) {
    try {
      await page.evaluate(id => { location.hash = encodeURIComponent(id); }, id);
      await page.waitForFunction(({ id, index }) => {
        const state = window.CracktroDeck.deck().state();
        return state.id === id && state.index === index &&
          decodeURIComponent(location.hash.slice(1).split("&")[0]) === id;
      }, { id, index }, { timeout });
      await page.evaluate(timeout => window.CracktroDeck.deck().whenSettled({ timeout }), timeout);
    } catch (error) {
      throw new Error(`Slide id "${id}" did not resolve and settle: ${error.message}`);
    }
    if (viewport) {
      const box = await page.locator(".stage").first().boundingBox();
      const scale = await page.evaluate(() => window.visualViewport?.scale ?? 1);
      if (!box || box.width <= 0 || box.height <= 0 || box.x < -1 || box.y < -1 ||
          (box.x + box.width) * scale > viewport.width + 1 || (box.y + box.height) * scale > viewport.height + 1) {
        throw new Error(`#${id}: stage ${JSON.stringify(box)} does not fit ${viewport.width}x${viewport.height}`);
      }
    }
    const slideIssue = await page.evaluate(index => {
      const svgNS = "http://www.w3.org/2000/svg";
      const spec = window.CracktroDeck.deck().slides[index];
      const slide = spec.el;
      if (slide.localName === "svg" && slide.namespaceURI !== svgNS) return { kind: "svg", detail: slide.localName };
      for (const el of slide.querySelectorAll("svg, svg *")) {
        if (el.localName === "svg" && el.namespaceURI !== svgNS) return { kind: "svg", detail: el.localName };
        if (!(el instanceof HTMLUnknownElement)) continue;
        let parent = el.parentElement;
        while (parent && parent !== slide && parent.namespaceURI !== svgNS) parent = parent.parentElement;
        // These SVG elements are HTML integration points.
        if (!["foreignObject", "desc", "title"].includes(parent?.localName)) return { kind: "svg", detail: el.localName };
      }
      const leakedDom = /\[object (?:HTML|SVG|DocumentFragment|Text|Comment|Node|Element)\w*\]/.exec(slide.textContent ?? "");
      if (leakedDom) return { kind: "dom-string", detail: leakedDom[0] };
      if (typeof spec.onNext === "function" || typeof spec.onPrev === "function") {
        const missing = ["enter", "steps", "onNext", "onPrev"].filter(k => typeof spec[k] !== "function");
        if (missing.length) return { kind: "steps", detail: `missing ${missing.join(", ")}()` };
        const pair = spec.steps();
        if (!Array.isArray(pair) || pair.length !== 2 || !Number.isInteger(pair[0]) || !Number.isInteger(pair[1]) || pair[0] < 0 || pair[1] < pair[0]) {
          return { kind: "steps", detail: `steps() returned invalid tuple ${JSON.stringify(pair)}` };
        }
      }
      return null;
    }, index);
    if (slideIssue?.kind === "svg") throw new Error(`Slide id "${id}" contains <${slideIssue.detail}> in the wrong SVG namespace.`);
    if (slideIssue?.kind === "dom-string") throw new Error(`Slide id "${id}" rendered stringified DOM node "${slideIssue.detail}".`);
    if (slideIssue?.kind === "steps") throw new Error(`Slide id "${id}" has an invalid stepped-slide contract: ${slideIssue.detail}.`);
  }
  return { slides: slides.length };
}

export async function smoke({ log = console.log, timeout = 10000, ...options }) {
  const result = await withDeckPage({ ...options, timeout }, (page, selected, allSlides) =>
    checkSlides(page, selected, { timeout, allSlides, viewport: options.mobile ? options.viewport : undefined }));
  log(`Smoke passed: ${result.slides} slide ids resolve; no malformed SVG, console errors or page errors.`);
  return result;
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else await smoke(options);
  } catch (error) {
    console.error(`cracktro smoke: ${error.message}`);
    process.exitCode = 1;
  }
}
