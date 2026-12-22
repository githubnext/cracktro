import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { preflightCheckout, validateExpectedRevision } from "./preflight.mjs";

function git(root, args) {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
}

function commit(root, name) {
  writeFileSync(join(root, "fixture.txt"), name);
  git(root, ["add", "fixture.txt"]);
  git(root, [
    "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.test",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "--quiet", "-m", name,
  ]);
  return git(root, ["rev-parse", "HEAD"]);
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "cracktro-preflight-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, ["init", "--quiet"]);
  const first = commit(root, "first");
  const second = commit(root, "second");
  return { root, first, second };
}

test("reports match, behind, dirty, missing and diverged checkout states", t => {
  const f = fixture(t);
  assert.equal(preflightCheckout(f.second, { root: f.root }).status, "match");

  git(f.root, ["reset", "--quiet", "--hard", f.first]);
  assert.equal(preflightCheckout(f.second, { root: f.root }).status, "behind");

  writeFileSync(join(f.root, "fixture.txt"), "local work");
  assert.equal(preflightCheckout(f.second, { root: f.root }).status, "dirty");
  git(f.root, ["reset", "--quiet", "--hard", f.first]);

  assert.equal(preflightCheckout("0".repeat(40), { root: f.root }).status, "missing");

  git(f.root, ["switch", "--quiet", "--detach", f.first]);
  git(f.root, [
    "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.test",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "--quiet", "--allow-empty", "-m", "diverged",
  ]);
  assert.equal(preflightCheckout(f.second, { root: f.root }).status, "diverged");
});

test("authorized ff-only repairs clean behind state and rechecks exact HEAD", t => {
  const f = fixture(t);
  git(f.root, ["reset", "--quiet", "--hard", f.first]);
  const report = preflightCheckout(f.second, { root: f.root, fastForward: true });
  assert.equal(report.status, "match");
  assert.equal(report.fastForwarded, true);
  assert.equal(report.head, f.second);
  assert.equal(git(f.root, ["rev-parse", "HEAD"]), f.second);
});

test("dirty checkouts are not mutated and exact revisions are validated", t => {
  const f = fixture(t);
  git(f.root, ["reset", "--quiet", "--hard", f.first]);
  writeFileSync(join(f.root, "local.txt"), "protect me");
  const before = git(f.root, ["status", "--porcelain"]);
  const report = preflightCheckout(f.second, { root: f.root, fastForward: true });
  assert.equal(report.status, "dirty");
  assert.equal(report.fastForwarded, false);
  assert.equal(git(f.root, ["status", "--porcelain"]), before);
  assert.throws(() => validateExpectedRevision("short"), /full 40- or 64-character/);
});

test("the CLI exits nonzero for a blocker", t => {
  const f = fixture(t);
  git(f.root, ["reset", "--quiet", "--hard", f.first]);
  const cli = join(process.cwd(), "skills/cracktro/story/preflight.mjs");
  const result = spawnSync(process.execPath, [cli, "--expected", f.second, "--root", f.root], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /"status": "behind"/);
});
