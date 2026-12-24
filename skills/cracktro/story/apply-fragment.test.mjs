import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSlides, parseSlides, splitSlidesFile } from "../build/slides.js";
import { applyFragment } from "./apply-fragment.mjs";

const cli = fileURLToPath(new URL("./apply-fragment.mjs", import.meta.url));
const check = fileURLToPath(new URL("./check.mjs", import.meta.url));
const slide = (id, caption) => `### ${id.toUpperCase()} {#${id}}

#### Summary

${id} summary.

#### Keywords

${id}

#### Captions

- ${caption}
- ${id} closes.
`;
const rank = `
#### Rank

total: 90
scores: thesis 2, arc 2, focus 2, encoding 2, evidence 2, voice 2, memorability 2
fingerprint: 000000000000
rubric: 1
ranked: 2026-01-01
`;

test("shared producers can check their own Reading and id without a deck or sibling fragments", t => {
  const cwd = mkdtempSync(join(tmpdir(), "check-fragment-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (id, reading) => {
    writeFileSync(join(cwd, "draft.md"), slide("intro", "Hello") + `#### Reading\n${reading}\n`);
    return spawnSync(process.execPath, [cli, "--fragment", "draft.md", "--check-id", id], { cwd, encoding: "utf8" });
  };
  assert.match(run("intro", "plain text").stderr, /JSON array/);
  assert.match(run("other", "deck").stderr, /Expected #other/);
  assert.equal(run("intro", '[{"type":"text","text":"Hello"}]').status, 0);
});

test("fragment prerequisites are checked against the assembled deck", () => {
  const intro = slide("intro", "Intro") + "#### Learning\nteaches:\n  - basics\n";
  const quiz = slide("quiz", "Quiz") + "#### Learning\nrequires:\n  - basics\n";
  assert.equal(parseSlides(applyFragment(intro, quiz))[1].id, "quiz");
  assert.throws(() => applyFragment(intro, quiz.replace("basics", "missing")), /unknown competency/);
});

test("split decks apply a replacement and append a new linked slide", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-fragments-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "slides.md");
  writeFileSync(file, slide("a", "Original") + rank);
  splitSlidesFile(file);
  for (const id of ["a", "b"]) {
    writeFileSync(join(root, "fragment.md"), slide(id, `Updated ${id}`));
    const run = spawnSync(process.execPath, [cli, "--slides", file, "--fragment", "fragment.md"], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
  }
  assert.deepEqual(loadSlides(file).map(s => s.captions[0]), ["Updated a", "Updated b"]);
  assert.doesNotMatch(readFileSync(join(root, "slides/a.md"), "utf8"), /#### Rank/);
  assert.match(readFileSync(file, "utf8"), /- \[b\]\(slides\/b.md\)/);
});

test("apply two fragments in either order without changing the third section, and pass story check", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-fragments-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  mkdirSync(join(root, "talk"));
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: talk\nslides: talk/slides.md\n---\n");
  const file = join(root, "talk", "slides.md");
  const untouched = slide("c", "C original").replace(/\n/g, "\r\n") + "\r\n";
  const original = `# Talk\r\n\r\n\`\`\`markdown\r\n### Example {#example}\r\n\`\`\`\r\n\r\n` +
    (slide("a", "A original") + rank + "\n" + slide("b", "B original") + "\n").replace(/\n/g, "\r\n") + untouched;
  for (const id of ["a", "b"]) writeFileSync(join(root, `${id}.md`), slide(id, `${id.toUpperCase()} updated`));

  const results = [];
  for (const order of [["a", "b"], ["b", "a"]]) {
    writeFileSync(file, original);
    for (const id of order) {
      const run = spawnSync(process.execPath, [cli, "--fragment", `${id}.md`], { cwd: root, encoding: "utf8" });
      assert.equal(run.status, 0, run.stderr);
    }
    const result = readFileSync(file, "utf8");
    results.push(result);
    assert.ok(result.endsWith(untouched));
    assert.deepEqual(parseSlides(result).map(s => [s.id, s.captions[0], s.rank?.total ?? null]), [
      ["a", "A updated", null], ["b", "B updated", null], ["c", "C original", null],
    ]);
    const validation = spawnSync(process.execPath, [check, "--slides", file, "--no-rank"], { cwd: root, encoding: "utf8" });
    assert.equal(validation.status, 0, validation.stdout + validation.stderr);
  }
  assert.equal(results[0], results[1]);
});

test("append a new slide without changing existing bytes", () => {
  const original = `# Talk\n\n${slide("a", "A original")}`;
  const result = applyFragment(original, slide("b", "B new"));
  assert.ok(result.startsWith(original));
  assert.deepEqual(parseSlides(result).map(s => s.id), ["a", "b"]);
});

test("replacing adjacent slides preserves the middle section and separators byte-for-byte", () => {
  const middle = slide("b", "B original").replace(/\n/g, "\r\n") + "\r\n \t\r\n";
  const original = `# Talk\n\n${slide("a", "A original")}\n${middle}${slide("c", "C original")}`;
  const updated = applyFragment(applyFragment(original, slide("a", "A updated")), slide("c", "C updated"));
  assert.ok(updated.includes(middle));
  assert.deepEqual(parseSlides(updated).map(s => s.captions[0]), ["A updated", "B original", "C updated"]);
});

test("reject invalid, multiple, preambled, ranked, or conflicting fragments without writing", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-fragment-errors-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "slides.md");
  const fragment = join(root, "fragment.md");
  const original = slide("a", "A original") + "\n" + slide("b", "B original");
  writeFileSync(file, original);
  for (const invalid of [
    "not a slide",
    slide("a", "A") + "\n" + slide("b", "B"),
    "# Extra text\n\n" + slide("a", "A"),
    slide("a", "A") + rank,
    slide("c", "C").replace("### C", "### B"),
  ]) {
    writeFileSync(fragment, invalid);
    const run = spawnSync(process.execPath, [cli, "--fragment", fragment, "--slides", file], { cwd: root, encoding: "utf8" });
    assert.notEqual(run.status, 0, invalid);
    assert.equal(readFileSync(file, "utf8"), original);
  }
});
