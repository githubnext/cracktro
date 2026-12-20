#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { loadLayout } from "../build/layout.js";
import { parseSlides, readSlidesMarkdown, writeSlidesMarkdown } from "../build/slides.js";
import { isMain } from "../is-main.mjs";

const offsets = text => [0, ...[...text.matchAll(/\n/g)].map(match => match.index + 1)];

export function applyFragment(text, fragment) {
  const slides = parseSlides(text);
  const incoming = parseSlides(fragment, "fragment");
  if (incoming.length !== 1 || fragment.slice(0, offsets(fragment)[incoming[0].line - 1]).trim())
    throw new Error("fragment must contain exactly one slide section and no preamble");
  if (incoming[0].rank) throw new Error("fragment must not contain Rank; the coordinator owns ranks");

  const starts = offsets(text);
  const index = slides.findIndex(slide => slide.id === incoming[0].id);
  const section = fragment.trimEnd();
  let result;
  if (index < 0) {
    const newline = text.includes("\r\n") ? "\r\n" : "\n";
    const separator = text.endsWith(`${newline}${newline}`) ? "" : text.endsWith(newline) ? newline : newline + newline;
    result = text + separator + section + newline;
  } else {
    const start = starts[slides[index].line - 1];
    const end = index + 1 < slides.length ? starts[slides[index + 1].line - 1] : text.length;
    const old = text.slice(start, end);
    const trailing = old.match(/\s*$/)[0];
    result = text.slice(0, start) + section + trailing + text.slice(end);
  }
  parseSlides(result, "updated slides.md");
  return result;
}

export function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argv,
    options: { fragment: { type: "string" }, slides: { type: "string" } },
  });
  if (!values.fragment) throw new Error("usage: apply-fragment.mjs --fragment FILE [--slides FILE]");
  const file = values.slides || loadLayout().slides;
  const result = applyFragment(readSlidesMarkdown(file), readFileSync(values.fragment, "utf8"));
  writeSlidesMarkdown(file, result);
  console.log(`apply-fragment: updated ${file}`);
}

if (isMain(import.meta.url)) {
  try {
    main();
  } catch (e) {
    console.error(`apply-fragment: ${e.message}`);
    process.exitCode = 1;
  }
}
