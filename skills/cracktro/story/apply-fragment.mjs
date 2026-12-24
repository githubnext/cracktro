#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { loadLayout } from "../build/layout.js";
import { missingReading, parseSlideFragment, parseSlides, readSlidesMarkdown, writeSlidesMarkdown } from "../build/slides.js";
import { isMain } from "../is-main.mjs";

const offsets = text => [0, ...[...text.matchAll(/\n/g)].map(match => match.index + 1)];

export function applyFragment(text, fragment) {
  const slides = parseSlides(text);
  const incoming = parseSlideFragment(fragment);
  if (incoming.rank) throw new Error("fragment must not contain Rank; the coordinator owns ranks");

  const starts = offsets(text);
  const index = slides.findIndex(slide => slide.id === incoming.id);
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
    options: { fragment: { type: "string" }, slides: { type: "string" }, "check-id": { type: "string" } },
  });
  if (!values.fragment || (values["check-id"] !== undefined && values.slides !== undefined)) {
    throw new Error("usage: apply-fragment.mjs --fragment FILE [--slides FILE | --check-id ID]");
  }
  const fragment = readFileSync(values.fragment, "utf8");
  if (values["check-id"] !== undefined) {
    const slide = parseSlideFragment(fragment, values.fragment);
    if (slide.id !== values["check-id"] || slide.rank) throw new Error(`Expected #${values["check-id"]} without Rank`);
    if (missingReading([slide]).length) throw new Error(`#${slide.id} needs a Reading equivalent`);
    console.log(`apply-fragment: valid #${slide.id} fragment only; no deck changes`);
    return;
  }
  const file = values.slides || loadLayout().slides;
  const original = readSlidesMarkdown(file);
  const result = applyFragment(original, fragment);
  writeSlidesMarkdown(file, result, original);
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
