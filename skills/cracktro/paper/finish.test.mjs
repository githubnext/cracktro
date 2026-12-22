import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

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
  const scratch = mkdtempSync(join(tmpdir(), "cracktro-paper-rank-"));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  const scores = join(scratch, "scores.json");
  const records = join(scratch, "records.json");
  const record = {
    id: "finding",
    kind: "slide",
    flags: [],
    animated: true,
    steps: 1,
    motion: { reduced: false, animationsOff: false, prefersReduced: false, source: "deck" },
    stepMotion: { changed: [], moving: [] },
    final: "steps",
  };
  writeFileSync(join(cwd, "slides.md"), slides);
  writeFileSync(records, JSON.stringify([record]));
  writeFileSync(scores, JSON.stringify([{ id: "finding", scores: full }]));
  execFileSync("git", ["init", "--quiet"], { cwd });
  execFileSync("git", ["add", "slides.md"], { cwd });
  execFileSync("git", [
    "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.test",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "--quiet", "-m", "fixture",
  ], { cwd });
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
  const run = () => spawnSync(process.execPath, [
    command, "--revision", revision, "--records", records, "--scores", scores, "--slides", "slides.md",
  ], { cwd, encoding: "utf8" });
  return { cwd, revision, run, scores, records, record };
}

test("standalone paper finish blocks below and missing ranks, and passes a complete ranked deck", t => {
  const { revision, run, scores, records, record } = fixture(t);
  const report = () => JSON.parse(run().stdout.split("\n")[0]);

  writeFileSync(scores, JSON.stringify([{
    id: "finding",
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
  writeFileSync(scores, JSON.stringify([{ id: "finding", scores: full }]));
  writeFileSync(records, JSON.stringify([{ ...record, animated: false }]));
  result = run();
  assert.equal(result.status, 1);
  assert.equal(report().pass, false);
  assert.equal(report().liveness.pass, false);

  writeFileSync(records, JSON.stringify([record]));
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
