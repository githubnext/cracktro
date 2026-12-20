#!/usr/bin/env node
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { loadLayout } from "./build/layout.js";
import { splitSlidesFile } from "./build/slides.js";

try {
  const { values } = parseArgs({ options: { slides: { type: "string" }, help: { type: "boolean" } } });
  if (values.help) {
    console.log("Usage: node split-slides.mjs [--slides FILE]\nSplit the configured slide list into an ordered index and slides/<id>.md files.");
  } else {
    const file = values.slides ? resolve(values.slides) : loadLayout().slides;
    splitSlidesFile(file);
    console.log(`split-slides: ${file} indexes slides/<id>.md`);
  }
} catch (error) {
  console.error(`split-slides: ${error.message}`);
  process.exitCode = 1;
}
