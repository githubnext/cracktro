import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { summarizeRanks } from "../build/rank.js";
import { paperInputFingerprint } from "../paper/finish.mjs";
import { appendGenerationEvent, generationLogPath, rankVerdict } from "./generation-log.mjs";
import { liveness } from "./rank.mjs";

function fixture(t) {
  const deck = mkdtempSync(join(tmpdir(), "cracktro-generation-"));
  t.after(() => rmSync(deck, { recursive: true, force: true }));
  return { deck, log: join(deck, generationLogPath), run: randomUUID() };
}

test("phase transactions append without changing the audited paper inputs", t => {
  const { deck, log, run } = fixture(t);
  const slides = join(deck, "slides.md");
  writeFileSync(slides, "deck");
  const fingerprint = paperInputFingerprint(deck);
  const discovery = { run, phase: "discovery", status: "passed" };
  const verify = { run, phase: "verification", status: "blocked", reason: "missing-evidence" };
  const cli = fileURLToPath(new URL("./generation-log.mjs", import.meta.url));
  execFileSync(process.execPath, [cli, "--deck", deck], { input: JSON.stringify(discovery) });
  appendGenerationEvent(deck, verify);
  assert.deepEqual(readFileSync(log, "utf8").trimEnd().split("\n").map(line => JSON.parse(line)),
    [{ version: 1, ...discovery }, { version: 1, ...verify }]);
  assert.equal(paperInputFingerprint(deck), fingerprint);
  writeFileSync(slides, "revised deck");
  assert.notEqual(paperInputFingerprint(deck), fingerprint);
});

test("private payloads are rejected before anything is appended", t => {
  const { deck, log, run } = fixture(t);
  const event = { run, phase: "rank", round: 0, status: "incomplete" };
  for (const extra of [
    { reason: "private reviewer transcript" },
    { path: "/Users/alex/captures" },
    { rank: { slides: [{ position: 1, title: "private slide title" }] } },
    { rank: { slides: [{ position: 1, criteria: ["person@example.org"] }] } },
  ]) {
    assert.throws(() => appendGenerationEvent(deck, { ...event, ...extra }), /Invalid generation event/);
  }
  assert.throws(() => readFileSync(log), { code: "ENOENT" });
});

test("the rank budget survives phase changes and new revisions", t => {
  const { deck, log, run } = fixture(t);
  const record = (round, status, extra = {}) => appendGenerationEvent(deck, { run, phase: "rank", round, status, ...extra });
  assert.throws(() => record(1, "started"), /require a baseline/);
  record(0, "incomplete", { rank: { min: 78, ranked: 1, slides: [{ position: 1, score: 78, criteria: ["finale"] }] } });
  for (let round = 1; round <= 3; round++) {
    record(round, "started", { rank: { slides: [{ position: 1, approach: "targeted" }] } });
    assert.throws(() => record(round + 1, "started"), /Rank events|Invalid generation event/);
    appendGenerationEvent(deck, { run, phase: "integration", status: "passed" });
    record(round, "incomplete", { revision: String(round).repeat(40),
      rank: { slides: [{ position: 1, score: 78 + round, criteria: ["finale"] }] },
      reason: round === 3 ? "budget-exhausted" : "gate-miss" });
  }
  const before = readFileSync(log, "utf8");
  assert.throws(() => record(0, "incomplete"), /without retrying a stopped run/);
  assert.throws(() => record(4, "started"), /Invalid generation event/);
  assert.equal(readFileSync(log, "utf8"), before);
});

test("a stall requires a concept reset and a stalled reset cannot be retried", t => {
  const { deck, log, run } = fixture(t);
  const record = (round, status, ...slides) =>
    appendGenerationEvent(deck, { run, phase: "rank", round, status, rank: { slides } });
  const result = (position, score, ...criteria) => ({ slot: 1, position, score, criteria });
  const attempt = (position, approach) => ({ slot: 1, position, approach });
  record(0, "incomplete", result(1, 86, "finale"), { position: 2, score: 75, criteria: ["target"] });
  record(1, "started", attempt(1, "targeted"));
  assert.throws(() => record(1, "incomplete"), /needs a current score and criteria/);
  record(1, "incomplete", result(3, 84, "finale"));
  const before = readFileSync(log, "utf8");
  assert.throws(() => record(2, "started", attempt(3, "remake")), /must be a concept reset/);
  assert.equal(readFileSync(log, "utf8"), before);
  record(2, "started", attempt(3, "concept-reset"));
  // The redesign improves on the last round, but not on the best reviewed score.
  record(2, "incomplete", result(3, 86, "finale"));
  assert.throws(() => record(3, "started", attempt(3, "concept-reset")), /stalled after a concept reset/);
  record(3, "started", { position: 2, approach: "targeted" });
  record(3, "blocked", { position: 2, criteria: ["missing"] });
});

test("a higher total does not hide an unchanged qualitative failure", t => {
  const { deck, run } = fixture(t);
  const record = (round, status, item) =>
    appendGenerationEvent(deck, { run, phase: "rank", round, status, rank: { slides: [{ position: 1, ...item }] } });
  record(0, "incomplete", { score: 78, criteria: ["boringness"] });
  record(1, "started", { approach: "remake" });
  record(1, "incomplete", { score: 88, criteria: ["boringness"] });
  assert.throws(() => record(2, "started", { approach: "targeted" }), /must be a concept reset/);
  record(2, "started", { approach: "concept-reset" });
  record(2, "passed", { score: 91, criteria: [] });
  assert.throws(() => record(3, "started", { approach: "concept-reset" }), /without retrying a stopped run/);
});

test("Rank journal distinguishes permitted stills and below-target scores from blocking misses", () => {
  const rows = [90, 78, 85, 85, 90].map((total, i) => ({
    id: `s${i}`, total, kind: "slide", animated: i !== 1 && i !== 2,
  }));
  const verdict = ids => rankVerdict({
    run: randomUUID(), round: 0, slides: rows, ranked: rows, ids,
    summary: { ...summarizeRanks(rows), missing: [], liveness: liveness(rows, rows) },
  });
  const accepted = verdict();
  assert.equal(accepted.status, "passed");
  assert.ok(accepted.rank.slides.every(item => !item.criteria.length));

  rows[3].total = 84;
  const belowShare = verdict();
  assert.equal(belowShare.status, "incomplete");
  assert.deepEqual(belowShare.rank.slides[1].criteria, ["target"]);
  rows[3].total = 85;
  rows[3].animated = false;
  const quiet = verdict();
  assert.equal(quiet.status, "incomplete");
  assert.deepEqual(quiet.rank.slides[1].criteria, ["liveness"]);

  rows[3].animated = true;
  rows[4].total = 89;
  assert.deepEqual(verdict().rank.slides[4].criteria, ["finale"]);
  assert.equal(verdict(["s0"]).status, "incomplete", "attempted IDs cannot hide a failing finale");
});

test("Rank verdicts are derived from rank.mjs summary output and the slide order", t => {
  const { deck, log, run } = fixture(t);
  const cli = fileURLToPath(new URL("./generation-log.mjs", import.meta.url));
  const slides = fileURLToPath(new URL("../build/fixtures/visual-slides.md", import.meta.url));
  assert.match(execFileSync(process.execPath, [cli, "--help"], { encoding: "utf8" }), /--rank-verdict/);
  const summary = file => {
    const path = join(deck, file);
    return (value, rows) => {
      writeFileSync(`${path}.summary`, `story ranks\n${JSON.stringify(value)}\n`);
      writeFileSync(`${path}.rows`, JSON.stringify(rows));
      return ["--summary", `${path}.summary`, "--ranked", `${path}.rows`];
    };
  };
  const verdict = (round, files, ...extra) => execFileSync(process.execPath,
    [cli, "--deck", deck, "--slides", slides, "--rank-verdict", "--run", run, "--round", String(round), ...files, ...extra],
    { encoding: "utf8" });
  const base = { min: 72, median: 88, ranked: 3, targetCount: 1, targetRequired: 3, distributionPass: false,
    below: [], belowTarget: ["queue-growth", "closing-notes"], boringnessFailures: ["queue-growth"], missing: [],
    liveness: { pass: false, chartFailures: [{ id: "queue-growth", reason: "no chart" }], longestQuiet: [] } };
  const rows = [{ id: "title-card", total: 90 }, { id: "queue-growth", total: 72 }, { id: "closing-notes", total: 84 }];
  verdict(0, summary("baseline")(base, rows));
  const [baseline] = readFileSync(log, "utf8").trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(baseline.rank.slides, [
    { position: 1, score: 90, criteria: [] },
    { position: 3, score: 72, criteria: ["target", "boringness", "liveness"] },
    { position: 10, score: 84, criteria: ["target", "finale"] },
  ]);
  assert.equal(baseline.status, "incomplete");
  assert.equal(baseline.reason, "gate-miss");
  appendGenerationEvent(deck, { run, phase: "rank", round: 1, status: "started",
    rank: { slides: [{ position: 3, approach: "concept-reset" }, { position: 10, approach: "targeted" }] } });
  const passed = { ...base, min: 90, targetCount: 3, distributionPass: true, belowTarget: [], boringnessFailures: [],
    liveness: { pass: true, chartFailures: [], longestQuiet: [] } };
  // A slot equal to the current position is omitted.
  const dry = JSON.parse(verdict(1, summary("round1")(passed, [{ id: "queue-growth", total: 91 }, { id: "closing-notes", total: 93 }]),
    "--ids", "queue-growth,closing-notes", "--slot", "queue-growth=3", "--dry-run"));
  assert.deepEqual(dry.rank.slides, [{ position: 3, score: 91, criteria: [] }, { position: 10, score: 93, criteria: [] }]);
  assert.equal(dry.status, "passed");
  assert.deepEqual(rankVerdict({ run, round: 1, summary: passed, ranked: [{ id: "closing-notes", total: 93 }],
    slides: [{ id: "a" }, { id: "queue-growth" }, { id: "closing-notes" }], ids: ["queue-growth", "closing-notes"],
    slots: { "queue-growth": 3 } }).rank.slides,
  [{ position: 2, slot: 3, criteria: ["missing"] }, { position: 3, score: 93, criteria: [] }]);
  verdict(1, summary("round1")(passed, [{ id: "queue-growth", total: 91 }, { id: "closing-notes", total: 93 }]),
    "--ids", "queue-growth,closing-notes");
  assert.equal(JSON.parse(readFileSync(log, "utf8").trim().split("\n").at(-1)).status, "passed");
});
