import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { loadPlaywright } from "./shoot.mjs";
import { parseCLI, verifySlide } from "./slide.mjs";

const CLI = fileURLToPath(new URL("./slide.mjs", import.meta.url));
const SCAFFOLD = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));

test("slide CLI parses optional URL, slide ids, and theme defaults without a browser", () => {
  const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /single Chromium browser launch/);

  const autoServe = parseCLI(["title,close", "--signals"]);
  assert.equal(autoServe.url, null);
  assert.deepEqual(autoServe.ids, ["title", "close"]);
  assert.deepEqual(autoServe.themes, ["light"]);
  assert.equal(autoServe.signals, true);

  const withUrlAndOut = parseCLI(["http://127.0.0.1:4329/cracktro/", "title", "--out", "shots"]);
  assert.equal(withUrlAndOut.url, "http://127.0.0.1:4329/cracktro/");
  assert.deepEqual(withUrlAndOut.ids, ["title"]);
  assert.deepEqual(withUrlAndOut.themes, ["light", "dark"]);
});

test("verifySlide runs lint, smoke, light/dark overflow & screenshots, diagnose, and signals in one browser launch", async t => {
  let baseChromium;
  try {
    baseChromium = await loadPlaywright();
  } catch (err) {
    t.skip(`Browser prerequisite unavailable: ${err.message}`);
    return;
  }
  const chrome = findChrome() || baseChromium.executablePath();
  if (!existsSync(chrome)) {
    t.skip(`Browser prerequisite unavailable: no Chromium at ${chrome}`);
    return;
  }
  let launches = 0;
  const chromium = {
    launch: options => {
      launches++;
      return baseChromium.launch({ ...options, executablePath: chrome });
    },
  };

  const root = mkdtempSync(join(tmpdir(), "cracktro-slide-verify-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"), { recursive: true });
  writeFileSync(join(root, ".github/cracktro.md"), "---\ndeck: public/cracktro\nslides: slides.md\n---\n");
  const res = spawnSync(process.execPath, [SCAFFOLD, "--minimal", "--modular"], { cwd: root, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);

  const outDir = join(root, "shots");
  const summary = await verifySlide(
    {
      root,
      ids: ["title"],
      outDir,
      themes: ["light", "dark"],
      diagnose: true,
      signals: true,
      timeout: 10000,
      json: true,
    },
    { chromium, log: () => {} }
  );

  assert.equal(summary.ok, true, JSON.stringify(summary));
  assert.equal(launches, 1, "smoke, light/dark overflow, light/dark screenshots, diagnose, and signals must share one Chromium launch");
  assert.deepEqual(Object.keys(summary.diagnose.themes), ["light", "dark"]);
  assert.equal(summary.smoke.slides, 1);
  assert.equal(readdirSync(join(outDir, "light")).some(f => f.endsWith(".png")), true);
  assert.equal(readdirSync(join(outDir, "dark")).some(f => f.endsWith(".png")), true);
  assert.equal(summary.signals.records.length, 1);
  assert.equal(summary.signals.records[0].id, "title");
});
