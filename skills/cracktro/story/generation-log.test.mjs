import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { paperInputFingerprint } from "../paper/finish.mjs";
import { appendGenerationEvent, formatGenerationSummary, generationLogPath, summarizeGenerationLog } from "./generation-log.mjs";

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

test("journal summaries report milestones, remaining Rank work and the next action", t => {
  const { deck, log, run } = fixture(t);
  const revision = "c".repeat(40);
  for (const event of [
    { run, phase: "discovery", status: "passed" },
    { run, phase: "production", status: "passed", revision },
    { run, phase: "verification", status: "passed", revision },
    { run, phase: "rank", status: "incomplete", reason: "gate-miss", revision, round: 0,
      rank: { min: 74.2, median: 78.2, ranked: 4, targetCount: 1, targetRequired: 4, liveness: true,
        slides: [{ position: 1, score: 92.4, criteria: [] }, { position: 4, score: 74.2, criteria: ["finale", "target"] }] } },
  ]) appendGenerationEvent(deck, event);
  const lines = readFileSync(log, "utf8");
  writeFileSync(log, lines + lines.split("\n")[1] + "\n");
  const summary = summarizeGenerationLog(readFileSync(log, "utf8").trim().split("\n").map(line => JSON.parse(line)));
  assert.equal(summary.duplicates, 1);
  assert.deepEqual(summary.rank.failing, [{ position: 4, score: 74.2, criteria: ["finale", "target"] }]);
  assert.equal(summary.next, "refine round 1 of 3");
  const text = formatGenerationSummary(summary);
  assert.match(text, /^Run [0-9a-f]{8} · Baseline/);
  assert.match(text, /Rank: round 0 incomplete \(gate-miss\) · min 74\.2 · median 78\.2 · 85\+ 1\/4 required · liveness pass/);
  assert.match(text, /Remaining: #4 74\.2 \(finale, target\)/);
  assert.doesNotMatch(text, new RegExp(revision));
  const cli = fileURLToPath(new URL("./generation-log.mjs", import.meta.url));
  const json = JSON.parse(execFileSync(process.execPath, [cli, "summary", "--deck", deck, "--json"], { encoding: "utf8" }));
  assert.equal(json.run, run.slice(0, 8));
  assert.equal(json.phases.find(item => item.phase === "production").revision, revision.slice(0, 12));
});

test("journal summaries surface blockers, resumed rounds, stale revisions and missing evidence", () => {
  const run = randomUUID();
  const rows = [
    { run, phase: "verification", status: "blocked", reason: "missing-evidence" },
    { run, phase: "verification", status: "passed", revision: "d".repeat(40) },
    { run, phase: "rank", status: "incomplete", round: 0, revision: "e".repeat(40) },
    { run, phase: "rank", status: "started", round: 1, rank: { slides: [{ position: 2, approach: "targeted" }] } },
    { run: randomUUID(), phase: "rank", status: "blocked", round: 0, title: "private" },
  ];
  const summary = summarizeGenerationLog(rows, { run });
  assert.deepEqual(summary.blocked, []);
  assert.equal(summary.next, "review round 1, then record its verdict");
  assert.deepEqual(summary.rank.attempts, [{ position: 2, approach: "targeted" }]);
  assert.deepEqual(summary.warnings, ["rank verdict lacks scores", "rank verdict revision differs from the latest verification"]);
  const blocked = summarizeGenerationLog([{ run, phase: "integration", status: "blocked", reason: "check-failed" }]);
  assert.equal(blocked.next, "resolve blocker: Integration");
  assert.doesNotMatch(JSON.stringify(summarizeGenerationLog(rows)), /private/);
});
