import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { signals } from "../story/rank.mjs";
import { parseSlides } from "../build/slides.js";
import { finish, paperInputFingerprint } from "./finish.mjs";

const command = fileURLToPath(new URL("./finish.mjs", import.meta.url));
const full = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };
const slide = (id, heading, summary) => `### ${heading} {#${id}}

#### Summary

${summary}

#### Keywords

finding

#### Captions

- First turn.
- Second turn.
`;
const slides = `# Slides

## Slides

${slide("title", "Welcome", "Welcome to the deck.")}${slide("finding", "A finding", "A finding.")}`;
const extractRecord = (id, heading) => ({
  id,
  heading,
  group: "Finding",
  steps: 1,
  animated: true,
  stepMotion: { changed: [], moving: [] },
  simulation: false,
  evidence: false,
  words: { first: 2, last: 2 },
  marks: { svg: 1, canvas: 0, img: 0, code: 0, list: 0 },
  numbers: [],
  text: { first: "First frame.", last: "The marker moves." },
  final: "steps",
  motion: { reduced: false, animationsOff: false, prefersReduced: false, source: "deck" },
});

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "cracktro-paper-finish-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const records = join(cwd, ".git", "records.json");
  const scores = join(cwd, ".git", "scores.json");
  const extract = join(cwd, ".git", "extract.json");
  const deck = `CracktroDeck.slide({\n  id: "title",\n  title: "Welcome",\n  render() { return null; }\n});\nCracktroDeck.slide({\n  id: "finding",\n  title: "A finding",\n  render() { return null; }\n});\n`;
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
  const extracts = [extractRecord("title", "Welcome"), extractRecord("finding", "A finding")];
  writeFileSync(extract, JSON.stringify(extracts));
  const parsedSlides = parseSlides(slides, "slides.md");
  const rankedRecords = signals(extracts, parsedSlides, deck).records;
  const record = rankedRecords.find(item => item.id === "finding");
  writeFileSync(records, JSON.stringify(rankedRecords));
  writeFileSync(scores, JSON.stringify(rankedRecords.map(item => ({
    id: item.id, fingerprint: item.fingerprint, scores: full,
  }))));
  const run = (auditedRevision = revision) => spawnSync(process.execPath, [
    command, "--revision", auditedRevision, "--extract", ".git/extract.json", "--records", ".git/records.json",
    "--scores", ".git/scores.json", "--slides", "slides.md", "--author", "@deck-author",
    "--reviewers", "@reviewer-one,@reviewer-two",
  ], { cwd, encoding: "utf8" });
  return { cwd, revision, run, scores, records, record, deck, rankedRecords };
}

test("standalone paper finish blocks below and missing ranks, and passes a complete ranked deck", t => {
  const { revision, run, scores, records, record, rankedRecords } = fixture(t);
  const report = () => JSON.parse(run().stdout.split("\n").findLast(Boolean));

  writeFileSync(scores, JSON.stringify(rankedRecords.map(item => item.id === "finding" ? {
    id: item.id,
    fingerprint: item.fingerprint,
    scores: { thesis: 0, arc: 0, focus: 0, encoding: 0, evidence: 0, voice: 0, memorability: 0 },
    why: "The story is not yet communicated.",
  } : { id: item.id, fingerprint: item.fingerprint, scores: full })));
  let result = run();
  assert.equal(result.status, 1);
  assert.deepEqual(report().below, ["finding"]);

  writeFileSync(records, JSON.stringify(rankedRecords));
  writeFileSync(scores, JSON.stringify(rankedRecords.filter(item => item.id !== "finding").map(item => ({
    id: item.id, fingerprint: item.fingerprint, scores: full,
  }))));
  result = run();
  assert.equal(result.status, 1);
  assert.deepEqual(report().missing, ["finding"]);
  assert.match(report().errors.join("\n"), /unscored slides.*finding/);
  assert.deepEqual(report().finale, { id: "finding", score: null });
  assert.match(report().errors.join("\n"), /finale finding has no current Rank/);

  writeFileSync(records, JSON.stringify(rankedRecords));
  writeFileSync(scores, JSON.stringify(rankedRecords.map(item => ({
    id: item.id, fingerprint: "0".repeat(12), scores: full,
  }))));
  result = run();
  assert.equal(result.status, 1);
  assert.match(JSON.parse(result.stdout.split("\n").findLast(Boolean)).errors.join("\n"), /score fingerprint does not match/);

  writeFileSync(scores, JSON.stringify(rankedRecords.map(item => ({
    id: item.id, fingerprint: item.fingerprint, scores: full,
  }))));
  result = run();
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const passed = report();
  assert.equal(passed.revision, revision);
  assert.equal(passed.author, "@deck-author");
  assert.deepEqual(passed.reviewers, ["@reviewer-one", "@reviewer-two"]);
  assert.equal(passed.pass, true);
  assert.deepEqual(passed.finale, { id: "finding", score: 100 });
  assert.deepEqual(passed.below, []);
  assert.deepEqual(passed.missing, []);
});

test("standalone paper finish enforces the 90-point floor on the actual last slide", t => {
  const { run, scores, rankedRecords } = fixture(t);
  const withFinaleScore = finaleScores => rankedRecords.map(item => ({
    id: item.id,
    fingerprint: item.fingerprint,
    scores: item.id === "finding" ? finaleScores : full,
    ...(item.id === "finding" && finaleScores.thesis === 1 ? { why: "The story needs a stronger thesis." } : {}),
  }));
  const report = () => JSON.parse(run().stdout.split("\n").findLast(Boolean));

  writeFileSync(scores, JSON.stringify(withFinaleScore({
    thesis: 1, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3,
  })));
  let result = run();
  assert.equal(result.status, 1);
  assert.deepEqual(report().finale, { id: "finding", score: 87.9 }, JSON.stringify(report()));
  assert.match(report().errors.join("\n"), /finale finding Rank 87\.9\/100 is below 90\/100/);
  assert.equal(report().pass, false);

  writeFileSync(scores, JSON.stringify(withFinaleScore({
    thesis: 2, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 2, memorability: 3,
  })));
  result = run();
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.deepEqual(report().finale, { id: "finding", score: 90.9 });
  assert.equal(report().pass, true);
});

test("standalone paper finish refuses stale and dirty revisions", t => {
  const { cwd, revision } = fixture(t);
  const stale = spawnSync(process.execPath, [
    command, "--revision", "0".repeat(40), "--extract", ".git/extract.json", "--records", ".git/records.json",
    "--slides", "slides.md", "--author", "@deck-author", "--reviewers", "@reviewer-one,@reviewer-two",
  ], { cwd, encoding: "utf8" });
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /does not match HEAD/);

  writeFileSync(join(cwd, "slides.md"), `${slides}\n`);
  const dirty = spawnSync(process.execPath, [
    command, "--revision", revision, "--extract", ".git/extract.json", "--records", ".git/records.json",
    "--slides", "slides.md", "--author", "@deck-author", "--reviewers", "@reviewer-one,@reviewer-two",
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
  assert.deepEqual(report.finale, { id: "finding", score: null });
  assert.match(report.errors.join("\n"), /finale finding has no current Rank/);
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
    extract: ".git/extract.json",
    records: ".git/records.json",
    scores: ".git/scores.json",
    slides: "slides.md",
    author: "@deck-author",
    reviewers: "@reviewer-one,@reviewer-two",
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

test("paper finish writes input-bound evidence without fingerprinting the evidence file", async t => {
  const { cwd, revision } = fixture(t);
  const fingerprint = paperInputFingerprint(cwd);
  const reportPath = join(cwd, ".github", "paper-finish.json");
  const status = await finish({
    revision,
    extract: ".git/extract.json",
    records: ".git/records.json",
    scores: ".git/scores.json",
    slides: "slides.md",
    author: "@deck-author",
    reviewers: "@reviewer-one,@reviewer-two",
    inputs: ".",
    "report-out": ".github/paper-finish.json",
  }, { cwd, log: () => {}, error: () => {} });
  assert.equal(status, 0);
  const report = JSON.parse(readFileSync(reportPath, "utf8"));
  assert.equal(report.inputFingerprint, fingerprint);
  assert.equal(paperInputFingerprint(cwd), fingerprint);
});

test("missing scores produce a blocked summary with the unscored slide id", t => {
  const { run, records, scores, rankedRecords } = fixture(t);
  writeFileSync(scores, JSON.stringify(rankedRecords.filter(item => item.id !== "finding").map(item => ({
    id: item.id, fingerprint: item.fingerprint, scores: full,
  }))));
  const result = run();
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout.split("\n").findLast(Boolean));
  assert.deepEqual(report.missing, ["finding"]);
  assert.match(report.errors.join("\n"), /unscored slides.*finding/);
  assert.equal(report.pass, false);
});
