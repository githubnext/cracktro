import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, serve } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";
import { resolveAxePath } from "./axe-path.mjs";
import { contrastFindings, contrastSchemes, formatReport, parseCLI, scanContrast } from "./lint-contrast.mjs";

const node = (target, data, failureSummary = "Review the background") => ({
  target: [target], any: [{ data }], failureSummary, text: "Label",
});
const colors = { fgColor: "#777777", bgColor: "#ffffff" };
const rules = (...nodes) => [{ nodes }];

test("an explicit tooling install without axe selects the fallback instead of another install", t => {
  const root = mkdtempSync(join(tmpdir(), "contrast tools-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const modules = join(root, "project", "node_modules");
  assert.equal(resolveAxePath({ modules }), null);
  const dir = join(modules, "axe-core");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "axe.min.js");
  writeFileSync(path, "");
  assert.equal(resolveAxePath({ modules }), realpathSync(path));
});

test("selects both schemes or an explicit scheme without treating typos as a mode", () => {
  assert.deepEqual(contrastSchemes("both"), ["light", "dark"]);
  assert.deepEqual(contrastSchemes("dark"), ["dark"]);
  assert.throws(() => contrastSchemes("dakr"), /--scheme/);
});

test("contrast CLI selects slide IDs and themes without turning invalid filters into a full scan", () => {
  const parse = (...args) => parseCLI(["https://contrast.test/", ...args]);
  assert.deepEqual(parse().schemes, ["light", "dark"]);
  assert.deepEqual(parse("--scheme", "dark").schemes, ["dark"]);
  const selected = parse("--slides", "chart, intro", "--themes", "dark,light,dark", "--json");
  assert.deepEqual(selected.ids, ["chart", "intro"]);
  assert.deepEqual(selected.schemes, ["dark", "light"]);
  assert.equal(selected.json, true);
  assert.throws(() => parse("--slides", "chart,"), /--slides/);
  assert.throws(() => parse("--themes", "light,drak"), /--themes/);
  assert.throws(() => parse("--scheme", "both", "--themes", "light"), /either/);
  const served = parseCLI(["--serve", "--root", "/tmp/nested", "--scheme", "dark"]);
  assert.equal(served.serve, true);
  assert.equal(served.root, join("/", "tmp", "nested"));
  assert.equal(served.url, undefined);
  assert.deepEqual(served.schemes, ["dark"]);
  assert.throws(() => parseCLI(["https://contrast.test/", "--serve"]), /either a deck URL or --serve/);
  assert.throws(() => parseCLI(["https://contrast.test/", "--root", "/tmp"]), /--root requires --serve/);
});

test("contrast lint reports measured failures at the applicable text size threshold", () => {
  const report = contrastFindings({
    violations: rules(
      node(".small", { ...colors, contrastRatio: 4.47, expectedContrastRatio: "4.5:1" }),
      node(".large", { ...colors, contrastRatio: 2.99, expectedContrastRatio: "3:1" }),
      node(".boundary", { ...colors, contrastRatio: 4.5, expectedContrastRatio: "4.5:1" }),
    ),
    incomplete: [],
  }, 2);
  assert.deepEqual(report, {
    violations: [
      { step: 2, target: [".small"], ratio: 4.47, minimum: 4.5, foreground: "#777777", background: "#ffffff", text: "Label" },
      { step: 2, target: [".large"], ratio: 2.99, minimum: 3, foreground: "#777777", background: "#ffffff", text: "Label" },
    ],
    incomplete: [],
  });
});

test("measured 1:1 contrast fails even when axe marks it incomplete; unknown backgrounds need review", () => {
  const report = contrastFindings({
    violations: [],
    incomplete: rules(
      node(".same-color", { ...colors, fgColor: "#ffffff", contrastRatio: 1, expectedContrastRatio: "4.5:1", messageKey: "equalRatio" }),
      node(".canvas", { contrastRatio: 0, expectedContrastRatio: "4.5:1", messageKey: "imgNode" }),
      node(".one-character", { ...colors, contrastRatio: 4.47, expectedContrastRatio: "4.5:1", messageKey: "shortTextContent" }),
    ),
  }, 0);
  assert.deepEqual(report.violations.map(({ target, ratio }) => [target[0], ratio]), [[".same-color", 1]]);
  assert.deepEqual(report.incomplete, [
    { step: 0, target: [".canvas"], reason: "Review the background" },
    { step: 0, target: [".one-character"], reason: "Review the background" },
  ]);
});

async function browserTools(t) {
  let axePath, chromium;
  try {
    axePath = resolveAxePath();
    chromium = await loadPlaywright();
  } catch (error) {
    t.skip(`Browser scan dependencies unavailable: ${error.message}`);
    return;
  }
  if (!axePath) {
    t.skip("axe-core is not installed.");
    return;
  }
  const executablePath = findChrome();
  if (!executablePath) {
    t.skip("No Chrome/Chromium found (set CHROME_PATH).");
    return;
  }
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  return { browser, axePath };
}

test("@browser lint reports 0.65-opacity muted text on a light band in both themes and only for selected slides", async t => {
  const tools = await browserTools(t);
  if (!tools) return;
  const server = await serve(fileURLToPath(new URL("..", import.meta.url)));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/a11y/fixtures/contrast/`;
  for (const scheme of ["light", "dark"]) {
    const page = await tools.browser.newPage({ viewport: { width: 1440, height: 900 } });
    const scan = await scanContrast(page, url, tools.axePath, scheme, ["muted"]);
    assert.deepEqual(scan.slides.map(s => s.id), ["muted"]);
    const { violations } = scan.slides[0];
    assert.equal(violations.length, 1);
    const [{ ratio, minimum, background, text }] = violations;
    assert.equal(background, "#f6f8fa");
    assert.ok(ratio > 2.5 && ratio < 3, `unexpected measured ratio ${ratio}`);
    assert.equal(minimum, 4.5);
    assert.equal(text, 'Muted "label"');
    assert.equal(formatReport({ scans: [scan] }).split("\n").at(-1),
      `muted@0 ${scheme} ${ratio}/4.5 #label "Muted \\"label\\""`);
    assert.equal(await page.locator("body").evaluate(body => body.style.backgroundColor), "");
    await assert.rejects(scanContrast(page, url, tools.axePath, scheme, ["typo"]), /Unknown slide id/);
    await page.close();
  }
});

test("@browser lint measures dim text over a flat stage canvas without guessing through a painted grid", async t => {
  const tools = await browserTools(t);
  if (!tools) return;
  const { browser, axePath } = tools;
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.route("https://contrast.test/**", route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><meta charset="utf-8">
<style>
  html, body { background: #f6f8fa; }
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; }
  section { position: relative; z-index: 1; }
  .preview { opacity: .35; color: #1f2328; font: bold 34px sans-serif; }
</style>
<body class="light">
<canvas class="cr-bg cracktro-stage-only" width="8" height="8" style="visibility: visible"></canvas>
<canvas class="cr-gridc cracktro-stage-only" width="8" height="8"></canvas>
<section class="active"><div class="preview"><span id="label">Test cases by app</span></div></section>
<script type="module">
  const bg = document.querySelector(".cr-bg").getContext("2d");
  bg.fillStyle = "#e8ecea";
  bg.fillRect(0, 0, 8, 8);
  const grid = document.querySelector(".cr-gridc").getContext("2d");
  const preview = document.querySelector(".preview");
  let step = 0;
  const slides = [{ id: "chart", el: document.querySelector("section") }];
  const deck = {
    slides, list: () => [{ id: "chart", index: 0 }],
    setView() {}, kiosk() {}, tour() {}, motion() {}, go() {},
    scheme: () => "light", whenSettled: async () => ({ index: 0 }),
    step() {
      if (++step === 1) {
        preview.style.opacity = "1";
        return true;
      }
      if (step === 2) {
        preview.style.opacity = ".35";
        grid.fillRect(1, 1, 1, 1);
        return true;
      }
      return false;
    }
  };
  window.CracktroDeck = { deck: () => deck };
</script>`,
  }));
  const { slides: [chart] } = await scanContrast(page, "https://contrast.test/", axePath, "light");
  assert.equal(chart.frames, 3);
  assert.deepEqual(chart.violations.map(({ step, target, ratio, minimum, background }) => {
    assert.ok(ratio > 2 && ratio < 2.2, `unexpected measured ratio ${ratio}`);
    return { step, target, minimum, background };
  }), [{ step: 0, target: ["#label"], minimum: 3, background: "#e8ecea" }]);
  assert.deepEqual(chart.incomplete.map(({ step, target }) => ({ step, target })), [
    { step: 2, target: ["#label"] },
  ]);
  assert.deepEqual(await page.locator("body > canvas").evaluateAll(canvases =>
    canvases.map(canvas => canvas.style.visibility)), ["visible", ""]);
});

test("@browser built-in contrast checks normal and large text, and does not guess on gradients", async t => {
  const executablePath = findChrome();
  if (!executablePath) return t.skip("No Chrome/Chromium found (set CHROME_PATH).");
  let chromium;
  try {
    chromium = await loadPlaywright();
  } catch (error) {
    return t.skip(`Playwright is unavailable: ${error.message}`);
  }
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("https://contrast.test/**", route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><meta charset="utf-8">
<style>
  section { background: white; color: #777; font: 16px sans-serif; }
  #large-pass, #large-fail { font-size: 24px; }
  #large-fail { color: #aaa; }
  #boundary-pass { color: #767676; }
  #gradient { background: linear-gradient(white, black); }
  #opacity-wrap { opacity: .5; }
  #opaque-background { background: white; }
</style>
<body class="light">
<section class="active">
  <p id="normal-fail">Normal text</p>
  <p id="boundary-pass">Just above 4.5</p>
  <p id="large-pass">Large text</p>
  <p id="large-fail">Faint large text</p>
  <p id="gradient">On a gradient</p>
  <div id="opacity-wrap"><p id="opaque-background">Behind group opacity</p></div>
  <p hidden>Hidden text</p>
</section>
<script type="module">
  const deck = {
    slides: [{ id: "sample", el: document.querySelector("section") }],
    list: () => [{ id: "sample", index: 0 }],
    setView() {}, kiosk() {}, tour() {}, motion() {}, go() {},
    scheme: () => "light", whenSettled: async () => ({ index: 0 }), step: () => false,
  };
  window.CracktroDeck = { deck: () => deck };
</script>`,
  }));
  const { slides: [report] } = await scanContrast(page, "https://contrast.test/", null, "light");
  assert.deepEqual(report.violations.map(({ target, minimum }) => [target[0], minimum]), [
    ["#normal-fail", 4.5], ["#large-fail", 3],
  ]);
  assert.ok(report.violations[0].ratio > 4.47 && report.violations[0].ratio < 4.49);
  assert.deepEqual(report.incomplete.map(({ target }) => target[0]), ["#gradient", "#opaque-background"]);
});

test("@browser lint-contrast --serve --root scans a nested layout with serve: ../..", async t => {
  const executablePath = findChrome();
  if (!executablePath) return t.skip("No Chrome/Chromium found (set CHROME_PATH).");
  try { await loadPlaywright(); }
  catch (error) { return t.skip(`Playwright is unavailable: ${error.message}`); }

  const { execFileSync } = await import("node:child_process");
  const { cpSync } = await import("node:fs");
  const skillDir = fileURLToPath(new URL("..", import.meta.url));
  const root = mkdtempSync(join(tmpdir(), "contrast-serve-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shared = join(root, "shared");
  const deck = join(root, "demos", "nested");
  mkdirSync(shared, { recursive: true });
  mkdirSync(join(deck, ".github"), { recursive: true });
  cpSync(join(skillDir, "engine", "runtime.js"), join(shared, "runtime.js"));
  writeFileSync(join(deck, ".github", "cracktro.md"), "---\ndeck: .\nslides: slides.md\nserve: ../..\n---\n# Nested\n");
  writeFileSync(join(deck, "slides.md"), "# Nested\n\n## Intro\n\n### `intro`\n\n#### Notes\n\nClean.\n");
  writeFileSync(join(deck, "index.html"), `<!doctype html><meta charset="utf-8"><title>Nested</title>
<div id="cracktro-loader">Loading</div>
<script type="module" src="../../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({
    id: "intro",
    build: ({ h }) => ({
      group: "ink",
      el: h("section", { class: "slide" }, h("h1", { style: "color:#ffffff;background:#0d1117;padding:12px" }, "High contrast title")),
    }),
  });
  CracktroDeck.create({
    themes: { ink: { light: false, base: [13, 17, 23], pattern: "none", glow: 0 } },
    sound: false,
  });
</script>\n`);

  const stdout = execFileSync(process.execPath, [
    join(skillDir, "a11y", "lint-contrast.mjs"),
    "--serve", "--root", deck, "--scheme", "dark", "--json",
  ], { encoding: "utf8" });
  const parsed = JSON.parse(stdout);
  assert.equal(parsed.rule, "color-contrast");
  assert.equal(parsed.scans[0].slides[0].id, "intro");
  assert.deepEqual(parsed.scans[0].slides[0].violations, []);
});

test("@browser lint-contrast --serve --root preserves an explicit standalone deck inside an ancestor layout", async t => {
  const executablePath = findChrome();
  if (!executablePath) return t.skip("No Chrome/Chromium found (set CHROME_PATH).");
  try { await loadPlaywright(); }
  catch (error) { return t.skip(`Playwright is unavailable: ${error.message}`); }

  const { execFileSync } = await import("node:child_process");
  const { cpSync } = await import("node:fs");
  const skillDir = fileURLToPath(new URL("..", import.meta.url));
  const root = mkdtempSync(join(tmpdir(), "contrast-explicit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shared = join(root, "shared");
  const demo = join(root, "demo");
  const study = join(root, "examples", "study");
  mkdirSync(join(root, ".github"), { recursive: true });
  mkdirSync(shared, { recursive: true });
  mkdirSync(demo, { recursive: true });
  mkdirSync(study, { recursive: true });
  cpSync(join(skillDir, "engine", "runtime.js"), join(shared, "runtime.js"));
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: demo\nserve: .\n---\n# Ancestor\n");
  writeFileSync(join(demo, "index.html"), `<!doctype html><meta charset="utf-8"><title>Ancestor</title>
<div id="cracktro-loader">Loading</div>
<script type="module" src="../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({ id: "ancestor-only", build: ({ h }) => ({ group: "ink", el: h("section", { class: "slide" }, h("h1", { style: "color:#ffffff;background:#0d1117;padding:12px" }, "Wrong deck")) }) });
  CracktroDeck.create({ themes: { ink: { light: false, base: [13, 17, 23], pattern: "none", glow: 0 } }, sound: false });
</script>\n`);
  writeFileSync(join(study, "index.html"), `<!doctype html><meta charset="utf-8"><title>Study</title>
<div id="cracktro-loader">Loading</div>
<script type="module" src="../../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({ id: "study-slide", build: ({ h }) => ({ group: "ink", el: h("section", { class: "slide" }, h("h1", { style: "color:#ffffff;background:#0d1117;padding:12px" }, "Right deck")) }) });
  CracktroDeck.create({ themes: { ink: { light: false, base: [13, 17, 23], pattern: "none", glow: 0 } }, sound: false });
</script>\n`);

  const stdout = execFileSync(process.execPath, [
    join(skillDir, "a11y", "lint-contrast.mjs"),
    "--serve", "--root", study, "--scheme", "dark", "--json",
  ], { encoding: "utf8" });
  const parsed = JSON.parse(stdout);
  assert.deepEqual(parsed.scans[0].slides.map(s => s.id), ["study-slide"]);
  assert.deepEqual(parsed.scans[0].slides[0].violations, []);
});
