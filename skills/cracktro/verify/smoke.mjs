#!/usr/bin/env node
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { withDeckPage } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/smoke.mjs <url> [--timeout <ms>]

Load a static deck and resolve every runtime slide id through its hash link.
Fail on empty/duplicate ids, unresolved slides, malformed SVG namespaces,
console errors or page errors.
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
  if (positionals.length !== 1) throw new Error("Exactly one deck URL is required. Use --help for usage.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Deck URL must use http: or https:; serve the static deck first.");
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  return { url: url.href, timeout };
}

export async function checkSlides(page, slides, { timeout = 10000 } = {}) {
  if (!slides.length) throw new Error("The deck has no slides.");
  const ids = new Set();
  for (const { id } of slides) {
    if (typeof id !== "string" || !id.trim()) throw new Error("Every slide needs a nonempty stable id.");
    if (ids.has(id)) throw new Error(`Duplicate slide id "${id}".`);
    ids.add(id);
  }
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
    const badTag = await page.evaluate(index => {
      const svgNS = "http://www.w3.org/2000/svg";
      const slide = window.CracktroDeck.deck().slides[index].el;
      if (slide.localName === "svg" && slide.namespaceURI !== svgNS) return slide.localName;
      for (const el of slide.querySelectorAll("svg, svg *")) {
        if (el.localName === "svg" && el.namespaceURI !== svgNS) return el.localName;
        if (!(el instanceof HTMLUnknownElement)) continue;
        let parent = el.parentElement;
        while (parent && parent !== slide && parent.namespaceURI !== svgNS) parent = parent.parentElement;
        // These SVG elements are HTML integration points.
        if (!["foreignObject", "desc", "title"].includes(parent?.localName)) return el.localName;
      }
      return null;
    }, index);
    if (badTag) throw new Error(`Slide id "${id}" contains <${badTag}> in the wrong SVG namespace.`);
  }
  return { slides: slides.length };
}

export async function smoke({ log = console.log, timeout = 10000, ...options }) {
  const result = await withDeckPage({ ...options, timeout }, (page, slides) => checkSlides(page, slides, { timeout }));
  log(`Smoke passed: ${result.slides} slide ids resolve; no malformed SVG, console errors or page errors.`);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else await smoke(options);
  } catch (error) {
    console.error(`cracktro smoke: ${error.message}`);
    process.exitCode = 1;
  }
}
