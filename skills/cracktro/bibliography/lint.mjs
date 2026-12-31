#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findLayoutRoot, LAYOUT, loadLayout } from "../build/layout.js";
import { tokenizeJS } from "../build/lint.js";
import { loadSlides } from "../build/slides.js";
import { isMain } from "../is-main.mjs";
import { checkNoSymlinkAncestors } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { externalSlideLinks, inspectSlideCredits, launchBrowser, loadPlaywright, walkSlides, withDeckPage } from "../verify/shoot.mjs";
import { matchesWork } from "./migrate.mjs";

export const HELP = `Usage: node <skill-dir>/bibliography/lint.mjs [--write] [--root <dir>] [REVIEWED_DECK_DIR ...]

Audit slide-level bibliography credits across every slide and step in headless Chromium.
  --root <dir>   Deck directory or layout root (repeatable; alternative to positional REVIEWED_DECK_DIR)
  --write        Deduplicate repeated static hbib() credits on reviewed slides
  -h, --help     Show this help without launching a browser`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, strict: true,
    options: {
      help: { type: "boolean", short: "h" },
      write: { type: "boolean" },
      root: { type: "string", multiple: true },
    },
  });
  if (values.help) return { help: true };
  const dirs = [...(values.root ?? []), ...positionals];
  if (!dirs.length) throw new Error("Provide at least one deck directory or --root <dir> (see --help).");
  for (const dir of dirs) {
    if (!dir.trim()) throw new Error("--root requires a non-empty directory path.");
  }
  return { help: false, write: !!values.write, dirs };
}

export function resolveAuditTarget(rawDir) {
  const target = resolve(rawDir);
  if (findLayoutRoot(target) === target && existsSync(join(target, LAYOUT))) {
    const layout = loadLayout(target);
    return { label: rawDir, root: target, dir: layout.deck, slidesFile: layout.slides, preview: { cwd: target, port: 0 } };
  }
  const cwd = process.cwd();
  const rel = target.startsWith(`${cwd}/`) || target.startsWith(`${cwd}\\`);
  return {
    label: rawDir,
    root: rel ? cwd : dirname(target),
    dir: target,
    slidesFile: join(target, "slides.md"),
    preview: { dir: target, ...(rel ? { serve: cwd } : {}), port: 0 },
  };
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

export function writeDedupedSlides({ root, dir }, sources, frames) {
  let changed = false;
  for (const [id, steps] of frames) {
    const slide = sources.get(id);
    if (!slide?.bibliography || slide.frozen || !steps.some(links => links.length > 1)) continue;
    const file = join(dir, "deck", `${id}.js`);
    checkNoSymlinkAncestors(root, file);
    if (dirname(dir) !== root) checkNoSymlinkAncestors(dirname(dir), file);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, "utf8");
    const cited = new Set(slide.bibliography.map(use => use.ref));
    const result = dedupeCredits(source, steps.map(links => links.filter(link => cited.has(link.ref))));
    if (result === source) continue;
    writeFileSync(file, result);
    console.log(`Updated ${file}`);
    changed = true;
  }
  return changed;
}

async function audit(browser, rawDir, write) {
  const target = resolveAuditTarget(rawDir);
  const { label, slidesFile: index, preview } = target;
  const sources = new Map(existsSync(index) ? loadSlides(index).map(slide => [slide.id, slide]) : []);
  const { server, url } = await startPreview(preview);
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
          console.error(`${label}#${slide.id}@${step}: ${message}`);
        }
      } });
      console.log(`${label}: ${slides.length} slides, ${count} frames, ${seen.size} findings`);
    });
  } finally {
    await new Promise(res => server.close(res));
  }
  if (!seen.size || !write) return seen.size;
  return writeDedupedSlides(target, sources, frames) ? audit(browser, rawDir, false) : seen.size;
}

if (isMain(import.meta.url)) {
  try {
    const { help, write, dirs } = parseCLI(process.argv.slice(2));
    if (help) console.log(HELP);
    else {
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
  } catch (error) {
    console.error(`cracktro bibliography lint: ${error.message}`);
    process.exitCode = 1;
  }
}
