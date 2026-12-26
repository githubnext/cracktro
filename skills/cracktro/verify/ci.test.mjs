import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { formatOverflowDetails, parseCLI, runCiGate } from "./ci.mjs";
import { loadPlaywright } from "./shoot.mjs";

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

test("ci CLI parses flags and rejects conflicting options without a browser", () => {
  const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /consumer-deck CI gate/);
  assert.match(help.stdout, /does not run Story Rank, story\/check, or favicon/);

  const opts = parseCLI(["--serve", "--tests", "tests", "--strict"]);
  assert.equal(opts.serve, true);
  assert.deepEqual(opts.tests, ["tests"]);
  assert.equal(opts.strict, true);

  assert.throws(() => parseCLI(["--serve", "--tests"]), /--tests/);
  assert.throws(() => parseCLI(["--tests", ""]), /--tests/);
  assert.throws(() => parseCLI(["--serve", "--url", "http://127.0.0.1:4329/"]), /either --serve or --url/);
  assert.throws(() => parseCLI(["extra-positional"]), /Unexpected positional/);
});

test("CI validates unpublished scaffolds in memory and still checks metadata hooks and hosted URLs", async t => {
  const root = makeRepo(t, "");
  const index = join(root, "public/cracktro/index.html");
  const source = readFileSync(index, "utf8");
  assert.match(source, /"url":""/);
  const report = await runCiGate({ root }, { log: () => {} });
  assert.equal(report.ok, true);
  assert.equal(readFileSync(index, "utf8"), source);

  writeFileSync(index, source.replace("@slide-index-end", "missing"));
  await assert.rejects(runCiGate({ root }, { log: () => {} }), /@slide-index-begin/);
  writeFileSync(index, source);
  const layout = join(root, ".github/cracktro.md");
  writeFileSync(layout, readFileSync(layout, "utf8").replace("\n---", "\nurl: https://example.test/cracktro/\n---"));
  await assert.rejects(runCiGate({ root }, { log: () => {} }), /JSON-LD url "" does not match "https:\/\/example\.test\/cracktro\/"/);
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

test("CI reports each requested test path that matched nothing even when another spec exists", async t => {
  const root = makeRepo(t);
  mkdirSync(join(root, "empty"));
  writeFileSync(join(root, "talk.spec.ts"), `await page.goto("/#title");\n`);
  const report = await runCiGate({ root, tests: ["talk.spec.ts", "missing.spec.ts", "empty"], json: true }, { log: () => {} });
  assert.equal(report.ok, false);
  assert.equal(report.lint.testFiles, 1);
  assert.deepEqual(report.lint.findings.filter(f => f.rule === "test/no-matching-files").map(f => f.file),
    [join(root, "missing.spec.ts"), join(root, "empty")]);
});

test("CI groups identical layout failures by slide and step without hiding changed geometry or bleed edges", () => {
  const overlap = { slide: "count", selector: ".label", otherSelector: ".num", kind: "text", text: "Flash", otherText: "111", width: 81, height: 9 };
  const report = {
    findings: [{ slide: "count", step: 0, selector: ".total", overflow: { left: 0, right: 8.5 } }],
    overlaps: [0, 1].map(step => ({ ...overlap, step })).concat(
      { ...overlap, step: 2, height: 10 },
      ...Array.from({ length: 6 }, (_, i) => ({ ...overlap, step: 2, selector: `.row-${i}` })),
      { ...overlap, slide: "verdict", step: 0 }),
    bleeds: [{ slide: "count", step: 1, selector: ".math", text: "Math", boxSelector: ".card", overflow: { bottom: 30 } }],
    images: [{ slide: "count", step: 1, id: "plot", message: "missing" }],
  };
  const lines = formatOverflowDetails(report, 1);
  assert.match(lines.join("\n"), /OVERFLOW count step 0: \.total \(right 8\.5px\)/);
  assert.equal(lines.filter(line => line.startsWith("OVERLAP count ")).length, 5);
  assert.ok(lines.includes('OVERLAP count steps 0,1: .label "Flash" overlaps .num "111" (81x9 stage px)'));
  assert.ok(lines.some(line => /count step 2: .*81x10 stage px/.test(line)));
  assert.ok(lines.some(line => /3 more.*--json/.test(line)));
  assert.ok(lines.some(line => /OVERLAP verdict step 0/.test(line)));
  assert.ok(lines.some(line => /BLEED count step 1: \.math .*\.card \(bottom 30px\)/.test(line)));
  assert.ok(lines.includes("IMAGE count step 1: plot — missing"));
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
  const root = makeRepo(t, "");
  const report = await runCiGate({ root, serve: true, timeout: 10000, json: true }, { chromium, log: () => {} });
  assert.equal(report.ok, true, JSON.stringify(report.errors));
  assert.equal(launches, 1, "smoke and overflow must share a single Chromium launch");
  assert.ok(report.smoke.slides >= 2);
  assert.deepEqual(report.overflow.findings, []);

  const index = join(root, "public/cracktro/index.html");
  writeFileSync(index, readFileSync(index, "utf8").replace("</head>", `<style>.slide h1 {position:absolute!important;left:-110px!important;top:40px!important;width:600px!important}</style></head>`));
  const lines = [];
  const failed = await runCiGate({ root, serve: true }, { chromium, log: line => lines.push(line) });
  assert.equal(failed.ok, false);
  assert.equal(launches, 2, "reporting a layout failure needs no second browser");
  assert.match(lines.join("\n"), /OVERFLOW .* step.*h1.*left [\d.]+px/);
});
