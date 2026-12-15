import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const script = fileURLToPath(new URL("./voice.mjs", import.meta.url));
const run = (args, env = process.env) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8", env });

test("generation requires an explicit trusted interpreter even if the old default exists", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-voice-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, "qwen-tts-venv/bin");
  mkdirSync(bin, { recursive: true });
  const marker = join(dir, "executed");
  writeFileSync(join(bin, "python"), `#!${process.execPath}\nrequire("node:fs").writeFileSync(${JSON.stringify(marker)}, "executed");\n`, { mode: 0o700 });
  for (const command of ["build", "voices"]) {
    const result = run([command, "--seeds", "1"], { ...process.env, TMPDIR: dir });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /set --python to the absolute path of a trusted/);
    assert.equal(existsSync(marker), false);
  }
});

test("generation does not resolve an explicit interpreter through PATH", () => {
  for (const command of ["build", "voices"]) {
    const result = run([command, "--python", "python3"]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /set --python to the absolute path of a trusted/);
  }
});

test("overall synthesis progress includes a rounded percentage, rate, ETA and active slide", async () => {
  const { formatProgress } = await import("./voice.mjs");
  assert.equal(
    formatProgress({ done: 57, total: 412, elapsedMs: 1_100_000, active: "#work-queue-modeled (host)" }),
    "[57/412] 14% · 3.1 turns/min · ETA 1h54m · #work-queue-modeled (host)"
  );
  assert.equal(
    formatProgress({ done: 0, total: 412, elapsedMs: 0, active: "loading model" }),
    "[0/412] 0% · calculating rate · ETA calculating · loading model"
  );
});

test("an absolute interpreter reaches command validation", () => {
  const result = run(["voices", "--python", process.execPath, "--personas", "unknown-persona"]);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /unknown personas: unknown-persona/);
});

test("checking without Python reports stale tracks using the active installation and shell-safe paths", t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "cracktro-voice-paths-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skill = join(root, "active skill's $files", "cracktro");
  for (const dir of ["tts", "build"]) {
    cpSync(new URL(`../${dir}/`, import.meta.url), join(skill, dir), { recursive: true });
  }
  cpSync(new URL("../is-main.mjs", import.meta.url), join(skill, "is-main.mjs"));
  cpSync(new URL("../debug.mjs", import.meta.url), join(skill, "debug.mjs"));
  mkdirSync(join(skill, "engine"));
  cpSync(new URL("../engine/debug.js", import.meta.url), join(skill, "engine/debug.js"));
  const host = join(root, "host checkout");
  mkdirSync(join(host, ".github"), { recursive: true });
  mkdirSync(join(host, "public assets/talk"), { recursive: true });
  writeFileSync(join(host, ".github/cracktro.md"),
    '---\ndeck: "public assets/talk"\nslides: ".github/narration.md"\nserve: "public assets"\n---\n');
  writeFileSync(join(host, ".github/narration.md"),
    "### Hello {#hello}\n#### Summary\nAn introduction.\n#### Keywords\nhello\n#### Captions\n- Hello there.\n- Welcome aboard.\n");
  const installed = join(skill, "tts/voice.mjs");
  const result = spawnSync(process.execPath, [installed, "check"], { cwd: host, encoding: "utf8" });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /#hello: no voice file in the table/, result.stderr);
  assert.ok(result.stdout.includes(pathToFileURL(join(skill, "voice.md")).href + "#setup-once-per-machine"));
  assert.doesNotMatch(result.stdout, /\.github\/skills\/cracktro/);
  const command = result.stdout.match(/; run: (.+)/)?.[1];
  assert.ok(command, result.stdout);
  const parsed = spawnSync("sh", ["-eu", "-c", `set -- ${command}\nprintf '%s\\n' "$@"`], {
    encoding: "utf8",
    env: { ...process.env, TMPDIR: root, VOICE_VENV: join(root, "trusted venv") },
  });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.deepEqual(parsed.stdout.trimEnd().split("\n"), [
    `HF_HOME=${root}/hf`, "node", installed, "build", "--python",
    join(root, "trusted venv/bin/python"), "--jobs", "3",
  ]);
});

test("voice tables are parsed as data, never executed", async t => {
  const { readTable } = await import("./voice.mjs");
  assert.equal(readTable(fileURLToPath(new URL("../../../starter-voice/index.js", import.meta.url))).version, 1);
  const dir = mkdtempSync(join(tmpdir(), "cracktro-voice-table-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "index.js");
  writeFileSync(file, `window.CracktroVoice = {"slides":{}}; globalThis.voiceTableRan = true;\n`);
  assert.throws(() => readTable(file), /not a generated voice table/);
  assert.equal(globalThis.voiceTableRan, undefined);
});

test("generation skips voice before downloading a model that would fill the disk", async t => {
  const { checkSpace } = await import("./voice.mjs");
  const { GB, VoiceSkipped } = await import("./disk.mjs");
  const config = JSON.parse(readFileSync(new URL("./voice.json", import.meta.url), "utf8"));
  const hub = mkdtempSync(join(tmpdir(), "cracktro-voice-hub-"));
  t.after(() => rmSync(hub, { recursive: true, force: true }));
  const disk = free => ({ env: { HF_HUB_CACHE: hub }, statfs: () => ({ bavail: BigInt(free), bsize: 1n }), device: () => 1 });
  const model = config.engine.model;
  assert.throws(() => checkSpace([model], disk(5 * GB)),
    e => e instanceof VoiceSkipped && e.message.includes(`${model} download`) && /Nothing was downloaded/.test(e.message));
  checkSpace([model], disk(7 * GB));
  mkdirSync(join(hub, `models--${model.replaceAll("/", "--")}`, "snapshots", config.engine.revisions[model]), { recursive: true });
  checkSpace([model], disk(3 * GB));
});
