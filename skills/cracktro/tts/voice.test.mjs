import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const script = fileURLToPath(new URL("./voice.mjs", import.meta.url));

test("the generator rejects retired CPU and Python options instead of ignoring them", () => {
  for (const [option, value] of [["--device", "cpu"], ["--python", process.execPath]]) {
    const result = spawnSync(process.execPath, [script, "build", option, value], { encoding: "utf8" });
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(`Unknown option '${option}'`), result.stderr);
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

test("phonemization preserves punctuation and spacing while leaving words to the phonemizer", async () => {
  const { phonemizeWithPunctuation } = await import("./phonemes.mjs");
  const calls = [];
  const result = await phonemizeWithPunctuation("Wait, really? Yes—really! Don't re-check. It costs 3.14, not 4,000.", async text => {
    calls.push(text);
    return [text.toUpperCase()];
  });
  assert.equal(result, "WAIT, REALLY? YES—REALLY! DON'T RE-CHECK. IT COSTS 3.14, NOT 4,000.");
  assert.deepEqual(calls, ["Wait", "really", "Yes", "really", "Don't re-check", "It costs 3.14", "not 4,000"]);
});

test("dependency-free check gives a shell-safe WebGPU build command for an installed skill", t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "cracktro-voice-paths-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skill = join(root, "active skill's $files", "cracktro");
  for (const dir of ["tts", "build", "perf"]) {
    cpSync(new URL(`../${dir}/`, import.meta.url), join(skill, dir), {
      recursive: true,
      filter: source => basename(source) !== "fixtures",
    });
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
  const result = spawnSync(process.execPath, [installed, "check"], { cwd: host, encoding: "utf8", env: { ...process.env, HOME: root } });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /#hello: no voice file in the table/, result.stderr);
  assert.ok(result.stdout.includes(pathToFileURL(join(skill, "voice.md")).href + "#setup-shared-across-local-decks"));
  const command = result.stdout.match(/; run: (.+)/)?.[1];
  assert.ok(command, result.stdout);
  const parsed = spawnSync("sh", ["-eu", "-c", `set -- ${command}\nprintf '%s\\n' "$@"`], { encoding: "utf8" });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.deepEqual(parsed.stdout.trimEnd().split("\n"), ["node", installed, "build"]);
});

test("voice tables are parsed as data, never executed", async t => {
  const { readTable } = await import("./voice.mjs");
  assert.equal(readTable(fileURLToPath(new URL("../../../starter-voice/index.json", import.meta.url))).version, 1);
  const dir = mkdtempSync(join(tmpdir(), "cracktro-voice-table-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "index.js");
  writeFileSync(file, `window.CracktroVoice = {"slides":{}}; globalThis.voiceTableRan = true;\n`);
  assert.throws(() => readTable(file), /not a generated voice table/);
  assert.equal(globalThis.voiceTableRan, undefined);
});
