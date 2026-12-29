import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { captionsData, readingData, renderCaptions, renderReading } from "./build/slides.js";
import { renderData } from "./build/data.js";
import { startPreview } from "./serve.mjs";
import { capturePreview, launchBrowser, loadPlaywright, resizePng, walkSlides, withDeckPage } from "./verify/shoot.mjs";

// Large WebGL slides can spend tens of seconds compiling on software-rendered CI.
const timeout = 60_000;
const widths = [320, 640, 960];

async function writeMetadata(deck, slides) {
  deck.slides = slides;
  deck.captions = renderCaptions(slides);
  await writeFile(deck.captionsFile, deck.captions);
  if (deck.captionData) {
    deck.captionData = renderData(captionsData(slides));
    await writeFile(join(deck.stagedDeck, "captions.json"), deck.captionData);
  }
  if (deck.html.includes('src="./reading.js"')) {
    const file = join(deck.stagedDeck, "reading.js");
    const json = await readFile(join(deck.stagedDeck, "reading.json"), "utf8").then(() => true, error => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
    if (json) await writeFile(join(deck.stagedDeck, "reading.json"), renderData(readingData(slides, true)));
    await writeFile(file, renderReading(slides));
  }
}

// Capture only fully staged, reviewed decks. Never derive a path from a slide's content.
export async function publishThumbnails(root, decks) {
  if (!decks.length) return;
  const browser = await launchBrowser(await loadPlaywright());
  let server;
  try {
    // Room-enabled demos probe the preview server even without a live session.
    const preview = await startPreview({ serve: root, dir: decks[0].stagedDeck, port: 0 });
    server = preview.server;
    const resize = await browser.newPage();
    for (const deck of decks) {
      const { stagedDeck, slides } = deck;
      const path = relative(root, stagedDeck).split(sep).map(encodeURIComponent).join("/");
      const url = new URL(`/${path ? path + "/" : ""}?layout=grid`, preview.url).href;
      const ids = slides.map(s => s.id);
      const enriched = [];
      await mkdir(join(stagedDeck, "thumbnails"));
      await withDeckPage({ browser, url, ids, timeout }, async (page, selected) => {
        await walkSlides(page, selected, { entryOnly: true, timeout, async visit({ slide }) {
          const source = slides[enriched.length];
          const { search, png } = await capturePreview(page, slide.id);
          const thumbnail = [];
          for (const width of widths) {
            const src = `./thumbnails/${enriched.length + 1}-${width}.png`;
            const image = await resizePng(resize, png, width);
            await writeFile(join(stagedDeck, src), image);
            thumbnail.push({ src, width: image.readUInt32BE(16) });
          }
          enriched.push({ ...source, ...(search && { search }), preview: { ...source.preview, thumbnail } });
        } });
      });
      await writeMetadata(deck, enriched);
    }
  } finally {
    server?.close();
    await browser.close();
  }
}
