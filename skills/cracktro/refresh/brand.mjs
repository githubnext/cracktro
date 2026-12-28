#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import createDebug from "../debug.mjs";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { findChrome, TEST_STORAGE_ARGS } from "../perf/perf.mjs";
// Sniff a product landing page for its brand: colour tokens, dominant hues and font families, plus a
// suggested dark skin. Read-only; fetches the page and up to 4 same-origin stylesheets, sends no secrets.
//   node .github/skills/cracktro/refresh/brand.mjs <landing-url> > brand.json
//   node .github/skills/cracktro/refresh/brand.mjs --image logo.png [avatar.svg] > brand.json
// The result informs, never overrides, brand.md: neutral canvas, one accent hue per slide, no logos.

const log = createDebug("cracktro:brand");
// Log only origin and path: query strings can carry tokens. Call only when log.enabled.
const where = u => {
  try {
    const x = new URL(u);
    return x.origin + x.pathname;
  } catch {
    return "(invalid url)";
  }
};

const HEX = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi;
const PAGE_MAX_BYTES = 2 * 1024 * 1024;
const STYLESHEET_MAX_BYTES = 1024 * 1024;
const FETCH_TIMEOUT_MS = 10_000;

export function normHex(h) {
  h = h.toLowerCase().replace("#", "");
  if (h.length === 3) h = [...h].map(c => c + c).join("");
  return `#${h}`;
}

export function hsl(hex) {
  const [r, g, b] = normHex(hex)
    .match(/\w\w/g)
    .map(x => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    l = (max + min) / 2,
    d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round((h * 60 + 360) % 360), s, l };
}

export function luminance(hex) {
  return normHex(hex)
    .match(/\w\w/g)
    .map(x => parseInt(x, 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const chromatic = hex => {
  const c = hsl(hex);
  return c.s >= 0.35 && c.l > 0.08 && c.l < 0.92;
};

// Group `--<family>-primary|shade-N|tint-N` custom properties into ramps.
export function ramps(css) {
  const out = {};
  for (const m of css.matchAll(/--([a-z][\w-]*?)-(primary|shade-\d+|tint-\d+)\s*:\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)) {
    const r = (out[m[1].toLowerCase()] ??= { shades: {}, tints: {} });
    const hex = normHex(m[3]);
    if (m[2] === "primary") r.primary = hex;
    else r[m[2].startsWith("shade") ? "shades" : "tints"][m[2].split("-")[1]] = hex;
  }
  return Object.fromEntries(Object.entries(out).filter(([, r]) => r.primary && chromatic(r.primary)));
}

export function extractBrand({ url = "", html = "", css = [], pixels }) {
  const all = [html, ...css].join("\n");
  const meta = name => html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']+)`, "i"))?.[1] || "";
  const counts = new Map();
  for (const m of all.matchAll(HEX)) {
    const h = normHex(m[0]);
    counts.set(h, (counts.get(h) || 0) + 1);
  }
  const colors = (pixels ? [...pixels] : [...counts].filter(([h]) => chromatic(h)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([hex, n]) => ({ hex, n, hue: hsl(hex).h }));
  const fonts = new Map();
  for (const m of all.matchAll(/font-family\s*:\s*([^;}]+)/gi)) {
    const f = m[1].split(",")[0].trim().replace(/["']/g, "");
    if (f && !f.startsWith("var(") && !/^(inherit|initial|sans-serif|serif|monospace)$/i.test(f)) fonts.set(f, (fonts.get(f) || 0) + 1);
  }
  const r = ramps(all);
  // Primary: the ramp named like brand, else the ramp whose primary is the most frequent colour.
  const freq = h => counts.get(h) || 0;
  const names = Object.keys(r).sort((a, b) => /brand/.test(b) - /brand/.test(a) || freq(r[b].primary) - freq(r[a].primary));
  const theme = meta("theme-color").trim();
  const themeColor = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(theme) ? normHex(theme) : "";
  const primary = r[names[0]]?.primary || themeColor || colors.find(c => chromatic(c.hex))?.hex || colors[0]?.hex || "#8250df";
  return {
    url,
    site: meta("og:site_name"),
    themeColor,
    primary,
    ramps: Object.fromEntries(names.map(n => [n, r[n]])),
    colors,
    fonts: [...fonts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([family, n]) => ({ family, n })),
    skin: suggestSkin(
      primary,
      names.map(n => r[n]),
      colors.map(c => c.hex)
    ),
  };
}

// Dark skin seed: canvas from the primary's darkest shades, glows from its mid shades, readable accents
// from each ramp's lightest tint that keeps >= 4.5:1 on the canvas. Without ramps (sites with plain hex
// colours), accents fall back to the most frequent readable chromatic colours.
export function suggestSkin(primary, rs = [], colors = []) {
  const main = rs.find(r => r.primary === primary) || { shades: {}, tints: {} };
  const byKey = o =>
    Object.entries(o)
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([, v]) => v);
  const shades = byKey(main.shades); // darkest first
  const base = shades[0] || "#0d1117";
  const accent = r => {
    const tints = Object.values(r.tints).filter(t => contrast(t, base) >= 4.5);
    tints.sort((a, b) => luminance(b) - luminance(a));
    return tints[0] || (contrast(r.primary, base) >= 4.5 ? r.primary : null);
  };
  const readable = colors.map(normHex).filter(c => chromatic(c) && contrast(c, base) >= 4.5);
  return {
    base: normHex(base)
      .match(/\w\w/g)
      .map(x => parseInt(x, 16)),
    pal: shades.slice(1, 5).concat(Array(4).fill(base)).slice(0, 4),
    accents: rs.length ? rs.map(accent).filter(Boolean) : readable.slice(0, 4),
    uiAccent: accent(main.primary ? main : { primary, tints: {} }) || readable[0] || (contrast("#ffffff", base) >= 4.5 ? "#ffffff" : "#000000"),
  };
}

export async function get(u, { redirect = "follow", timeoutMs = 10000, maxBytes = 2 * 1024 * 1024 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const t0 = Date.now();
  log(() => ["get %s redirect=%s timeout=%dms max=%d bytes", where(u), redirect, timeoutMs, maxBytes]);
  try {
    const res = await fetch(u, { headers: { "user-agent": "Mozilla/5.0 cracktro-brand" }, redirect, signal: controller.signal });
    if (!res.ok) {
      log(() => ["get %s rejected: HTTP %d", where(u), res.status]);
      controller.abort();
      throw new Error(`HTTP ${res.status}`);
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body || []) {
      size += chunk.length;
      if (size > maxBytes) {
        log(() => ["get %s aborted: %d bytes exceeds limit %d", where(u), size, maxBytes]);
        controller.abort();
        throw new Error(`response exceeds ${maxBytes} bytes`);
      }
      chunks.push(chunk);
    }
    log(() => ["get %s ok: %d bytes in %dms, final %s", where(u), size, Date.now() - t0, where(res.url)]);
    return { text: Buffer.concat(chunks).toString("utf8"), url: res.url };
  } catch (error) {
    log(() => ["get %s failed after %dms: %s", where(u), Date.now() - t0, error.name === "AbortError" ? "timeout or abort" : error.message]);
    throw new Error(`${u}: ${error.name === "AbortError" ? `timed out after ${timeoutMs}ms` : error.message}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function sniff(url) {
  const page = await get(url);
  const html = page.text;
  const origin = new URL(page.url).origin;
  const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet[^>]*>/gi)]
    .map(m => m[0].match(/href=["']([^"']+)/i)?.[1])
    .filter(Boolean)
    .flatMap(h => {
      try {
        return [new URL(h, page.url)];
      } catch {
        log("skip unparsable stylesheet href (%d chars)", h.length);
        return [];
      }
    })
    .filter(u => {
      if (u.origin !== origin) log(() => ["skip cross-origin stylesheet %s", where(u.href)]);
      return u.origin === origin;
    })
    .slice(0, 4);
  log(() => ["sniff %s: %d same-origin stylesheets", where(page.url), hrefs.length]);
  const css = [];
  for (const u of hrefs) css.push((await get(u.href, { redirect: "manual" })).text);
  const brand = extractBrand({ url: page.url, html, css });
  log("brand primary=%s colors=%d ramps=%d fonts=%d", brand.primary, brand.colors.length, Object.keys(brand.ramps).length, brand.fonts.length);
  return brand;
}

function imageTag(file) {
  const type = { ".png": "png", ".jpg": "jpeg", ".jpeg": "jpeg", ".svg": "svg+xml" }[extname(file).toLowerCase()];
  if (!type) throw new Error(`${file}: expected a PNG, JPEG or SVG file`);
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > 16 * 1024 * 1024) throw new Error(`${file}: expected a file of at most 16 MiB`);
  // Only base64 image bytes enter the page. Never navigate to an SVG or insert its markup.
  return `<img src="data:image/${type};base64,${readFileSync(file, "base64")}">`;
}

function sniffImages(files) {
  const images = files.map(imageTag);
  const chrome = findChrome();
  if (!chrome) throw new Error("Image sampling needs Chrome or Chromium; set CHROME_PATH to its executable.");
  const dir = mkdtempSync(join(tmpdir(), "cracktro-brand-"));
  try {
    const page = join(dir, "index.html");
    copyFileSync(new URL("./brand-image.js", import.meta.url), join(dir, "brand-image.js"));
    writeFileSync(page, `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'self'">
      <script type="module" src="brand-image.js"></script><body>${images.join("")}<output></output>`);
    const dom = execFileSync(chrome, [
      "--headless", "--no-first-run", "--disable-background-networking", "--disable-extensions",
      ...TEST_STORAGE_ARGS,
      `--user-data-dir=${join(dir, "profile")}`, "--dump-dom", pathToFileURL(page).href,
    ], { encoding: "utf8", timeout: 30000, stdio: ["ignore", "pipe", "pipe"] });
    const result = dom.match(/<output>([^<]+)<\/output>/)?.[1];
    if (!result) throw new Error("Chrome returned no image samples");
    const { failed, pixels } = JSON.parse(result);
    if (failed !== undefined) throw new Error(`${files[failed]}: could not decode image`);
    if (!pixels.length) throw new Error("No visible pixels in the supplied images");
    return extractBrand({ pixels });
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

async function main() {
  const [source, ...files] = process.argv.slice(2);
  const image = source === "--image";
  if (!source || (image ? files.length < 1 || files.length > 2 : files.length)) {
    console.error("usage: brand.mjs <landing-url> | --image <file> [<file>]");
    process.exit(2);
  }
  process.stdout.write(`${JSON.stringify(image ? sniffImages(files) : await sniff(source), null, 2)}\n`);
}

if (isMain(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
