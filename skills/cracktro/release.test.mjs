import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { BREAKING_CHANGES_FILE, cutBreakingChanges, describeRelease, installedRelease, runtimeRelease, skillRelease, stampRuntime } from "./release.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SKILL = fileURLToPath(new URL("./", import.meta.url));
const RUNTIME = readFileSync(new URL("./engine/runtime.js", import.meta.url), "utf8");

// SKILL.md front matter as `gh skill install` rewrites it (sorted, four-space metadata keys).
const installed = (ref, repo = "https://github.com/githubnext/cracktro") => readFileSync(join(SKILL, "SKILL.md"), "utf8").replace(
  /^metadata:\n/m,
  `metadata:\n    github-path: skills/cracktro\n    github-ref: ${ref}\n    github-repo: ${repo}\n    github-tree-sha: c8245aec2e9ec456a5ca6648af7335463389537e\n`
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
  execFileSync(process.execPath, ["--check", "--input-type=module"], { input: stamped });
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
  for (const path of ["package.json", "scaffold.mjs", "release.mjs", "debug.mjs", "is-main.mjs", "build", "engine", "starter", "refresh/repo.mjs",
    "icons", "lsp/typescript.mjs", "thumbnails.mjs", "serve.mjs", "verify/shoot.mjs", "room", "repotown/participant.mjs", "edit/reorder.mjs", "live-data.mjs"]) {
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

const CHANGES = `# Breaking changes

Add entries under \`Unreleased\`.

## Unreleased

- New break: migrate it.

## v0.1.15

- Old break: migrate it.
`;

const section = (text, name) => {
  const start = text.indexOf(`\n## ${name}\n`);
  assert.notEqual(start, -1, `missing ## ${name}`);
  const end = text.indexOf("\n## ", start + 1);
  return text.slice(start + name.length + 5, end < 0 ? undefined : end);
};

test("cutting a release files Unreleased entries under the tag and starts an empty Unreleased", () => {
  const cut = cutBreakingChanges(CHANGES, "v0.4.0");
  assert.equal(section(cut, "Unreleased").trim(), "", "a tagged release keeps no entries under Unreleased");
  assert.match(section(cut, "v0.4.0"), /^\n- New break: migrate it\.\n$/);
  assert.match(section(cut, "v0.1.15"), /- Old break/);
  assert.deepEqual([...cut.matchAll(/^## (.+)$/gm)].map(m => m[1]), ["Unreleased", "v0.4.0", "v0.1.15"]);
  assert.equal(cutBreakingChanges(cut, "v0.4.1"), cut, "an empty Unreleased adds no version section");
});

test("filing breaking changes rejects bad tags, duplicate versions and a missing Unreleased", () => {
  assert.throws(() => cutBreakingChanges(CHANGES, "main"), /vMAJOR\.MINOR\.PATCH/);
  assert.throws(() => cutBreakingChanges(CHANGES, "v0.1.15"), /already have a "## v0\.1\.15" section/);
  assert.throws(() => cutBreakingChanges(CHANGES.replace("## Unreleased", "## v0.2.0"), "v0.4.0"), /exactly one "## Unreleased"/);
});

test("release.mjs files breaking changes in the skill directory by default", t => {
  const dir = mkdtempSync(join(ROOT, ".cracktro-breaking-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "breaking-changes.md");
  for (const name of ["release.mjs", "is-main.mjs"]) cpSync(join(SKILL, name), join(dir, name));
  writeFileSync(file, CHANGES);
  const run = tag => execFileSync("node", [join(dir, "release.mjs"), "breaking-changes", tag], { encoding: "utf8" });
  assert.match(run("v0.4.0"), /filed Unreleased entries under v0\.4\.0/);
  assert.equal(readFileSync(file, "utf8"), cutBreakingChanges(CHANGES, "v0.4.0"));
  assert.match(run("v0.4.1"), /no Unreleased entries/);
  assert.equal(readFileSync(file, "utf8"), cutBreakingChanges(CHANGES, "v0.4.0"));
});

test("breaking changes are filed under Unreleased first, then releases newest first", () => {
  const headings = [...readFileSync(BREAKING_CHANGES_FILE, "utf8").matchAll(/^## (.+)$/gm)].map(m => m[1]);
  assert.equal(headings[0], "Unreleased");
  const versions = headings.slice(1).map(tag => {
    const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag);
    assert.ok(m, `"## ${tag}" is not a release section`);
    return m.slice(1).map(Number);
  });
  for (let i = 1; i < versions.length; i += 1) {
    const [a, b] = [versions[i - 1], versions[i]];
    assert.ok((a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0, `${headings[i]} must be newer than ${headings[i + 1]}`);
  }
});
