import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tokenizeJS } from "../build/lint.js";
import { loadSlides } from "../build/slides.js";
import { isMain } from "../is-main.mjs";
import { checkNoSymlinkAncestors } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright, walkSlides, withDeckPage } from "../verify/shoot.mjs";
import { matchesWork } from "./migrate.mjs";

// Runs in the reviewed deck, once per settled step.
export function inspectCredits(direct = {}) {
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
}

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
          const urls = await page.locator(".slide.active a[href^='http']").evaluateAll(links => links.map(link => link.href));
          for (const href of urls) {
            const refs = new Set(uses.filter(use => matchesWork(href, use.record)).map(use => use.ref));
            if (refs.size === 1) direct[href] = [...refs];
          }
        }
        const { findings, authored } = await page.evaluate(inspectCredits, direct);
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
