// Public, dependency-free build API. Every import stays inside this vendorable directory.
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { findLayoutRoot, LAYOUT, loadLayout, MEMBER, findWorkspace } from "./layout.js";
import { captionsData, injectSlideMetadata, loadSlides, readingData, renderCaptions, renderReading, shortLink, syncNoScript } from "./slides.js";
import { renderData } from "./data.js";
import { inspectDeck, inspectImageBundle, syncPreviewRoutes } from "./deck.js";
import { aggregateBibliography, writeBibliography } from "./bibliography.js";
import { blockOntologySource, checkOntologyOutput, checkPublishedOntologyAssets, loadOntology, syncOntology } from "./ontology.js";
import { loadLocalization } from "./localization-files.js";
import { checkImages, renderImages } from "./images.js";
import { renderLegacyData } from "./data.js";
import { syncLocalization } from "./localization.js";

export { compileLocalization, correctPositions } from "./localization.js";
export { loadLocalization } from "./localization-files.js";

export { aggregateBibliography, checkBibliography, loadRegistry } from "./bibliography.js";

export { findLayoutRoot, loadLayout, readLayout } from "./layout.js";
export { captionHash, injectSlideMetadata, loadSlides, parseSlides, renderCaptions, renderSlideIndex, serializeJsonLd, shortLink, slideParts } from "./slides.js";
export { inspectDeck, parseDeckMetadata } from "./deck.js";
export { formatFinding, lintDeck, lintDeckTests, runLint } from "./lint.js";
export { splitDeck } from "./split.js";

/**
 * @typedef {object} BuildOptions
 * @property {string} [root] Repository root; defaults to the nearest layout above cwd, otherwise cwd.
 * @property {string} [deck] Source deck directory, relative to root.
 * @property {string} [slides] Canonical slides file, relative to root.
 * @property {string | false} [publicDir] Static directory, relative to root; defaults to layout.serve or public.
 * @property {string} [page] Deck directory under publicDir, e.g. "talks/demo/"; "/" (or ".") publishes the deck at the site root.
 * @property {string} [base] Deployment base, e.g. "/project/"; defaults to "/".
 * @property {string} [outDir] Static build output, relative to root; defaults to "dist".
 * @property {string} [site] HTTP(S) site origin used with base and page when pageUrl/layout.url is absent.
 * @property {string} [pageUrl] Exact canonical deck URL; defaults to layout.url.
 * @property {boolean} [offline] Require a blank deck URL and emit fragment-only slide links for a standalone copy.
 * @property {string} [shortUrl] External short link redirecting to the deck; defaults to layout short-url.
 * @property {(message: string) => void} [warn] Diagnostic sink; defaults to console.warn.
 */

// The deck may equal publicDir (page "", a deck at the site root) but never sit outside it.
const inside = path => path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);

function trimTrailingSlashes(value) {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47) end--;
  return value.slice(0, end);
}

function pagePath(value) {
  if (value === "" || value === "/" || value === "." || value === "./") return "";
  const page = trimTrailingSlashes(value);
  if (!page || page.startsWith("/") || page.split("/").some(part => !part || part === "." || part === "..") || /[\\?#%]/.test(page)) {
    throw new Error('cracktro: page must be a relative directory without traversal, e.g. "talks/demo/", or "/" for the site root');
  }
  return `${page}/`;
}

function basePath(value) {
  if (value === "" || value === "./") return "/";
  const base = /^https?:\/\//.test(value) ? new URL(value).pathname : value;
  if (!base.startsWith("/") || base.startsWith("//") || /[\\?#%]/.test(base) || base.split("/").some(part => part === "." || part === "..")) {
    throw new Error('cracktro: base must be an absolute URL path, e.g. "/project/"');
  }
  return `${trimTrailingSlashes(base)}/`;
}

function canonicalUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("cracktro: provide an absolute HTTP(S) pageUrl, layout url, or site");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("cracktro: canonical deck URL must use HTTP(S), without credentials, query, or fragment");
  }
  return url.href;
}

function hasCanonicalOrShortLink(html) {
  const links = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  const attribute = /(?:^|\s+)([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gy;
  for (const [tag] of html.matchAll(links)) {
    for (let cursor = 5; cursor < tag.length - 1;) {
      attribute.lastIndex = cursor;
      const match = attribute.exec(tag);
      if (!match) break;
      cursor = attribute.lastIndex;
      if (match[1].toLowerCase() !== "rel") continue;
      const value = match[2] ?? match[3] ?? match[4] ?? "";
      if (value.split(/\s+/).some(token => /^(?:canonical|shortlink)$/i.test(token))) return true;
    }
  }
  return false;
}

/** Resolve filesystem paths against the host repository, never the skill's install location.
 * @param {BuildOptions} [options]
 */
export function resolveBuildOptions(options = {}) {
  const root = resolve(options.root ?? (findLayoutRoot(process.cwd()) || process.cwd()));
  const layout = existsSync(join(root, LAYOUT)) || (existsSync(join(root, MEMBER)) && findWorkspace(root)) ? loadLayout(root) : undefined;
  if (options.publicDir === false) throw new Error("cracktro: a publicDir containing the static deck is required");
  const publicDir = resolve(root, options.publicDir ?? layout?.serve ?? "public");
  const deck = resolve(root, options.deck ?? (options.page != null ? join(publicDir, options.page) : layout?.deck ?? join(publicDir, "cracktro")));
  const relativeDeck = relative(publicDir, deck);
  if (!inside(relativeDeck)) throw new Error("cracktro: deck must be inside publicDir");
  const page = pagePath(options.page ?? relativeDeck.split(sep).join("/"));
  const base = basePath(options.base ?? "/");
  let url = options.pageUrl || layout?.url;
  const offline = options.offline === true;
  if (offline && (url || options.site || options.base || options.shortUrl || layout?.shortUrl))
    throw new Error("cracktro: offline staging cannot use a deployment URL, short link, site or base");
  if (!url && options.site) url = new URL(`${base}${page}`, canonicalUrl(options.site)).href;
  const pageUrl = offline ? "" : canonicalUrl(url);
  return {
    root,
    deck,
    publicDir,
    page,
    base,
    pageUrl,
    shortUrl: shortLink(options.shortUrl ?? layout?.shortUrl ?? ""),
    slidesFile: resolve(root, options.slides ?? layout?.slides ?? join(deck, "slides.md")),
    ontology: deck === layout?.deck ? layout.ontology : undefined,
    checkpoints: deck === layout?.deck ? layout.checkpoints : "off",
    runtime: deck === layout?.deck ? layout.runtime : undefined,
    indexFile: join(deck, "index.html"),
    outDir: resolve(root, options.outDir ?? "dist"),
  };
}

/**
 * Framework-independent adapter. Reads slides fresh, validates before writing, and never edits source HTML.
 * @param {BuildOptions} [options]
 */
export function createBuild(options = {}) {
  const config = resolveBuildOptions(options);
  let reported = new Set();
  const jsonCaptions = () => existsSync(join(config.deck, "captions.json"));
  const jsonReading = () => existsSync(join(config.deck, "reading.json"));
  const render = (html, dir = config.deck) => {
    if (!config.pageUrl && hasCanonicalOrShortLink(html))
      throw new Error("cracktro: offline staging requires an unpublished page without a canonical URL or short link");
    const slides = loadSlides(config.slidesFile);
    const diagnostics = inspectDeck(config.deck, slides, config.slidesFile);
    const localization = loadLocalization(config.deck);
    const warnings = [...diagnostics.warnings, ...(localization?.warnings ?? []).map(warning => `localization: ${warning}`)];
    for (const warning of warnings) if (!reported.has(warning)) (options.warn ?? console.warn)(`cracktro: ${warning}`);
    reported = new Set(warnings);
    const bibliography = aggregateBibliography(slides, diagnostics.order);
    const ontology = loadOntology(config.ontology, slides);
    const page = injectSlideMetadata(syncPreviewRoutes(syncNoScript(html, dir), config.deck, slides), slides, config.pageUrl, config.shortUrl);
    const dataCaptions = jsonCaptions();
    return { html: syncLocalization(syncOntology(page, ontology), localization),
      captions: renderCaptions(slides),
      captionData: dataCaptions ? renderData(captionsData(slides)) : undefined,
      slides, bibliography, ontology, localization, ...diagnostics, warnings };
  };
  const validate = async () => render(await readFile(config.indexFile, "utf8"));
  const write = async (outDir = config.outDir) => {
    const output = resolve(config.root, outDir);
    const indexFile = join(output, config.page, "index.html");
    const captionsFile = join(output, config.page, "captions.js");
    if (resolve(indexFile) === resolve(config.indexFile)) throw new Error("cracktro: outDir must not overwrite the source deck");
    checkOntologyOutput(output);
    const result = render(await readFile(indexFile, "utf8"), join(output, config.page));
    if (result.ontology) checkPublishedOntologyAssets(output, join(output, config.page), config);
    inspectImageBundle(join(output, config.page), new Set(result.slides.map(s => s.id)), config.deck);
    await writeFile(indexFile, result.html);
    const images = checkImages(join(output, config.page));
    if (images) await writeFile(join(output, config.page, "images.js"), renderImages(images));
    const voice = join(output, config.page, "voice/index.json");
    if (existsSync(voice)) await writeFile(join(output, config.page, "voice/index.js"), renderLegacyData("CracktroVoice", JSON.parse(await readFile(voice, "utf8"))));
    await writeFile(captionsFile, result.captions);
    if (result.captionData) await writeFile(join(output, config.page, "captions.json"), result.captionData);
    if (result.html.includes('src="./reading.js"')) {
      await writeFile(join(output, config.page, "reading.js"), renderReading(result.slides));
      if (jsonReading()) await writeFile(join(output, config.page, "reading.json"), renderData(readingData(result.slides, true)));
    }
    writeBibliography(join(output, config.page), result.bibliography);
    return { ...result, indexFile, captionsFile };
  };

  const paths = new Set([`${config.base}${config.page}`, `/${config.page}`]);
  const indices = new Set([...paths].flatMap(path => [path, `${path}index.html`]));
  const captions = new Set([...paths].map(path => `${path}captions.js`));
  const captionDataPaths = new Set([...paths].map(path => `${path}captions.json`));
  const readingDataPaths = new Set([...paths].map(path => `${path}reading.json`));
  const readingPaths = new Set([...paths].map(path => `${path}reading.js`));
  const imagePaths = new Set([...paths].map(path => `${path}images.js`));
  const voicePaths = new Set([...paths].map(path => `${path}voice/index.js`));
  const redirects = new Set([...paths].map(path => path.slice(0, -1)).filter(Boolean));
  const createMiddleware = (transformHtml = html => html) => async (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (blockOntologySource(url.pathname, res)) return;
      if (redirects.has(url.pathname)) {
        res.statusCode = 308;
        res.setHeader("Location", `${config.base}${config.page}${url.search}`);
        return res.end();
      }
      const caption = captions.has(url.pathname);
      const captionData = captionDataPaths.has(url.pathname) && jsonCaptions();
      const readData = readingDataPaths.has(url.pathname) && jsonReading();
      const readScript = readingPaths.has(url.pathname) && jsonReading();
      const imageScript = imagePaths.has(url.pathname) && existsSync(join(config.deck, "images.json"));
      const voiceScript = voicePaths.has(url.pathname) && existsSync(join(config.deck, "voice/index.json"));
      if (!caption && !captionData && !readData && !readScript && !imageScript && !voiceScript && !indices.has(url.pathname)) return next();
      const body = readData ? renderData(readingData(loadSlides(config.slidesFile), true))
        : captionData ? renderData(captionsData(loadSlides(config.slidesFile)))
        : imageScript ? renderImages(checkImages(config.deck))
        : voiceScript ? renderLegacyData("CracktroVoice", JSON.parse(await readFile(join(config.deck, "voice/index.json"), "utf8")))
        : readScript ? renderReading(loadSlides(config.slidesFile))
        : caption ? renderCaptions(loadSlides(config.slidesFile))
        : await transformHtml((await validate()).html, req);
      res.setHeader("Content-Type", captionData || readData ? "application/json; charset=utf-8" : caption || readScript || imageScript || voiceScript ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8");
      res.setHeader("Content-Length", Buffer.byteLength(body));
      res.setHeader("Cache-Control", "no-cache");
      res.end(req.method === "HEAD" ? undefined : body);
    } catch (error) {
      next(error);
    }
  };
  return { config, render, validate, write, middleware: createMiddleware(), createMiddleware };
}

/** Enhance an existing static build's deck index and emit captions.js.
 * @param {BuildOptions} [options]
 */
export async function buildDeck(options = {}) {
  return createBuild(options).write();
}
