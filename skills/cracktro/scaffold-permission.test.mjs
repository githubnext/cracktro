import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = fileURLToPath(new URL("./", import.meta.url));
const SCAFFOLD = join(SKILL, "scaffold.mjs");
// --permission children must not inherit host preloads (for example a sandbox TLS trust hook) they cannot read
const { NODE_OPTIONS: _hostNodeOptions, ...PERMISSION_ENV } = process.env;

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-scaffold-permission-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("explicit --root skips an unreadable working-directory layout and writes only in the root", t => {
  const dir = fixture(t);
  const cwd = join(dir, "working-copy");
  const root = join(dir, "output");
  mkdirSync(join(cwd, ".github"), { recursive: true });
  mkdirSync(root);
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\ndeck: unrelated\n---\n");
  const before = readdirSync(cwd, { recursive: true });
  const result = spawnSync(process.execPath, [
    "--permission",
    `--allow-fs-read=${SKILL}`,
    `--allow-fs-read=${root}`,
    `--allow-fs-write=${root}`,
    SCAFFOLD,
    "--root", root,
    "--dir", "deck",
    "--minimal",
  ], { cwd, env: PERMISSION_ENV, encoding: "utf8" });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /deck\//);
  assert.ok(readFileSync(join(root, "deck/slides.md"), "utf8"));
  assert.deepEqual(readdirSync(cwd, { recursive: true }), before);
});

test("scaffold still selects the nearest layout when --root is omitted", t => {
  const dir = fixture(t);
  const root = join(dir, "repository");
  const cwd = join(root, "nested");
  mkdirSync(join(root, ".github"), { recursive: true });
  mkdirSync(cwd);
  execFileSync("git", ["init", "--quiet", root]);
  writeFileSync(join(root, ".github/cracktro.md"), "---\ndeck: talks/current\n---\n");
  const result = spawnSync(process.execPath, [SCAFFOLD, "--minimal"], { cwd, encoding: "utf8" });

  assert.equal(result.status, 0, result.stderr);
  assert.ok(readFileSync(join(root, "talks/current/slides.md"), "utf8"));
  assert.deepEqual(readdirSync(cwd), []);
});
