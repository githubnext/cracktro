import { test } from "node:test";
import assert from "node:assert/strict";
import { moveSlides, slideSections, swapChapterIds } from "./reorder.mjs";

const slide = (id, extra = "") => `### ${id[0].toUpperCase()}${id.slice(1)} {#${id}}\n\n#### Summary\n\nAbout ${id}.${extra}\n\n#### Keywords\n\n${id}\n\n#### Captions\n\n- One ${id}.\n- Two ${id}.\n`;
const doc = ids => `# Slides\n\nPreamble.\n\n## Slides\n\n${ids.map(id => slide(id)).join("\n")}`;
const order = md => slideSections(md).sections.map(s => s.id);

test("moveSlides moves whole sections before the target and keeps the preamble", () => {
  const md = doc(["alpha", "beta", "gamma"]);
  const left = moveSlides(md, { ids: ["beta"], before: ["alpha"] });
  assert.deepEqual(order(left), ["beta", "alpha", "gamma"]);
  assert.ok(left.startsWith("# Slides\n\nPreamble.\n\n## Slides\n\n### Beta {#beta}\n"));
  assert.equal(moveSlides(left, { ids: ["beta"], before: ["alpha"] }).length, md.length);
});

test("moving the last section keeps a blank line between sections and the file ending", () => {
  const md = doc(["alpha", "beta"]).trimEnd();
  const out = moveSlides(md, { ids: ["beta"], before: ["alpha"] });
  assert.deepEqual(order(out), ["beta", "alpha"]);
  assert.match(out, /- Two beta\.\n\n### Alpha/);
  assert.ok(out.endsWith("- Two alpha."));
  const crlf = moveSlides(doc(["alpha", "beta"]).replace(/\n/g, "\r\n"), { ids: ["beta"], before: ["alpha"] });
  assert.ok(!/[^\r]\n/.test(crlf) && crlf.endsWith("\r\n"));
});

test("a column moves with its examples and fenced preamble headings are not sections", () => {
  const md = `# S\n\n\`\`\`\n### Not a slide {#ghost}\n\`\`\`\n\n${[slide("head"), slide("kid"), slide("next")].join("\n")}`;
  const out = moveSlides(md, { ids: ["next"], before: ["head", "kid"] });
  assert.deepEqual(order(out), ["next", "head", "kid"]);
  assert.ok(out.includes("### Not a slide {#ghost}"));
});

test("moveSlides rejects unknown, overlapping or malformed moves", () => {
  const md = doc(["alpha", "beta"]);
  assert.throws(() => moveSlides(md, { ids: ["nope"], before: ["alpha"] }), /no slide #nope/);
  assert.throws(() => moveSlides(md, { ids: ["alpha"], before: ["alpha"] }), /before itself/);
  assert.throws(() => moveSlides(md, { ids: [], before: ["alpha"] }), /non-empty/);
  assert.throws(() => moveSlides(md, { ids: [1], before: ["alpha"] }), /strings/);
});

test("swapChapterIds trades chapter-start ids only inside chapters arrays", () => {
  const src = `const BANDS = { f: { title: "[x]", chapters: [["one", "Start, here"], ["three", "Later"]] } };\nconst TOURS = { q: { slides: ["one", "two"] } };\n`;
  const out = swapChapterIds(src, "one", "two");
  assert.ok(out.includes(`chapters: [["two", "Start, here"], ["three", "Later"]]`));
  assert.ok(out.includes(`slides: ["one", "two"]`));
  assert.equal(swapChapterIds(out, "two", "three"), src.replace(`[["one", "Start, here"], ["three"`, `[["three", "Start, here"], ["two"`));
  assert.equal(swapChapterIds(src, "four", "five"), src);
});
