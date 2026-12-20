#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Cracktro slides-file merge: three-way merges the layout's slides.md slide by slide when a child session's branch
// meets the coordinator's (child-sessions.md "Merging child branches"). A child owns its slides' canonical fields
// (heading through Evidence); the coordinator owns every `#### Rank` (story/rank.mjs store). So a slide the child
// changed takes the child's fields and drops its Rank (stale: the next rank run judges it again), and every other
// slide keeps the coordinator's fields and Rank. Both sides editing the same slide's fields, or both reordering
// slides differently, is a real conflict: it is reported, never guessed.
//   node merge-slides.mjs --base BASE --ours OURS --theirs THEIRS [--fragment] [--changed id,id] [--out FILE]
// OURS is the coordinator's (merge target) file, THEIRS the child's, BASE their merge base; in a conflicted
// `git merge` they are `git show :1:<file>`, `:2:` and `:3:`. `--changed` lists slides whose code the child changed
// without touching their slides.md fields: their Rank is dropped too. Writes to --out or stdout.
// Exit 0 merged, 1 conflict or invalid result, 2 tool error.
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { parseSlideFragment, parseSlides } from "../build/slides.js";

const FENCE = /^\s*(```|~~~)/;
const SLIDE = /^### .*\{#([^}]*)\}\s*$/;
const trimEnd = lines => {
  const out = [...lines];
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out;
};

// The text before the first slide, then each slide's fields split from its trailing Rank field.
export function chunks(text) {
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  let start = 0;
  for (let fenced = false; start < lines.length; start++) {
    if (FENCE.test(lines[start])) fenced = !fenced;
    else if (!fenced && SLIDE.test(lines[start])) break;
  }
  /** @type {Map<string, { body: string, rank: string }>} */
  const slides = new Map();
  let id = null,
    block = [];
  const flush = () => {
    if (id === null) return;
    if (slides.has(id)) throw new Error(`duplicate slide id "${id}"`);
    const at = block.findIndex(line => line.trimEnd() === "#### Rank");
    const body = trimEnd(at < 0 ? block : block.slice(0, at)).join("\n");
    slides.set(id, { body, rank: at < 0 ? "" : trimEnd(block.slice(at)).join("\n") });
  };
  for (const line of lines.slice(start)) {
    const m = SLIDE.exec(line);
    if (m) {
      flush();
      id = m[1];
      block = [line];
    } else block.push(line);
  }
  flush();
  return { preamble: trimEnd(lines.slice(0, start)).join("\n"), slides };
}

// ours wins ties; null when both sides changed the value differently
const pick = (base, ours, theirs) => (theirs === base || theirs === ours ? ours : ours === base ? theirs : null);

/**
 * @param {{ base: string, ours: string, theirs: string, changed?: string[], fragment?: boolean }} files
 * @returns {{ text: string, conflicts: string[], stale: string[] }}
 */
export function mergeSlides({ base, ours, theirs, changed = [], fragment = false }) {
  const b = chunks(base),
    o = chunks(ours),
    t = chunks(theirs);
  const conflicts = [],
    stale = [];
  const preamble = pick(b.preamble, o.preamble, t.preamble);
  if (preamble === null) conflicts.push("the text before the first slide changed on both sides");
  const order = pick([...b.slides.keys()].join("\n"), [...o.slides.keys()].join("\n"), [...t.slides.keys()].join("\n"));
  if (order === null) conflicts.push("both sides added, removed or reordered slides differently");
  const kept = new Set(order ? order.split("\n").filter(Boolean) : []);
  for (const [id, sb] of b.slides)
    if (order !== null && !kept.has(id) && [o.slides.get(id), t.slides.get(id)].some(side => side && side.body !== sb.body))
      conflicts.push(`#${id}: removed on one side and changed on the other`);
  const out = [];
  for (const id of kept) {
    const [sb, so, st] = [b.slides.get(id), o.slides.get(id), t.slides.get(id)];
    const body = pick(sb?.body, so?.body, st?.body);
    if (body === null) {
      conflicts.push(`#${id}: both sides changed its fields`);
      continue;
    }
    if (body === undefined) continue;
    const childChanged = (sb && st && st.body !== sb.body) || (!sb && !!st) || changed.includes(id);
    let rank = so ? so.rank : st?.rank ?? "";
    if (childChanged && (so?.rank || st?.rank)) {
      rank = "";
      stale.push(id);
    }
    out.push(rank ? `${body}\n\n${rank}` : body);
  }
  const text = [preamble ?? "", ...out].filter(Boolean).join("\n\n") + "\n";
  if (!conflicts.length)
    try {
      if (fragment) parseSlideFragment(text, "merged slide");
      else parseSlides(text, "merged slides.md");
    } catch (e) {
      conflicts.push(e.message);
    }
  return { text, conflicts, stale };
}

export function main(argv = process.argv.slice(2), log = console.log, err = console.error) {
  const { values: o } = parseArgs({
    args: argv,
    options: { base: { type: "string" }, ours: { type: "string" }, theirs: { type: "string" }, fragment: { type: "boolean" }, changed: { type: "string" }, out: { type: "string" } },
  });
  if (!o.base || !o.ours || !o.theirs) {
    err("usage: merge-slides.mjs --base FILE --ours FILE --theirs FILE [--fragment] [--changed id,id] [--out FILE]");
    return 2;
  }
  const read = f => readFileSync(f, "utf8");
  const changed = (o.changed || "").split(",").map(s => s.trim()).filter(Boolean);
  const { text, conflicts, stale } = mergeSlides({ base: read(o.base), ours: read(o.ours), theirs: read(o.theirs), changed, fragment: o.fragment });
  if (conflicts.length) {
    for (const c of conflicts) err(`merge-slides: conflict: ${c}`);
    return 1;
  }
  o.out ? writeFileSync(o.out, text) : log(text.replace(/\n$/, ""));
  err(`merge-slides: merged${stale.length ? `; Rank dropped for child-changed slides: ${stale.join(", ")}` : ""}`);
  return 0;
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (e) {
    console.error(`merge-slides: ${e.message}`);
    process.exitCode = 2;
  }
}
