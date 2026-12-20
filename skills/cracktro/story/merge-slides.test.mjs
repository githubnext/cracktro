import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chunks, mergeSlides } from "./merge-slides.mjs";
import { parseSlides, renderCaptions } from "../build/slides.js";

const slide = (id, caption, rank) => `### ${id.toUpperCase()} {#${id}}

#### Summary

${id} summary.

#### Keywords

${id}

#### Captions

- ${caption}
- ${id} closes.
${rank ? `
#### Rank

total: ${rank}
scores: thesis 2, arc 2, focus 2, encoding 2, evidence 2, voice 2, memorability 2
fingerprint: 000000000000
rubric: 1
ranked: 2026-01-01
` : ""}`;
const file = (...slides) => `# Talk slides\n\n\`\`\`markdown\n### Example {#example}\n\`\`\`\n\n${slides.join("\n")}`;
const captions = text => Object.values(JSON.parse(renderCaptions(parseSlides(text)).match(/= (.*);\n$/)[1]).scripts).flat();

const base = file(slide("a", "A one", 50), slide("b", "B one", 60), slide("c", "C one"));

test("chunks keep the preamble's fenced example and split each slide's Rank", () => {
  const { preamble, slides } = chunks(base);
  assert.match(preamble, /### Example \{#example\}/);
  assert.deepEqual([...slides.keys()], ["a", "b", "c"]);
  assert.match(slides.get("a").rank, /^#### Rank\n\ntotal: 50/);
  assert.equal(slides.get("c").rank, "");
});

test("child caption edits win and drop their stale Rank; the coordinator's ranks stay elsewhere", () => {
  const ours = file(slide("a", "A one", 70), slide("b", "B one", 60), slide("c", "C one", 40));
  const theirs = file(slide("a", "A two", 50), slide("b", "B one", 60), slide("c", "C one"));
  const { text, conflicts, stale } = mergeSlides({ base, ours, theirs });
  assert.deepEqual(conflicts, []);
  assert.deepEqual(stale, ["a"]);
  const slides = parseSlides(text);
  assert.deepEqual(slides.map(s => [s.id, s.captions[0], s.rank?.total ?? null]), [["a", "A two", null], ["b", "B one", 60], ["c", "C one", 40]]);
  assert.match(text, /^# Talk slides\n/);
});

test("--changed drops the Rank of slides whose code changed without a slides.md edit", () => {
  const { text, stale } = mergeSlides({ base, ours: base, theirs: base, changed: ["b"] });
  assert.deepEqual(stale, ["b"]);
  assert.equal(parseSlides(text).find(s => s.id === "b").rank, undefined);
});

test("only single-slide merges may defer cross-file prerequisites", () => {
  const quiz = slide("quiz", "Quiz") + "#### Learning\nrequires:\n  - basics\n";
  const input = { base: quiz, ours: quiz, theirs: quiz };
  assert.match(mergeSlides(input).conflicts[0], /unknown competency/);
  assert.deepEqual(mergeSlides({ ...input, fragment: true }).conflicts, []);
  assert.match(mergeSlides({ base, ours: base, theirs: base, fragment: true }).conflicts[0], /exactly one slide/);
});

test("real conflicts are reported, never guessed", () => {
  const edit = (a, b) => file(slide("a", a, 50), slide("b", b, 60), slide("c", "C one"));
  assert.deepEqual(mergeSlides({ base, ours: edit("A ours", "B one"), theirs: edit("A theirs", "B one") }).conflicts, ["#a: both sides changed its fields"]);
  const reordered = file(slide("b", "B one", 60), slide("a", "A one", 50), slide("c", "C one"));
  const dropped = file(slide("a", "A one", 50), slide("b", "B one", 60));
  assert.deepEqual(mergeSlides({ base, ours: reordered, theirs: dropped }).conflicts, ["both sides added, removed or reordered slides differently"]);
  assert.deepEqual(mergeSlides({ base, ours: dropped, theirs: file(slide("a", "A one", 50), slide("b", "B one", 60), slide("c", "C two")) }).conflicts,
    ["#c: removed on one side and changed on the other"]);
  const added = file(slide("a", "A one", 50), slide("b", "B one", 60), slide("c", "C one"), slide("d", "D one"));
  assert.deepEqual(mergeSlides({ base, ours: base, theirs: added }).conflicts, []);
});

test("git recipe: two children's caption edits and a coordinator Rank store all survive, captions regenerate", () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-merge-"));
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "init.defaultBranch=main", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: dir, encoding: "utf8" });
  const commit = (text, msg) => {
    writeFileSync(join(dir, "slides.md"), text);
    writeFileSync(join(dir, "captions.js"), renderCaptions(parseSlides(text)));
    git("add", "-A");
    git("commit", "-qm", msg);
  };
  try {
    git("init", "-q");
    commit(base, "base");
    git("branch", "child-a");
    git("branch", "child-b");
    git("checkout", "-q", "child-a");
    commit(file(slide("a", "A child", 50), slide("b", "B one", 60), slide("c", "C one")), "child a captions");
    git("checkout", "-q", "child-b");
    commit(file(slide("a", "A one", 50), slide("b", "B child", 60), slide("c", "C one")), "child b captions");
    git("checkout", "-q", "main");
    git("merge", "-q", "--no-edit", "child-a");
    commit(file(slide("a", "A child", 50), slide("b", "B one", 90), slide("c", "C one", 40)), "store ranks");
    // the generated one-line captions.js conflicts; slides.md is merged from its three sides either way
    const merge = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.hooksPath=/dev/null", "merge", "--no-edit", "child-b"], { cwd: dir, encoding: "utf8" });
    assert.notEqual(merge.status, 0, merge.stdout + merge.stderr);
    const mergeBase = git("merge-base", "HEAD", "MERGE_HEAD").trim();
    for (const [rev, name] of [[mergeBase, "base"], ["HEAD", "ours"], ["MERGE_HEAD", "theirs"]]) writeFileSync(join(dir, `${name}.md`), git("show", `${rev}:slides.md`));
    const tool = fileURLToPath(new URL("./merge-slides.mjs", import.meta.url));
    const run = spawnSync(process.execPath, [tool, "--base", "base.md", "--ours", "ours.md", "--theirs", "theirs.md", "--out", "slides.md"], { cwd: dir, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stderr, /Rank dropped for child-changed slides: b/);
    const merged = readFileSync(join(dir, "slides.md"), "utf8");
    writeFileSync(join(dir, "captions.js"), renderCaptions(parseSlides(merged)));
    assert.deepEqual(captions(merged), ["A child", "a closes.", "B child", "b closes.", "C one", "c closes."]);
    assert.deepEqual(parseSlides(merged).map(s => s.rank?.total ?? null), [50, null, 40]);
    assert.match(readFileSync(join(dir, "captions.js"), "utf8"), /"A child".*"B child"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
