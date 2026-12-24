import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { parseCLI, runCiGate } from "./ci.mjs";
import { loadPlaywright } from "./shoot.mjs";
import { presentationMetadata } from "../build/slides.js";

const CLI = fileURLToPath(new URL("./ci.mjs", import.meta.url));
const SCAFFOLD = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));

function makeRepo(t, url = "https://example.test/cracktro/") {
  const root = mkdtempSync(join(tmpdir(), "cracktro-ci-gate-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"), { recursive: true });
  writeFileSync(
    join(root, ".github/cracktro.md"),
    `---\ndeck: public/cracktro\nslides: slides.md\n${url ? `url: ${url}\n` : ""}---\n`
  );
  const res = spawnSync(process.execPath, [SCAFFOLD, "--minimal", "--modular"], { cwd: root, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  return root;
}

test("unpublished scaffolds need no URL but a configured URL must match the deck", async t => {
  const root = makeRepo(t, "");
  const check = () => runCiGate({ root, json: true }, { log() {} });
  assert.ok((await check()).ok);
  const file = join(root, "public/cracktro/index.html");
  const original = readFileSync(file, "utf8");
  const { block, data } = presentationMetadata(original);
  const render = () => original.replace(block[0], () => block[1] + JSON.stringify(data) + block[3]);
  data.url = "https://other.test/";
  writeFileSync(file, render());
  await assert.rejects(check(), /JSON-LD url .* does not match/);
  delete data.url;
  writeFileSync(file, render());
  assert.ok((await check()).ok);
  assert.equal(readFileSync(file, "utf8"), render());
  writeFileSync(join(root, ".github/cracktro.md"),
    "---\ndeck: public/cracktro\nslides: slides.md\nurl: https://example.test/published/\n---\n");
  await assert.rejects(check(), /JSON-LD url .* does not match/);
});

test("ci CLI parses flags and rejects conflicting options without a browser", () => {
  const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /consumer-deck CI gate/);
  assert.match(help.stdout, /does not run Story Rank, story\/check, or favicon/);

  const opts = parseCLI(["--serve", "--tests", "tests", "--strict"]);
  assert.equal(opts.serve, true);
  assert.deepEqual(opts.tests, ["tests"]);
  assert.equal(opts.strict, true);

  assert.throws(() => parseCLI(["--serve", "--url", "http://127.0.0.1:4329/"]), /either --serve or --url/);
  assert.throws(() => parseCLI(["extra-positional"]), /Unexpected positional/);
});

test("runCiGate validates sources, build metadata, and static deck + test lint without a browser", async t => {
  const root = makeRepo(t);
  const clean = await runCiGate({ root, json: true }, { log: () => {} });
  assert.equal(clean.ok, true);
  assert.equal(clean.lint.errors, 0);
  assert.equal(clean.build.slides >= 2, true);

  mkdirSync(join(root, "tests"), { recursive: true });
  writeFileSync(join(root, "tests/talk.spec.ts"), `await page.goto("http://127.0.0.1:4329/#3");\n`);
  const badTest = await runCiGate({ root, tests: ["tests"], json: true }, { log: () => {} });
  assert.equal(badTest.ok, false);
  assert.equal(badTest.lint.findings.some(f => f.rule === "test/no-positional-slide-hashes"), true);
});

test("@browser runCiGate --serve runs smoke and overflow in a single shared browser launch", async t => {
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
  const root = makeRepo(t);
  const report = await runCiGate({ root, serve: true, timeout: 10000, json: true }, { chromium, log: () => {} });
  assert.equal(report.ok, true, JSON.stringify(report.errors));
  assert.equal(launches, 1, "smoke and overflow must share a single Chromium launch");
  assert.ok(report.smoke.slides >= 2);
  assert.equal(report.mobile.slides, report.smoke.slides);
  assert.deepEqual(report.overflow.findings, []);
  const file = join(root, "public/cracktro/index.html");
  writeFileSync(file, readFileSync(file, "utf8").replace("</head>",
    "<style>@media (pointer: coarse) { .stage { width: 4000px !important; } }</style></head>"));
  const cropped = await runCiGate({ root, serve: true, overflow: false, json: true }, { chromium });
  assert.equal(cropped.ok, false);
  assert.equal(cropped.smoke.slides, report.smoke.slides);
  assert.match(cropped.mobile.error, /does not fit 844x390/);
});
