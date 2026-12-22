import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deckBlocks, fingerprint, sourceOf } from "../story/rank.mjs";
import { parseSlides } from "../build/slides.js";
import { finish } from "./finish.mjs";

const command = fileURLToPath(new URL("./finish.mjs", import.meta.url));
const full = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };
const slides = `# Slides

## Slides

### A finding {#finding}

#### Summary

A finding.

#### Keywords

finding

#### Captions

- First turn.
- Second turn.
`;

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "cracktro-paper-finish-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const records = join(cwd, ".git", "records.json");
  const scores = join(cwd, ".git", "scores.json");
  const deck = `CracktroDeck.slide({\n  id: "finding",\n  title: "A finding",\n  render() { return null; }\n});\n`;
  writeFileSync(join(cwd, "slides.md"), slides);
  mkdirSync(join(cwd, "deck"), { recursive: true });
  writeFileSync(join(cwd, "deck", "deck.js"), deck);
  mkdirSync(join(cwd, ".github"), { recursive: true });
  writeFileSync(join(cwd, ".github", "cracktro.md"), `---\ndeck: deck\nslides: slides.md\n---\n`);
  execFileSync("git", ["init", "--quiet"], { cwd });
  execFileSync("git", ["add", "slides.md", "deck/deck.js", ".github/cracktro.md"], { cwd });
  execFileSync("git", [
    "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.test",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "--quiet", "-m", "fixture",
  ], { cwd });
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
  const slide = parseSlides(slides, "slides.md")[0];
  const record = {
    id: "finding",
    heading: slide.heading,
    kind: "slide",
    flags: [],
    animated: true,
    steps: 1,
    motion: { reduced: false, animationsOff: false, prefersReduced: false, source: "deck" },
    stepMotion: { changed: [], moving: [] },
    final: "steps",
    illustrative: true,
    notesIllustrative: true,
    summary: slide.summary ?? null,
    captions: slide.captions ?? [],
    visualization: slide.visualization ?? null,
  };
  record.fingerprint = fingerprint(record, sourceOf(deckBlocks(deck), null, record.id));
  writeFileSync(records, JSON.stringify([record]));
  writeFileSync(scores, JSON.stringify([{ id: "finding", fingerprint: record.fingerprint, scores: full }]));
  const run = (auditedRevision = revision) => spawnSync(process.execPath, [
    command, "--revision", auditedRevision, "--records", ".git/records.json", "--scores", ".git/scores.json", "--slides", "slides.md",
  ], { cwd, encoding: "utf8" });
  return { cwd, revision, run, scores, records, record, deck };
}

test("standalone paper finish blocks below and missing ranks, and passes a complete ranked deck", t => {
  const { revision, run, scores, records, record } = fixture(t);
  const report = () => JSON.parse(run().stdout.split("\n").findLast(Boolean));

  writeFileSync(scores, JSON.stringify([{
    id: "finding",
    fingerprint: record.fingerprint,
    scores: { thesis: 0, arc: 0, focus: 0, encoding: 0, evidence: 0, voice: 0, memorability: 0 },
    why: "The story is not yet communicated.",
  }]));
  let result = run();
  assert.equal(result.status, 1);
  assert.deepEqual(report().below, ["finding"]);

  writeFileSync(records, JSON.stringify([]));
  writeFileSync(scores, JSON.stringify([]));
  result = run();
  assert.equal(result.status, 1);
  assert.deepEqual(report().missing, ["finding"]);

  writeFileSync(records, JSON.stringify([record]));
  writeFileSync(scores, JSON.stringify([{ id: "finding", fingerprint: record.fingerprint, scores: full }]));
  writeFileSync(records, JSON.stringify([{ ...record, animated: false }]));
  result = run();
  assert.equal(result.status, 1);
  assert.equal(report().pass, false);
  assert.equal(report().liveness.pass, false);

  writeFileSync(records, JSON.stringify([record]));
  writeFileSync(scores, JSON.stringify([{ id: "finding", fingerprint: "0".repeat(12), scores: full }]));
  result = run();
  assert.equal(result.status, 1);
  assert.match(JSON.parse(result.stdout.split("\n").findLast(Boolean)).errors.join("\n"), /score fingerprint does not match/);

  writeFileSync(scores, JSON.stringify([{ id: "finding", fingerprint: record.fingerprint, scores: full }]));
  result = run();
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const passed = report();
  assert.equal(passed.revision, revision);
  assert.equal(passed.pass, true);
  assert.deepEqual(passed.below, []);
  assert.deepEqual(passed.missing, []);
});

test("standalone paper finish refuses stale and dirty revisions", t => {
  const { cwd, revision } = fixture(t);
  const stale = spawnSync(process.execPath, [
    command, "--revision", "0".repeat(40), "--records", "records.json", "--slides", "slides.md",
  ], { cwd, encoding: "utf8" });
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /does not match HEAD/);

  writeFileSync(join(cwd, "slides.md"), `${slides}\n`);
  const dirty = spawnSync(process.execPath, [
    command, "--revision", revision, "--records", "records.json", "--slides", "slides.md",
  ], { cwd, encoding: "utf8" });
  assert.equal(dirty.status, 1);
  assert.match(dirty.stderr, /working tree is not clean/);
});

test("standalone paper finish rejects evidence from before a committed slide change", t => {
  const { cwd, revision, records, scores, deck, run } = fixture(t);
  const changedDeck = deck.replace("A finding", "A changed finding");
  writeFileSync(join(cwd, "deck", "deck.js"), changedDeck);
  execFileSync("git", ["add", "deck/deck.js"], { cwd });
  execFileSync("git", [
    "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.test",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "--quiet", "-m", "change slide",
  ], { cwd });
  const nextRevision = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
  assert.notEqual(nextRevision, revision);
  const result = run(nextRevision);
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout.split("\n").findLast(Boolean));
  assert.equal(report.pass, false);
  assert.match(report.errors.join("\n"), /stale records: finding/);
  assert.equal(JSON.parse(readFileSync(scores, "utf8"))[0].fingerprint, JSON.parse(readFileSync(records, "utf8"))[0].fingerprint);
});

test("finish runs Rank and layout discovery in the requested checkout", async t => {
  const first = fixture(t);
  const second = fixture(t);
  const originalCwd = process.cwd();
  const output = [];
  const errors = [];
  const status = await finish({
    revision: second.revision,
    records: ".git/records.json",
    scores: ".git/scores.json",
    slides: "slides.md",
  }, {
    cwd: second.cwd,
    log: line => output.push(line),
    error: line => errors.push(line),
  });
  assert.equal(status, 0, errors.join("\n"));
  assert.equal(process.cwd(), originalCwd);
  assert.equal(JSON.parse(output[0]).revision, second.revision);
  assert.notEqual(first.cwd, second.cwd);
});

test("missing scores produce a blocked summary with the unscored slide id", t => {
  const { run, records, scores } = fixture(t);
  writeFileSync(scores, JSON.stringify([]));
  const result = run();
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout.split("\n").findLast(Boolean));
  assert.deepEqual(report.missing, ["finding"]);
  assert.match(report.errors.join("\n"), /unscored slides.*finding/);
  assert.equal(report.pass, false);
});
