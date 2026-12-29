import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { captionHash } from "../build/slides.js";
import { voiceFingerprint } from "../build/voiceFingerprint.js";
import { bootstrap, voiceDeps } from "./bootstrap.mjs";
import { GB, VoiceSkipped } from "./disk.mjs";
import { migrateData } from "../migrate-data.mjs";

const disk = free => ({ statfs: () => ({ bavail: BigInt(free), bsize: 1n }), device: () => 1 });

test("bootstrap help and argument errors never install dependencies", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./bootstrap.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Does not download model weights or generate any voice/);
  const legacy = spawnSync(process.execPath, [fileURLToPath(new URL("./bootstrap.mjs", import.meta.url)), "--python", "/python"], { encoding: "utf8" });
  assert.equal(legacy.status, 1, legacy.stderr);
  assert.match(legacy.stderr, /Usage:/);
});

test("bootstrap reuses the same private environment and prints an explicit build", {
  skip: process.platform === "win32" && "Shell quoting fixture uses POSIX sh",
}, t => {
  const tempDir = mkdtempSync(join(tmpdir(), "cracktro bootstrap ' "));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const calls = [], output = [];
  const options = {
    home: tempDir, log: line => output.push(line), ...disk(100 * GB),
    run: (...args) => calls.push(args),
    bundle: dir => writeFileSync(join(dir, "transformers.web.js"), ""),
  };
  const result = bootstrap(options);
  assert.ok(isAbsolute(result.deps));
  assert.equal(statSync(result.deps).mode & 0o777, 0o700);
  assert.deepEqual(calls.map(([command]) => command), ["npm"]);
  assert.ok(calls.every(([, , options]) => options.stdio === "inherit" && options.cwd === result.deps));
  const command = output.at(-1).split("\n")[1];
  const parsed = spawnSync("sh", ["-c", `set -- ${command}; printf '%s\\n' "$@"`], { encoding: "utf8" });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.deepEqual(parsed.stdout.trim().split("\n").slice(2), ["build"]);
  assert.deepEqual(bootstrap({ ...options, ...disk(1 * GB) }), result);
  assert.equal(calls.length, 1, "Reuse does not start another installer");
  assert.match(output.at(-2), /Reusing shared WebGPU voice tools/);
});

test("bootstrap stops and reports the partial environment on a failed install", {
  skip: process.platform === "win32",
}, t => {
  const tempDir = mkdtempSync(join(tmpdir(), "cracktro-bootstrap-fail-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const calls = [];
  const options = {
    home: tempDir, log() {}, ...disk(100 * GB),
    run(command, args) {
      calls.push([command, args]);
      throw new Error("npm unavailable");
    },
  };
  assert.throws(() => bootstrap(options), /partial install was retained.*npm unavailable/);
  assert.equal(calls.length, 1, "Must not bundle after npm failed");
  assert.ok(existsSync(voiceDeps(tempDir)));
  assert.throws(() => bootstrap(options), /running or incomplete/);
  assert.equal(calls.length, 1, "Incomplete installs are not reused or overwritten");
});

test("bootstrap refuses a symlink at the shared environment root", {
  skip: process.platform === "win32",
}, t => {
  const home = mkdtempSync(join(tmpdir(), "cracktro-bootstrap-symlink-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const target = join(home, "redirect");
  mkdirSync(target, { mode: 0o700 });
  symlinkSync(target, join(home, ".cracktro-voice"));
  assert.throws(() => bootstrap({ home, run: assert.fail }), /Not a private voice directory/);
  assert.deepEqual(readdirSync(target), []);
});

test("bootstrap skips voice without installing when the disk is too full", {
  skip: process.platform === "win32",
}, t => {
  const tempDir = mkdtempSync(join(tmpdir(), "cracktro-bootstrap-disk-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const calls = [];
  assert.throws(() => bootstrap({ home: tempDir, log() {}, run: (...args) => calls.push(args), ...disk(3 * GB) }),
    error => error instanceof VoiceSkipped && /voice skipped: not enough disk space \(3\.0 GB free.*need 4\.0 GB/.test(error.message));
  assert.deepEqual(calls, []);
  assert.deepEqual(readdirSync(tempDir), [], "No venv is created");
});

test("recorded decks still require strict caption sync without bootstrapping Python", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-recorded-sync-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = spawnSync("git", ["init", "--quiet", root], { encoding: "utf8" });
  assert.equal(git.status, 0, git.stderr);
  mkdirSync(join(root, ".github"));
  const slides = "### Hello {#hello}\n#### Summary\nAn introduction.\n#### Keywords\nhello\n#### Captions\n- Hello there.\n- Welcome aboard.\n";
  writeFileSync(join(root, "slides.md"), slides);
  const voice = join(root, "voice");
  mkdirSync(voice);
  const config = JSON.parse(readFileSync(new URL("./voice.json", import.meta.url), "utf8"));
  const { fingerprint } = voiceFingerprint(config, fileURLToPath(new URL(".", import.meta.url)));
  const table = { version: config.version, config: fingerprint, slides: { hello: [captionHash(["Hello there.", "Welcome aboard."]), 1] } };
  writeFileSync(join(voice, "index.js"), `window.CracktroVoice = ${JSON.stringify(table)};\n`);
  writeFileSync(join(voice, "hello.webm"), "fixture");
  writeFileSync(join(root, ".github/cracktro.md"), `---
deck: public/talk
serve: public
slides: slides.md
voice: "${voice}"
---
`);
  const check = () => spawnSync(process.execPath, [fileURLToPath(new URL("./voice.mjs", import.meta.url)), "check"], {
    cwd: root, encoding: "utf8",
  });
  const synced = check();
  assert.equal(synced.status, 0, synced.stderr || synced.stdout);
  assert.match(synced.stdout, /voice track in sync/);
  migrateData({ voice, write: true });
  const build = spawnSync(process.execPath, [fileURLToPath(new URL("./voice.mjs", import.meta.url)), "build"], {
    cwd: root, encoding: "utf8",
  });
  assert.equal(build.status, 0, build.stderr || build.stdout);
  assert.equal(existsSync(join(voice, "index.js")), false);
  assert.deepEqual(JSON.parse(readFileSync(join(voice, "index.json"), "utf8")), table);
  assert.equal(check().status, 0);
  const changed = slides.replace(/(#### Captions\s+- )([^\r\n]+)/, "$1Changed caption for the sync regression.");
  assert.notEqual(changed, slides);
  writeFileSync(join(root, "slides.md"), changed);
  const stale = check();
  assert.equal(stale.status, 1, stale.stderr || stale.stdout);
  assert.match(stale.stderr + stale.stdout, /captions changed since its voice was generated/);
});
