// Astro integration: adds the canonical slide list (slides.md) to the talk page's JSON-LD and agent-guide slide
// index, and generates the deck's closed captions and reading metadata (captions.js), at build time and in dev.
// <deck>/index.html stays the hand-written source; only the served or built copy is enhanced. The deck's path under
// the site comes from the layout (`deck` relative to `serve`, which should be Astro's publicDir).
// Usage in astro.config.mjs: import cracktroMetadata from "<skill-dir>/build/integration.js"; integrations: [cracktroMetadata()].

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLayout } from "./layout.js";
import { inspectDeck, inspectImageBundle, syncPreviewRoutes } from "./deck.js";
import { aggregateBibliography, writeBibliography } from "./bibliography.js";
import { blockOntologySource, checkOntologyOutput, checkPublishedOntologyAssets, loadOntology, syncOntology } from "./ontology.js";
import { captionsData, injectSlideMetadata, loadSlides, missingReading, readingData, renderCaptions, renderReading, shortLink, syncNoScript } from "./slides.js";
import { renderData, renderLegacyData } from "./data.js";
import { checkImages, renderImages } from "./images.js";
import { loadLocalization } from "./localization-files.js";
import { syncLocalization } from "./localization.js";

/**
 * @param {{ page?: string, shortUrl?: string }} [options] `page`: deck path under the site root with a trailing slash;
 * `shortUrl`: external short link to the deck. Both default to the layout's.
 * @returns {import("astro").AstroIntegration}
 */
export default function cracktroMetadata({ page, shortUrl } = {}) {
  const PAGE = page || loadLayout().page;
  const SHORT = shortLink(shortUrl ?? loadLayout().shortUrl);
  const CAPTIONS = `${PAGE}captions.js`;
  const CAPTION_DATA = `${PAGE}captions.json`;
  /** @type {URL} */
  let publicDir;
  let base = "/";
  let pageUrl = "";
  let reported = new Set();
  const jsonCaptions = () => {
    return existsSync(join(fileURLToPath(new URL(PAGE, publicDir)), "captions.json"));
  };
  const jsonReading = () => {
    return existsSync(join(fileURLToPath(new URL(PAGE, publicDir)), "reading.json"));
  };
  const pageHtml = (html, dir, slides, output) => {
    const layout = loadLayout();
    const graph = loadOntology(PAGE === layout.page && layout.ontology, slides);
    if (output && graph) checkPublishedOntologyAssets(output, dir, layout);
    const deck = fileURLToPath(new URL(PAGE, publicDir));
    const page = injectSlideMetadata(syncPreviewRoutes(syncNoScript(html, dir), deck, slides), slides, pageUrl, SHORT);
    return syncLocalization(syncOntology(page, graph), loadLocalization(deck));
  };
  const diagnose = (slides, warn = console.warn) => {
    const { warnings, order } = inspectDeck(fileURLToPath(new URL(PAGE, publicDir)), slides, loadLayout().slides);
    for (const warning of warnings) if (!reported.has(warning)) warn(warning);
    reported = new Set(warnings);
    return order;
  };

  return {
    name: "cracktro-metadata",
    hooks: {
      "astro:config:setup": ({ config, updateConfig }) => {
        if (!config.site) throw new Error("cracktro-metadata needs `site` to build absolute slide URLs");
        publicDir = config.publicDir;
        base = config.base.endsWith("/") ? config.base : `${config.base}/`;
        pageUrl = new URL(`${base}${PAGE}`, config.site).href;
        diagnose(loadSlides()); // fail fast on an invalid slides.md
        const paths = new Set([`${base}${PAGE}`, `${base}${PAGE}index.html`, `/${PAGE}`, `/${PAGE}index.html`]);
        const captionPaths = new Set([`${base}${CAPTIONS}`, `/${CAPTIONS}`]);
        const captionDataPaths = new Set([`${base}${CAPTION_DATA}`, `/${CAPTION_DATA}`]);
        const readingDataPaths = new Set([`${base}${PAGE}reading.json`, `/${PAGE}reading.json`]);
        const readingPaths = new Set([`${base}${PAGE}reading.js`, `/${PAGE}reading.js`]);
        const imagePaths = new Set([`${base}${PAGE}images.js`, `/${PAGE}images.js`]);
        const voicePaths = new Set([`${base}${PAGE}voice/index.js`, `/${PAGE}voice/index.js`]);
        updateConfig({
          vite: {
            plugins: [
              {
                name: "cracktro-metadata-dev",
                apply: "serve",
                // Registered directly (not returned), so it runs before Vite's public-file handler.
                configureServer(server) {
                  server.middlewares.use(async (req, res, next) => {
                    if (req.method !== "GET" && req.method !== "HEAD") return next();
                    try {
                      const path = new URL(req.url ?? "/", "http://localhost").pathname;
                      if (blockOntologySource(path, res)) return;
                      const captions = captionPaths.has(path);
                      const captionData = captionDataPaths.has(path) && jsonCaptions();
                      const readData = readingDataPaths.has(path) && jsonReading();
                      const readScript = readingPaths.has(path) && jsonReading();
                      const deck = fileURLToPath(new URL(PAGE, publicDir));
                      const imageScript = imagePaths.has(path) && existsSync(join(deck, "images.json"));
                      const voiceScript = voicePaths.has(path) && existsSync(join(deck, "voice/index.json"));
                      if (!(captions || captionData || readData || readScript || imageScript || voiceScript || paths.has(path))) return next();
                      const body = readData ? renderData(readingData(loadSlides(), true))
                        : captionData ? renderData(captionsData(loadSlides()))
                        : imageScript ? renderImages(checkImages(deck))
                        : voiceScript ? renderLegacyData("CracktroVoice", JSON.parse(await readFile(join(deck, "voice/index.json"), "utf8")))
                        : readScript ? renderReading(loadSlides())
                        : captions ? renderCaptions(loadSlides()) : pageHtml(
                        await readFile(new URL(`${PAGE}index.html`, publicDir), "utf8"), fileURLToPath(new URL(PAGE, publicDir)), loadSlides());
                      res.setHeader("Content-Type", captionData || readData ? "application/json; charset=utf-8" : captions || readScript || imageScript || voiceScript ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8");
                      res.setHeader("Content-Length", Buffer.byteLength(body));
                      res.setHeader("Cache-Control", "no-cache");
                      res.end(req.method === "HEAD" ? undefined : body);
                    } catch (error) {
                      next(error);
                    }
                  });
                },
              },
            ],
          },
        });
      },
      "astro:build:done": async ({ dir, logger }) => {
        const output = fileURLToPath(dir);
        checkOntologyOutput(output);
        const file = new URL(`${PAGE}index.html`, dir);
        const slides = loadSlides();
        const order = diagnose(slides, message => logger.warn(message));
        inspectImageBundle(fileURLToPath(new URL(".", file)), new Set(slides.map(s => s.id)), fileURLToPath(new URL(PAGE, publicDir)));
        const outputDeck = fileURLToPath(new URL(".", file));
        const images = checkImages(outputDeck);
        if (images) await writeFile(join(outputDeck, "images.js"), renderImages(images));
        const voice = join(outputDeck, "voice/index.json");
        if (existsSync(voice)) await writeFile(join(outputDeck, "voice/index.js"), renderLegacyData("CracktroVoice", JSON.parse(await readFile(voice, "utf8"))));
        for (const { id, line, sourceFile } of missingReading(slides)) {
          logger.warn(`${sourceFile ?? "slides.md"}:${line}: #${id} needs a Reading equivalent for its visualization`);
        }
        const html = pageHtml(await readFile(file, "utf8"), fileURLToPath(new URL(".", file)), slides, output);
        await writeFile(file, html);
        if (html.includes('src="./reading.js"')) {
          await writeFile(new URL("reading.js", file), renderReading(slides));
          if (jsonReading()) await writeFile(new URL("reading.json", file), renderData(readingData(slides, true)));
        }
        logger.info(`added ${slides.length} slides to ${fileURLToPath(file)} JSON-LD and slide index`);
        const captions = new URL(CAPTIONS, dir);
        await writeFile(captions, renderCaptions(slides));
        if (jsonCaptions()) await writeFile(new URL(CAPTION_DATA, dir), renderData(captionsData(slides)));
        writeBibliography(fileURLToPath(new URL(".", file)), aggregateBibliography(slides, order));
        logger.info(`generated ${fileURLToPath(captions)} from slides.md captions and reading content`);
      },
    },
  };
}
