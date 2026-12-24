import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tokenizeJS } from "../build/lint.js";
import { loadSlides } from "../build/slides.js";
import { isMain } from "../is-main.mjs";
import { checkNoSymlinkAncestors } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { externalSlideLinks, inspectSlideCredits, launchBrowser, loadPlaywright, walkSlides, withDeckPage } from "../verify/shoot.mjs";
import { matchesWork } from "./migrate.mjs";

// Keep a credit present on every step. Never infer visibility from source order.
export function dedupeCredits(source, frames) {
  const tokens = tokenizeJS(source);
  const edits = [];
  for (const ref of new Set(frames[0].map(link => link.ref))) {
    const labels = frames.map(frame => frame.filter(link => link.ref === ref).map(link => link.text));
    if (labels.some(list => new Set(list).size !== list.length)) continue;
    const keep = labels[0].find(text => labels.every(list => list.includes(text)));
    const distinct = new Set(labels.flat());
    if (!keep || distinct.size < 2) continue;
    const calls = [];
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].text !== "hbib") continue;
      const [, open, id, comma, label, close] = tokens.slice(i, i + 6);
      if (open?.text !== "(" || id?.value !== ref) continue;
      const start = tokens[i - 1]?.text === "." && tokens[i - 2]?.text === "CracktroDeck" ? i - 2 : i;
      if (comma?.text !== "," || !label?.string || label.dynamic || close?.text !== ")" ||
          !["[", ","].includes(tokens[start - 1]?.text) || ![",", "]", ")"].includes(tokens[i + 6]?.text) ||
          !distinct.has(label.value)) {
        calls.length = 0;
        break;
      }
      distinct.delete(label.value);
      if (label.value !== keep) calls.push({ start: tokens[start].offset, end: close.offset + 1, value: label.text });
    }
    if (!distinct.size) edits.push(...calls);
  }
  for (const { start, end, value } of edits.sort((a, b) => b.start - a.start))
    source = source.slice(0, start) + value + source.slice(end);
  return source;
}

async function audit(browser, dir, write) {
  const index = join(dir, "slides.md");
  const sources = new Map(existsSync(index) ? loadSlides(index).map(slide => [slide.id, slide]) : []);
  const { server, url } = await startPreview({ dir, serve: ".", port: 0 });
  const seen = new Set(), frames = new Map();
  try {
    await withDeckPage({ url, browser }, async (page, slides) => {
      const count = await walkSlides(page, slides, { timeout: 40000, async visit({ slide, step }) {
        const uses = sources.get(slide.id)?.bibliography;
        const direct = {};
        if (uses?.length) {
          const urls = await externalSlideLinks(page);
          for (const href of urls) {
            const refs = new Set(uses.filter(use => matchesWork(href, use.record)).map(use => use.ref));
            if (refs.size === 1) direct[href] = [...refs];
          }
        }
        const { findings, authored } = await inspectSlideCredits(page, direct);
        if (!frames.has(slide.id)) frames.set(slide.id, []);
        frames.get(slide.id).push(authored);
        for (const message of findings) {
          const key = `${slide.id}: ${message}`;
          if (seen.has(key)) continue;
          seen.add(key);
          console.error(`${dir}#${slide.id}@${step}: ${message}`);
        }
      } });
      console.log(`${dir}: ${slides.length} slides, ${count} frames, ${seen.size} findings`);
    });
  } finally {
    server.close();
  }
  if (!seen.size || !write) return seen.size;
  let changed = false;
  for (const [id, steps] of frames) {
    const slide = sources.get(id);
    if (!slide?.bibliography || slide.frozen || !steps.some(links => links.length > 1)) continue;
    const file = join(dir, "deck", `${id}.js`);
    checkNoSymlinkAncestors(process.cwd(), file);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, "utf8");
    const cited = new Set(slide.bibliography.map(use => use.ref));
    const result = dedupeCredits(source, steps.map(links => links.filter(link => cited.has(link.ref))));
    if (result === source) continue;
    writeFileSync(file, result);
    console.log(`Updated ${file}`);
    changed = true;
  }
  return changed ? audit(browser, dir, false) : seen.size;
}

if (isMain(import.meta.url)) {
  const dirs = process.argv.slice(2);
  const write = dirs[0] === "--write";
  if (write) dirs.shift();
  if (!dirs.length || dirs.some(dir => dir.startsWith("-")))
    throw new Error("Usage: node bibliography/lint.mjs [--write] REVIEWED_DECK_DIR ...");
  const browser = await launchBrowser(await loadPlaywright());
  try {
    for (const dir of dirs) {
      try {
        if (await audit(browser, dir, write)) process.exitCode = 1;
      } catch (error) {
        console.error(`${dir}: ${error.message}`);
        process.exitCode = 1;
      }
    }
  } finally {
    await browser.close();
  }
}
