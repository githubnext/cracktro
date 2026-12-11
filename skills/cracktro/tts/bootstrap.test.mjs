import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { captionHash } from "../build/slides.js";
import { voiceFingerprint } from "../build/voiceFingerprint.js";
import { bootstrap, parseCLI } from "./bootstrap.mjs";
import { GB, VoiceSkipped } from "./disk.mjs";

const disk = free => ({ statfs: () => ({ bavail: BigInt(free), bsize: 1n }), device: () => 1 });

test("bootstrap help and argument errors never install dependencies", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./bootstrap.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Does not download model weights or generate any voice/);
  assert.deepEqual(parseCLI([]), { python: "python3.12" });
  assert.deepEqual(parseCLI(["--python", "/trusted Python/python3.12"]), { python: "/trusted Python/python3.12" });
  assert.throws(() => parseCLI(["build"]));
  assert.throws(() => parseCLI(["--python", " "]));
});

test("explicit bootstrap installs only into a new private environment and prints an explicit build", {
  skip: process.platform === "win32" && "The existing voice recipe requires a POSIX host or WSL",
}, t => {
  const tempDir = mkdtempSync(join(tmpdir(), "cracktro bootstrap ' "));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const calls = [], output = [];
  const options = { tempDir, run: (...args) => calls.push(args), log: line => output.push(line), ...disk(100 * GB) };
  const result = bootstrap({ ...options, python: "/trusted Python/python3.12" });
  assert.ok(isAbsolute(result.python));
  assert.equal(statSync(result.venv).mode & 0o777, 0o700);
  assert.deepEqual(calls.map(([command, args]) => [command, args]), [
    ["/trusted Python/python3.12", ["-m", "venv", result.venv]],
    [result.python, ["-m", "pip", "install", "qwen-tts==0.1.1", "soundfile"]],
    ["npm", ["install", "--prefix", result.deps, "--no-audit", "--no-fund", "ffmpeg-static@5.3.0"]],
  ]);
  assert.ok(calls.every(([, , options]) => options.stdio === "inherit"));
  const command = output.at(-1).split("\n")[1];
  const parsed = spawnSync("sh", ["-c", `set -- ${command}; printf '%s\\n' "$@"`], { encoding: "utf8" });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.deepEqual(parsed.stdout.trim().split("\n").slice(2), ["build", "--python", result.python, "--deps", result.deps, "--jobs", "3"]);
  const second = bootstrap(options);
  assert.notEqual(result.venv, second.venv, "Never reuse a predictable or preexisting venv");
});

test("bootstrap stops and reports the partial environment on a failed install", {
  skip: process.platform === "win32" && "The existing voice recipe requires a POSIX host or WSL",
}, t => {
  const tempDir = mkdtempSync(join(tmpdir(), "cracktro-bootstrap-fail-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const calls = [];
  assert.throws(() => bootstrap({
    tempDir, log() {}, ...disk(100 * GB),
    run(command, args) {
      calls.push([command, args]);
      if (calls.length === 2) throw new Error("pip unavailable");
    },
  }), /partial environment was retained.*pip unavailable/);
  assert.equal(calls.length, 2, "Must not continue to npm after pip failed");
  assert.ok(existsSync(calls[0][1].at(-1)));
});

test("bootstrap skips voice without installing when the disk is too full", t => {
  const tempDir = mkdtempSync(join(tmpdir(), "cracktro-bootstrap-disk-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const calls = [];
  assert.throws(() => bootstrap({ tempDir, log() {}, run: (...args) => calls.push(args), ...disk(5 * GB) }),
    error => error instanceof VoiceSkipped && /voice skipped: not enough disk space \(5\.0 GB free.*need 8\.0 GB/.test(error.message));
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
  const changed = slides.replace(/(#### Captions\s+- )([^\r\n]+)/, "$1Changed caption for the sync regression.");
  assert.notEqual(changed, slides);
  writeFileSync(join(root, "slides.md"), changed);
  const stale = check();
  assert.equal(stale.status, 1, stale.stderr || stale.stdout);
  assert.match(stale.stderr + stale.stdout, /captions changed since its voice was generated/);
});
