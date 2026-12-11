import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { describeRelease, installedRelease, runtimeRelease, skillRelease, stampRuntime } from "./release.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SKILL = fileURLToPath(new URL("./", import.meta.url));
const RUNTIME = readFileSync(new URL("./engine/runtime.js", import.meta.url), "utf8");

// SKILL.md front matter as `gh skill install` rewrites it (sorted, four-space metadata keys).
const installed = (ref, repo = "https://github.com/githubnext/cracktro") => readFileSync(join(SKILL, "SKILL.md"), "utf8").replace(
  /^---\n/,
  `---\nmetadata:\n    github-path: skills/cracktro\n    github-ref: ${ref}\n    github-repo: ${repo}\n    github-tree-sha: c8245aec2e9ec456a5ca6648af7335463389537e\n`
);

test("an installed release tag from the canonical repository is the skill version", () => {
  const release = skillRelease(installed("refs/tags/v0.1.10"));
  assert.deepEqual(release, { repo: "githubnext/cracktro", ref: "refs/tags/v0.1.10", path: "skills/cracktro", treeSha: "c8245aec2e9ec456a5ca6648af7335463389537e", tag: "v0.1.10" });
  assert.equal(describeRelease(release), "cracktro v0.1.10 (githubnext/cracktro)");
});

test("source checkouts, branches, SHAs and other repositories are unversioned", () => {
  assert.equal(installedRelease().tag, null, "this repository's SKILL.md carries no installer metadata");
  assert.match(describeRelease(installedRelease()), /^cracktro unversioned \(no gh skill install metadata/);
  for (const ref of ["refs/heads/main", "main", "d5fd96f0000000000000000000000000000000000", "refs/tags/v0.1.10-rc.1"]) {
    assert.equal(skillRelease(installed(ref)).tag, null, ref);
  }
  const fork = skillRelease(installed("refs/tags/v0.1.10", "https://github.com/github/gh-aw"));
  assert.equal(fork.tag, null);
  assert.match(describeRelease(fork), /installed from github\/gh-aw at refs\/tags\/v0\.1\.10, not a githubnext\/cracktro release tag/);
});

test("the runtime source is unversioned and stamps exactly once", () => {
  assert.equal(runtimeRelease(RUNTIME), null);
  const stamped = stampRuntime(RUNTIME, "v1.2.3");
  assert.deepEqual(runtimeRelease(stamped), { repo: "githubnext/cracktro", tag: "v1.2.3" });
  assert.doesNotThrow(() => new Script(stamped), "stamped runtime.js stays valid JavaScript");
  assert.equal(stamped.length - RUNTIME.length, JSON.stringify({ repo: "githubnext/cracktro", tag: "v1.2.3" }).length - 4);
  assert.throws(() => stampRuntime(stamped, "v1.2.4"), /no unstamped cracktro-release marker/);
  assert.throws(() => stampRuntime(RUNTIME, "main"), /vMAJOR\.MINOR\.PATCH/);
  assert.match(RUNTIME, /release: RELEASE && Object\.freeze\(\{ \.\.\.RELEASE \}\)/);
});

test("scaffolding from a tagged install stamps the deck runtime; a checkout copies it unchanged", t => {
  const dir = mkdtempSync(join(ROOT, ".cracktro-release-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", dir]);
  const skill = join(dir, ".agents/skills/cracktro");
  for (const path of ["scaffold.mjs", "release.mjs", "debug.mjs", "is-main.mjs", "build", "engine", "starter", "refresh/repo.mjs"]) {
    cpSync(join(SKILL, path), join(skill, path), { recursive: true, filter: source => source !== join(SKILL, "build/fixtures") });
  }
  writeFileSync(join(skill, "SKILL.md"), installed("refs/tags/v0.1.10"));

  const scaffold = (skillDir, deck) => execFileSync("node", [join(skillDir, "scaffold.mjs"), "--dir", deck, "--minimal"], { cwd: dir, encoding: "utf8" });
  assert.match(scaffold(skill, "tagged"), /^cracktro: v0\.1\.10 engine from /m);
  assert.deepEqual(runtimeRelease(readFileSync(join(dir, "tagged/runtime.js"), "utf8")), { repo: "githubnext/cracktro", tag: "v0.1.10" });
  assert.equal(execFileSync("node", [join(skill, "scaffold.mjs"), "--version"], { cwd: dir, encoding: "utf8" }), "cracktro v0.1.10 (githubnext/cracktro)\n");

  assert.match(scaffold(SKILL, "checkout"), /^cracktro: unversioned engine from /m);
  assert.equal(readFileSync(join(dir, "checkout/runtime.js"), "utf8"), RUNTIME);
});
