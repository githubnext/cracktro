import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { paperInputFingerprint } from "../paper/finish.mjs";
import { appendGenerationEvent, generationLogPath } from "./generation-log.mjs";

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
    record(round, "started", { rank: { slides: [{ position: 1, approach: "concept-reset" }] } });
    assert.throws(() => record(round + 1, "started"), /Rank events|Invalid generation event/);
    appendGenerationEvent(deck, { run, phase: "integration", status: "passed" });
    record(round, "incomplete", { revision: String(round).repeat(40),
      reason: round === 3 ? "budget-exhausted" : "gate-miss" });
  }
  const before = readFileSync(log, "utf8");
  assert.throws(() => record(0, "incomplete"), /without retrying a stopped run/);
  assert.throws(() => record(4, "started"), /Invalid generation event/);
  assert.equal(readFileSync(log, "utf8"), before);
});
