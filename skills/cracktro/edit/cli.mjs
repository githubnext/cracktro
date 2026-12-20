#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { deckSource, findLayoutRoot, loadLayout } from "../build/layout.js";
import { parseDeckMetadata } from "../build/deck.js";
import { readSlidesMarkdown, writeSlidesMarkdown } from "../build/slides.js";
import { loadedSlideIds, slideFiles, syncSlideScripts } from "../scaffold.mjs";
import { placeSlide } from "./organize.mjs";
import { organizeDeck, readPlacement, writePlacement } from "./reorder.mjs";

const HELP = `Usage: node <skill-dir>/edit/cli.mjs [--dir <deck>] --list
       node <skill-dir>/edit/cli.mjs [--dir <deck>] --moves <file|-> [--dry-run]

Print the current layout as JSON, or apply a JSON array of moves in order.
Without --dir, use the nearest configured deck; - reads moves from stdin.
Use --dry-run to print the resulting layout without writing.

  {"id":"a","before":"b"}                        Reorder before b (or nest beside example b)
  {"id":"a","parent":"b"}                        Nest under main-line slide b
  {"id":"a","band":"core"}                       Move to the end of band core
  {"id":"a","newGroup":"extra","band":"core"}    Create band extra before core (omit band to append)
`;

function currentLayout(deck, html, ids) {
  const metadata = parseDeckMetadata(deckSource(deck));
  const saved = readPlacement(html);
  const positions = new Map(saved.slides);
  const seats = new Map(saved.chapters);
  const groups = new Map();
  const slides = new Map(ids.map(id => {
    const position = positions.get(id);
    const group = position?.group ?? metadata.groups[id];
    const { key, under } = metadata.links[id] ?? {};
    if (typeof group !== "string" || (!position && typeof under === "symbol")) {
      throw new Error(`Cannot determine literal placement for #${id}. Use the slide map for dynamic slide sources.`);
    }
    if (!groups.has(group)) groups.set(group, { group, slides: [] });
    return [id, { group, key, under, position, tile: { id, kids: [] } }];
  }));
  for (const [id, slide] of slides) {
    const { group, under, position, tile } = slide;
    const parent = position ? position.parent : under && [...slides.values()].find(s => s.group === group && s.key === under)?.tile.id;
    if (parent) {
      const head = slides.get(parent);
      if (!head || head.group !== group || (head.position ? head.position.parent : head.under))
        throw new Error(`#${id} does not have a main-line parent in ${group}`);
      head.tile.kids.push(id);
    } else {
      if (!position && under) throw new Error(`#${id} has no literal parent for "${under}" in ${group}`);
      groups.get(group).slides.push(tile);
    }
  }
  if (!metadata.bands || typeof metadata.bands !== "object" || typeof metadata.last === "symbol")
    throw new Error("Cannot determine literal bands or finale. Use the slide map for dynamic deck configuration.");
  for (const [group, row] of groups) {
    const spec = metadata.bands[group];
    const header = Array.isArray(spec) ? spec[2] : spec?.id;
    if (typeof header === "string") row.header = header;
    const chapters = seats.get(group) ?? (Array.isArray(spec?.chapters)
      ? spec.chapters.map(([id]) => row.slides.findIndex(s => s.id === id))
      : undefined);
    if (chapters) {
      if (chapters[0] !== 0 || chapters.some((n, i) => i > 0 && n <= chapters[i - 1]))
        throw new Error(`Cannot determine chapter starts for ${group}`);
      row.chapters = chapters;
    }
  }
  const order = new Map((saved.bands ?? []).map((group, i) => [group, i]));
  const at = group => order.get(group) ?? (group === metadata.last ? Infinity : order.size);
  return [...groups.values()].sort((a, b) => at(a.group) - at(b.group));
}

function applyMoves(before, moves) {
  if (!Array.isArray(moves) || !moves.length) throw new Error("Moves must be a non-empty JSON array");
  return moves.reduce((layout, move, i) => {
    const { id, before, parent, newGroup } = move ?? {};
    if (typeof id !== "string" || [before, parent, newGroup, move?.band].some(value => value !== undefined && typeof value !== "string") ||
      [Boolean(before), Boolean(parent), Boolean(newGroup)].filter(Boolean).length > 1 ||
      (newGroup !== undefined && !/^[a-z][a-z0-9-]*$/.test(newGroup))) {
      throw new Error(`Invalid move ${i + 1}; see --help`);
    }
    let band = move.band ?? null;
    let head = parent;
    if (!newGroup && (before || parent)) {
      const row = layout.find(row => row.slides.some(s => s.id === (before ?? parent) || s.kids.includes(before)));
      band ??= row?.group;
      head ??= row?.slides.find(s => s.kids.includes(before))?.id;
    }
    const next = placeSlide(layout, id, { band, before, parent: head, newGroup });
    if (!next) throw new Error(`Move ${i + 1}: cannot place #${id} at that destination`);
    return next;
  }, before);
}

export function runCLI(args = process.argv.slice(2), cwd = process.cwd()) {
  const { values } = parseArgs({ args, options: {
    dir: { type: "string" }, list: { type: "boolean" }, moves: { type: "string" },
    "dry-run": { type: "boolean" }, help: { type: "boolean" },
  } });
  if (values.help) return console.log(HELP);
  if (Boolean(values.list) === Boolean(values.moves)) throw new Error("Choose --list or --moves (see --help)");
  const root = values.dir === undefined && findLayoutRoot(cwd);
  if (values.dir === undefined && !root) throw new Error("No .github/cracktro.md found; pass --dir");
  const layout = root ? loadLayout(root) : { deck: resolve(cwd, values.dir), slides: resolve(cwd, values.dir, "slides.md") };
  const index = join(layout.deck, "index.html");
  const html = readFileSync(index, "utf8"), markdown = readSlidesMarkdown(layout.slides);
  const files = loadedSlideIds(html), existing = new Set(slideFiles(layout.deck, markdown));
  if (!files.length || new Set(files).size !== files.length || files.some(id => !existing.has(id)))
    throw new Error("Organizing needs unique per-slide deck/<id>.js files loaded by index.html");
  const before = currentLayout(layout.deck, html, files);
  if (values.list) return console.log(JSON.stringify(before, null, 2));
  const after = applyMoves(before, JSON.parse(readFileSync(values.moves === "-" ? 0 : resolve(cwd, values.moves), "utf8")));
  const next = organizeDeck(markdown, html, files, { before, after });
  const updated = writePlacement(syncSlideScripts(html, next.ids), next.placement);
  if (values["dry-run"]) return console.log(JSON.stringify(after, null, 2));
  if (JSON.stringify(before) === JSON.stringify(after)) return console.log("Slide layout unchanged.");
  if (next.markdown !== markdown) writeSlidesMarkdown(layout.slides, next.markdown, markdown);
  if (updated !== html) writeFileSync(index, updated);
  console.log(`Saved slide organization for ${files.length} slides.`);
}

if (isMain(import.meta.url)) {
  try {
    runCLI();
  } catch (error) {
    console.error(`organize slides: ${error.message}`);
    process.exitCode = 1;
  }
}
