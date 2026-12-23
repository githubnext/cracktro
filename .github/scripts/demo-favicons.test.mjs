import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { test } from "node:test";

test("demo decks and their social previews link to a local SVG favicon", async () => {
  const root = new URL("../../", import.meta.url);
  const pages = [
    "demos/*/{index,og}.html",
    "skills/cracktro/*/examples/**/*.html",
    "skills/cracktro/brand-grid/reference/index.html",
    "skills/cracktro/engine/split-slide.browser.fixture.html",
    "skills/cracktro/sim/{lab,statistics}/index.html",
  ];
  for await (const path of glob(pages, { cwd: root })) {
    const page = new URL(path, root);
    const html = (await readFile(page, "utf8")).replace(/<!--[\s\S]*?-->/g, "");
    const href = html.match(/<link\b(?=[^>]*\srel="icon")[^>]*\shref="([^"]+\.svg)"/i)?.[1];
    assert.ok(href, `${path}: missing SVG favicon link`);
    const icon = new URL(href, page);
    assert.equal(icon.protocol, "file:", `${path}: favicon must be local`);
    assert.match(await readFile(icon, "utf8"), /^\s*<svg\b/, `${path}: favicon must be an SVG`);
  }
});
