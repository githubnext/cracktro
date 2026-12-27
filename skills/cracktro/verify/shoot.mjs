#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import createDebug from "../debug.mjs";

const dbg = createDebug("cracktro:shoot");
const playwrightEntries = new WeakMap();
const browserSetupGuide = "See `skills/cracktro/setup-verify.md#optional-screenshot-verification` for the approved setup.";
export const PLAYWRIGHT_UNAVAILABLE_MESSAGE = `Playwright is not available. ${browserSetupGuide} The verifier never installs packages.`;

export function resolvedPlaywrightEntry(chromium) {
  return playwrightEntries.get(chromium);
}

export const HELP = `Usage: node <skill-dir>/verify/shoot.mjs <url> [ids] [options]

Capture each slide's initial frame and every step actually consumed by onNext.
ids is an optional comma-separated list of stable slide ids (or more arguments).
Always uses a 1280x720 viewport, reduced motion and the runtime's settled API.
  --theme <light|dark>  Browser color scheme (default: light)

  --out <directory>  PNG output directory (default: screenshots)
  --timeout <ms>     Load/settle timeout (default: 10000)
  --max-steps <n>    Safety limit per slide, not a press count (default: 1000)
  --mosaic <file>    Also write one labeled PNG of all selected slides' final builds
  --image-width <n>  Downsample captured PNGs to at most this width (default: 1280)
  --mosaic-width <n> Limit mosaic width in pixels (requires --mosaic)
  --help            Show help without requiring a browser

Uses an existing optional playwright, @playwright/test or playwright-core install
resolved from this skill, the current project or the global npm root (including
@playwright/cli). No dependency is installed.
If the Playwright browser is missing, tries installed Google Chrome; set
CHROME_PATH to explicitly select an existing Chromium executable.
Each launch uses Playwright's temporary profile, including Chrome/Edge overrides.
Browser launch flags may be supplied in CRACKTRO_SHOOT_CHROME_ARGS.
Do not pass --user-data-dir; Playwright manages profile isolation and cleanup.
`;

export function parseCLI(args, { defaultOut = "screenshots" } = {}) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: "boolean" }, theme: { type: "string", default: "light" }, out: { type: "string", ...(defaultOut && { default: defaultOut }) }, timeout: { type: "string", default: "10000" }, "max-steps": { type: "string", default: "1000" }, mosaic: { type: "string" }, "image-width": { type: "string" }, "mosaic-width": { type: "string" } },
  });
  if (values.help) return { help: true };
  if (!positionals.length) throw new Error("A deck URL is required. Use --help for usage.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw new Error("Deck URL must use http:, https: or file:.");
  if (!["light", "dark"].includes(values.theme)) throw new Error("--theme must be light or dark.");
  const timeout = Number(values.timeout), maxSteps = Number(values["max-steps"]);
  if (!Number.isSafeInteger(timeout) || timeout <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps <= 0) throw new Error("--timeout and --max-steps must be positive integers.");
  if (values.mosaic !== undefined && !/\.png$/i.test(values.mosaic)) throw new Error("--mosaic must name a .png file.");
  const imageWidth = values["image-width"] === undefined ? undefined : Number(values["image-width"]);
  const mosaicWidth = values["mosaic-width"] === undefined ? undefined : Number(values["mosaic-width"]);
  if (imageWidth !== undefined && (!Number.isSafeInteger(imageWidth) || imageWidth <= 0 || imageWidth > 1280)) throw new Error("--image-width must be a positive integer no greater than 1280.");
  if (mosaicWidth !== undefined && (!Number.isSafeInteger(mosaicWidth) || mosaicWidth <= 0 || mosaicWidth > 32000)) throw new Error("--mosaic-width must be a positive integer no greater than 32000.");
  if (mosaicWidth !== undefined && values.mosaic === undefined) throw new Error("--mosaic-width requires --mosaic.");
  return {
    url: url.href, ids: positionals.slice(1).flatMap(s => s.split(",")).filter(Boolean), theme: values.theme,
    outDir: values.out && resolve(values.out), timeout, maxSteps,
    ...(values.mosaic && { mosaic: resolve(values.mosaic) }),
    ...(imageWidth !== undefined && { imageWidth }),
    ...(mosaicWidth !== undefined && { mosaicWidth }),
  };
}

function npmGlobalRoot() {
  try { return execFileSync("npm", ["root", "-g"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; }
}

// Prefer the skill's locked tools unless an explicit modules directory is set.
export async function loadPlaywright(cwd = process.cwd(), globalRoot = npmGlobalRoot()) {
  const bases = [import.meta.url, join(cwd, "package.json")];
  if (process.env.CRACKTRO_NODE_MODULES) {
    const modules = resolve(process.env.CRACKTRO_NODE_MODULES);
    bases.unshift(join(modules, "package.json"));
  }
  if (globalRoot) bases.push(join(globalRoot, "package.json"), join(globalRoot, "@playwright/cli/package.json"));
  const resolvers = bases.map(base => createRequire(base));
  for (const require of resolvers) {
    for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
      let entry;
      try { entry = require.resolve(name); } catch { continue; }
      const mod = await import(pathToFileURL(entry).href);
      const chromium = mod.chromium || mod.default?.chromium;
      if (chromium) {
        dbg("playwright resolved: %s from %s", name, entry);
        playwrightEntries.set(chromium, entry);
        return chromium;
      }
      dbg("%s at %s exports no chromium", name, entry);
    }
  }
  dbg("playwright not found; searched %d resolution bases", bases.length);
  throw new Error(PLAYWRIGHT_UNAVAILABLE_MESSAGE);
}

export function selectSlides(slides, ids = []) {
  if (!ids.length) return slides;
  dbg("selecting %d requested ids from %d slides", ids.length, slides.length);
  return [...new Set(ids)].map(id => {
    const slide = slides.find(s => s.id === id);
    if (!slide) throw new Error(`Unknown slide id "${id}". Known: ${slides.map(s => s.id).join(", ")}`);
    return slide;
  });
}

export function screenshotURL(url) {
  const target = new URL(url);
  const modes = new Set(["kiosk", "sound", "cc", "voice", "embed", "presenter", "motion"]);
  for (const key of modes) target.searchParams.delete(key);
  target.searchParams.set("motion", "0");
  const parts = target.hash.slice(1).split("&");
  target.hash = parts.filter((part, i) => {
    if (i === 0 && !part.includes("=")) return true;
    try { return !modes.has(decodeURIComponent(part.split("=")[0])); } catch { return true; }
  }).join("&");
  return target.href;
}

export async function settleSlide(page, slide, timeout, phase, index) {
  try {
    await page.evaluate(async ({ index, timeout }) => {
      const deck = window.CracktroDeck.deck();
      if (index !== undefined) deck.go(index, { restart: true });
      await deck.whenSettled({ timeout });
    }, { timeout, ...(index === undefined ? {} : { index }) });
  } catch (cause) {
    const detail = cause instanceof Error ? `: ${cause.message}` : "";
    throw new Error(`Slide "${slide.id}" failed to settle ${phase}${detail}`, { cause });
  }
}

export async function declaredSoundtrack(page) {
  const { score, scoreBlockedBySkin, scoreHasBandMusic, scoreMusicFallback } = await page.evaluate(() => window.CracktroDeck.deck().soundState());
  if (scoreBlockedBySkin) {
    console.warn("cracktro: the active skin blocks this score even after opt-in (music: false or volume: 0). Check the intended mix before listening.");
  }
  if (scoreHasBandMusic) {
    console.warn(scoreMusicFallback
      ? "cracktro: the exported score omits fallback band music. Check unscored slides separately."
      : "cracktro: double-score risk: this synth declares both music and soundtrack. Check for overlapping bands; the exported score omits music.");
  }
  return score ?? null;
}

/** Install once on a fresh Playwright page before opt-in. The JSHandle reads
 * level(hz?, channel?) in dB: one bin or the loudest, mono by default. */
export function soundtrackMeter(page) {
  return page.evaluateHandle(() => {
    const connect = AudioNode.prototype.connect;
    const channels = new Map();
    let bins;
    AudioNode.prototype.connect = function (dest, ...args) {
      if (this instanceof DynamicsCompressorNode && dest === this.context.destination) {
        AudioNode.prototype.connect = connect;
        const split = this.context.createChannelSplitter(2);
        connect.call(this, split);
        const tap = (name, node, output) => {
          const analyser = this.context.createAnalyser();
          analyser.fftSize = 8192;
          analyser.smoothingTimeConstant = 0;
          bins ??= new Float32Array(analyser.frequencyBinCount);
          node.connect(analyser, output);
          channels.set(name, analyser);
        };
        tap("mono", this, 0);
        tap("left", split, 0);
        tap("right", split, 1);
      }
      return connect.call(this, dest, ...args);
    };
    return (hz, channel = "mono") => {
      if (!bins) return; // No connection observed is not evidence of silence.
      const analyser = channels.get(channel);
      if (!analyser) throw new RangeError("Expected mono, left or right");
      analyser.getFloatFrequencyData(bins);
      if (hz === undefined) return Math.max(...bins);
      return bins[Math.round(hz * analyser.fftSize / analyser.context.sampleRate)];
    };
  });
}

export function generatedReferenceIds(page) {
  // Authored slides can claim the base IDs, leaving the appendices with suffixed IDs.
  return page.evaluate(() => window.CracktroDeck.deck().slides
    .filter(slide => slide.el.matches(".cr-bib-auto, .cr-ontology"))
    .map(slide => slide.id));
}

export function externalSlideLinks(page) {
  return page.locator(".slide.active a[href^='http']").evaluateAll(links => links.map(link => link.href));
}

export function inspectSlideCredits(page, direct = {}) {
  return page.evaluate(direct => {
    const root = document.querySelector(".slide.active");
    const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const credits = [...root.querySelectorAll(".cr-cite, a[href]")].filter(el =>
      visible(el) && (el.matches(".cr-cite, .cr-bib-credit, a[href^='#'][href*='&ref='], .cr-bib-item a") || direct[el.href]));
    const findings = [];
    const authored = [];
    const seen = new Map();
    const label = el => el.textContent.trim().replace(/\s+/g, " ").slice(0, 70) || el.getAttribute?.("aria-label") || el.localName;
    for (const el of credits) {
      if (!el.matches("a[href]")) continue;
      const item = el.closest(".cr-bib-item");
      const targets = item ? [`${item.dataset.ref}: ${el.href}`] : direct[el.href] ||
        new URLSearchParams(el.hash.slice(1).split("&").slice(1).join("&")).get("ref")?.split(",") || [];
      if (targets.length === 1 && el.matches("a.cr-bib-credit[data-bibliography-refs]") && !el.children.length)
        authored.push({ ref: targets[0], text: el.textContent });
      for (const target of targets) {
        if (seen.has(target)) findings.push(`duplicate ${target}: ${label(seen.get(target))} / ${label(el)}`);
        seen.set(target, el);
      }
    }
    if (!credits.length) return { findings, authored };
    // Inline links can wrap. Compare individual line boxes, not their enclosing rectangle.
    const boxes = credits.map(el => [...el.getClientRects()]);
    function check(node, rects) {
      credits.forEach((el, i) => {
        if (el.contains(node) || node.contains(el)) return;
        if (boxes[i].some(a => rects.some(b =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2)))
          findings.push(`overlap: ${label(el)} / ${label(node)}`);
      });
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || node.parentElement.closest("a[href], button") || !visible(node.parentElement)) continue;
      range.selectNodeContents(node);
      check(node, [...range.getClientRects()]);
    }
    for (const el of root.querySelectorAll("button, input, select, textarea, img, a[href]"))
      if (visible(el)) check(el, [...el.getClientRects()]);
    return { findings: [...new Set(findings)], authored };
  }, direct);
}

export async function walkSlides(page, slides, { timeout = 10000, maxSteps = 1000, entryOnly = false, visit }) {
  let count = 0;
  for (const slide of slides) {
    await settleSlide(page, slide, timeout, "on entry", slide.index);
    let step = 0;
    for (;;) {
      const state = await page.evaluate(() => window.CracktroDeck.deck().state());
      if (state.index !== slide.index || !state.settled) throw new Error(`Slide "${slide.id}" changed before capture.`);
      await visit({ slide, step, state });
      count++;
      if (entryOnly) break;
      const consumed = await page.evaluate(() => window.CracktroDeck.deck().step(1));
      if (!consumed) {
        dbg("slide %s settled after %d steps", slide.id, step);
        await settleSlide(page, slide, timeout, "while finishing");
        break;
      }
      if (++step > maxSteps) {
        dbg("slide %s exceeded max-steps %d", slide.id, maxSteps);
        throw new Error(`Slide "${slide.id}" exceeded --max-steps=${maxSteps}; check onNext()/steps().`);
      }
      await settleSlide(page, slide, timeout, `after step ${step}`);
    }
  }
  return count;
}

const fileId = id => id.replace(/[^a-zA-Z0-9_-]+/g, "-") || "slide";

export async function captureSlides(page, slides, { outDir, timeout = 10000, maxSteps = 1000, log = console.log, onFrame, stageOnly = false }) {
  return walkSlides(page, slides, { timeout, maxSteps, async visit({ slide, step, state }) {
    const name = `${String(slide.index + 1).padStart(3, "0")}-${fileId(slide.id)}-step-${String(step).padStart(2, "0")}.png`;
    const path = join(outDir, name);
    const target = stageOnly ? page.locator(".stage").first() : page;
    await target.screenshot({ path, animations: "disabled" });
    onFrame?.({ id: slide.id, step, path });
    log(`${slide.id} step ${step}${state.steps ? ` [${state.steps.join("/")}]` : ""}: ${name}`);
  } });
}

export async function capturePreview(page, id) {
  const search = await page.evaluate(id => window.CracktroDeck.deck().searchEntry?.(id), id);
  const png = await page.locator(".stage").first().screenshot({ animations: "disabled" });
  return { search, png };
}

export async function resizePng(page, png, width) {
  const dataUrl = await page.evaluate(async ({ png, width }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const scale = Math.min(1, width / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not create screenshot resize canvas.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  }, { png: png.toString("base64"), width });
  const prefix = "data:image/png;base64,";
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(prefix)) throw new Error("Could not resize screenshot.");
  return Buffer.from(dataUrl.slice(prefix.length), "base64");
}

export async function resizeFrames(browser, frames, width) {
  if (!Number.isSafeInteger(width) || width <= 0 || width > 1280) throw new Error("Frame width must be a positive integer no greater than 1280.");
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  try {
    for (const { path } of frames) {
      await writeFile(path, await resizePng(page, await readFile(path), width));
    }
  } finally {
    await page.close();
  }
}

/** One tile per slide, in selection order, using only the final frame from this run. */
export async function writeMosaic(browser, frames, path, { maxWidth } = {}) {
  if (!frames.length) throw new Error("Cannot render a mosaic of an empty deck.");
  if (maxWidth !== undefined && (!Number.isSafeInteger(maxWidth) || maxWidth <= 0 || maxWidth > 32000)) throw new Error("Mosaic width must be a positive integer no greater than 32000.");
  const columns = Math.min(4, Math.ceil(Math.sqrt(frames.length)));
  const baseCellWidth = 492, baseCellHeight = 310;
  const baseWidth = columns * baseCellWidth, baseHeight = Math.ceil(frames.length / columns) * baseCellHeight;
  const scale = maxWidth ? Math.min(1, maxWidth / baseWidth) : 1;
  const width = Math.round(baseWidth * scale), height = Math.round(baseHeight * scale);
  const cellWidth = baseCellWidth * scale, cellHeight = baseCellHeight * scale;
  if (height > 32000) throw new Error("Deck mosaic exceeds the 32000px image height limit.");
  await mkdir(dirname(path), { recursive: true });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  try {
    await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      canvas.style.display = "block";
      document.body.style.margin = "0";
      document.body.replaceChildren(canvas);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#24292f";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    });
    for (const [i, frame] of frames.entries()) {
      const png = await readFile(frame.path, "base64");
      await page.evaluate(async ({ png, label, i, columns, cellWidth, cellHeight }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const ctx = document.querySelector("canvas").getContext("2d");
        const scale = cellWidth / 492;
        const x = (i % columns) * cellWidth + 6 * scale, y = Math.floor(i / columns) * cellHeight + 6 * scale;
        ctx.fillStyle = "#ffffff";
        ctx.font = `${16 * scale}px sans-serif`;
        ctx.fillText(label, x, y + 20 * scale, cellWidth - 12 * scale);
        ctx.drawImage(image, x, y + 28 * scale, 480 * scale, 270 * scale);
      }, { png, label: `${frame.index + 1}. ${frame.id} (step ${frame.step})`, i, columns, cellWidth, cellHeight });
    }
    await page.screenshot({ path, type: "png" });
    return { path, slides: frames.length, width, height };
  } finally {
    await page.close();
  }
}

// Compose only this run's frames, in a blank page isolated from the deck's styles and scripts.
export async function writeSheets(browser, outDir, slides, themes) {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const paths = [];
  try {
    for (const [id, frames] of slides) {
      const path = join(outDir, `${fileId(id)}.sheet.png`);
      if (paths.includes(path)) throw new Error(`Duplicate sheet filename for slide "${id}": ${path}`);
      const columns = Math.max(...frames.map(f => f.step)) + 1;
      const width = Math.min(32000, Math.max(1600, columns * 100));
      const height = (Math.ceil((width / columns - 8) * 9 / 16) + 32) * themes.length;
      await page.setViewportSize({ width, height });
      await page.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        canvas.style.display = "block";
        document.body.style.margin = "0";
        document.body.replaceChildren(canvas);
      });
      for (const { theme, step, path, marked } of frames) {
        const png = await readFile(path, "base64");
        await page.evaluate(async ({ png, columns, row, rows, step, theme, marked }) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const ctx = document.querySelector("canvas").getContext("2d");
          const w = innerWidth / columns, h = innerHeight / rows;
          const x = Math.round(step * w), y = row * h;
          const width = Math.round((step + 1) * w) - x;
          ctx.fillStyle = marked ? "#b62324" : "#24292f";
          ctx.fillRect(x, y, width, h);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText(`${marked ? "! " : ""}${step}/pref=${theme}`, x + 8, y + 20, width - 16);
          ctx.drawImage(image, x + 4, y + 28, width - 8, h - 32);
        }, { png, columns, row: themes.indexOf(theme), rows: themes.length, step, theme, marked });
      }
      await page.screenshot({ path });
      paths.push(path);
    }
    return paths;
  } finally {
    await page.close();
  }
}

export async function launchBrowser(chromium, env = process.env) {
  const args = (env.CRACKTRO_SHOOT_CHROME_ARGS || "").split(/\s+/).filter(Boolean);
  dbg("launching chromium: %d extra args, CHROME_PATH %s", args.length, env.CHROME_PATH ? "set" : "unset");
  if (args.some(arg => arg.startsWith("--user-data-dir"))) {
    throw new Error("Do not set --user-data-dir in CRACKTRO_SHOOT_CHROME_ARGS. Playwright creates and cleans up a separate temporary profile for each launch, including CHROME_PATH Chrome/Edge overrides.");
  }
  try {
    // launch() owns the temporary profile even with an executablePath override.
    return await chromium.launch({
      headless: true,
      ...(env.CHROME_PATH ? { executablePath: env.CHROME_PATH } : {}),
      args,
    });
  } catch (error) {
    if (!env.CHROME_PATH && /Executable doesn't exist|`?executablePath`? or `?channel`? must be specified/i.test(error.message)) {
      dbg("bundled chromium missing; falling back to installed Chrome channel");
      try {
        const browser = await chromium.launch({ headless: true, channel: "chrome", args });
        console.error("Playwright Chromium is missing; using installed Google Chrome (channel: chrome).");
        return browser;
      } catch (fallbackError) {
        dbg("Chrome channel fallback failed: %s", fallbackError.message);
        throw new Error(`Cannot launch Chromium: ${error.message}\nGoogle Chrome fallback failed: ${fallbackError.message}\nUse CHROME_PATH for an existing browser or follow the approved setup. ${browserSetupGuide}`);
      }
    }
    dbg("chromium launch failed: %s", error.message);
    throw new Error(`Cannot launch Chromium: ${error.message}\nUse CHROME_PATH for an existing browser or follow the approved setup. ${browserSetupGuide}`);
  }
}

export async function withBrowserPage({ url, timeout = 10000, chromium, browser, viewport = { width: 1280, height: 720 }, theme = "light" }, visit) {
  const ownBrowser = !browser;
  if (ownBrowser) {
    chromium ||= await loadPlaywright();
    browser = await launchBrowser(chromium);
  }
  let page;
  try {
    page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce", colorScheme: theme });
    const errors = [];
    page.on("pageerror", error => {
      // Surface the author's call site even when a runtime helper threw first.
      const frame = error.stack?.match(/\/(deck(?:\/[^/?#\s]+)?\.js)(?:[?#][^\s)]*?)?(:\d+:\d+)\)?$/m);
      errors.push(frame ? `${error.message} (${frame[1]}${frame[2]})` : error.message);
    });
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.setDefaultTimeout(timeout);
    const started = Date.now();
    dbg(() => ["navigating to %s%s (timeout %dms, theme %s)", new URL(url).host + new URL(url).pathname, timeout, theme]);
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout });
    dbg("loaded in %dms: response ok %s", Date.now() - started, response ? response.ok() : "n/a");
    if (response && !response.ok()) throw new Error(`Page returned HTTP ${response.status()}.`);
    let result;
    try {
      result = await visit(page);
    } catch (error) {
      dbg("visit failed with %d browser errors: %s", errors.length, error.message);
      if (errors.length) error.message = `Browser errors:\n${errors.join("\n")}\n${error.message}`;
      throw error;
    }
    if (errors.length) {
      dbg("visit succeeded but page reported %d browser errors", errors.length);
      throw new Error(`Browser errors:\n${errors.join("\n")}`);
    }
    return result;
  } finally {
    if (ownBrowser) await browser.close();
    else await page?.close?.();
  }
}

export async function withDeckPage({ url, ids = [], timeout = 10000, chromium, browser, theme = "light" }, visit) {
  return withBrowserPage({ url: screenshotURL(url), timeout, chromium, browser, theme }, async page => {
    await page.waitForFunction(() => window.CracktroDeck?.deck?.());
    const slides = await page.evaluate(() => {
      const deck = window.CracktroDeck.deck();
      if (!deck.whenSettled || !deck.step || !deck.state) throw new Error("Update the deck's Cracktro runtime: state(), whenSettled() and step() are required.");
      deck.kiosk(false);
      deck.tour(null);
      deck.motion(false);
      deck.setView?.("stage");
      return deck.list();
    });
    dbg("deck exposes %d slides", slides.length);
    const selected = selectSlides(slides, ids);
    const result = await visit(page, selected, slides);
    return result;
  });
}

export async function shoot({ outDir = resolve("screenshots"), timeout = 10000, maxSteps = 1000, theme = "light", log = console.log, onFrame, mosaic, imageWidth, mosaicWidth, ...options }) {
  if (imageWidth !== undefined && (!Number.isSafeInteger(imageWidth) || imageWidth <= 0 || imageWidth > 1280)) throw new Error("--image-width must be a positive integer no greater than 1280.");
  if (mosaicWidth !== undefined && (!Number.isSafeInteger(mosaicWidth) || mosaicWidth <= 0 || mosaicWidth > 32000)) throw new Error("--mosaic-width must be a positive integer no greater than 32000.");
  if (mosaicWidth !== undefined && !mosaic) throw new Error("--mosaic-width requires --mosaic.");
  return withDeckPage({ ...options, timeout, theme }, async (page, selected) => {
    await mkdir(outDir, { recursive: true });
    const finalFrames = new Map(), allFrames = [];
    const count = await captureSlides(page, selected, { outDir, timeout, maxSteps, log, stageOnly: !!mosaic, onFrame(frame) {
      allFrames.push(frame);
      finalFrames.set(frame.id, frame);
      onFrame?.(frame);
    } });
    const browser = page.context().browser();
    if (imageWidth && imageWidth < 1280) await resizeFrames(browser, allFrames, imageWidth);
    if (mosaic) {
      const frames = selected.map(slide => ({ ...finalFrames.get(slide.id), index: slide.index }));
      await writeMosaic(browser, frames, mosaic, { maxWidth: mosaicWidth });
      log(`Deck mosaic: ${mosaic} (${frames.length} slides, final builds, ${theme}${mosaicWidth ? `, max width ${mosaicWidth}px` : ""})`);
    }
    log(`Captured ${count} frames from ${selected.length} slides at 1280x720${imageWidth && imageWidth < 1280 ? `, downsampled to at most ${imageWidth}px wide` : ""} in ${outDir}`);
    return { slides: selected.length, frames: count };
  });
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else await shoot(options);
  } catch (error) {
    console.error(`cracktro shoot: ${error.message}`);
    process.exitCode = 1;
  }
}

// Rejects stepped slides whose spec lacks any of the four step hooks.
export async function checkStepHooks(page, ids) {
  const issue = await page.evaluate(ids => {
    const deck = window.CracktroDeck.deck();
    for (const { id, index } of deck.list()) {
      if (ids.length && !ids.includes(id)) continue;
      const spec = deck.slides[index];
      if (typeof spec.onNext !== "function" && typeof spec.onPrev !== "function") continue;
      const missing = ["enter", "steps", "onNext", "onPrev"].filter(hook => typeof spec[hook] !== "function");
      if (missing.length) return { id, missing };
    }
    return null;
  }, ids);
  if (issue) throw new Error(`Slide id "${issue.id}" has an invalid stepped-slide contract: missing ${issue.missing.join(", ")}().`);
}
