import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, serve } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";
import { contrastAxePath } from "./contrast-tools.mjs";
import { contrastFindings, contrastSchemes, formatReport, parseCLI, scanContrast } from "./lint-contrast.mjs";

const node = (target, data, failureSummary = "Review the background") => ({
  target: [target], any: [{ data }], failureSummary, text: "Label",
});
const colors = { fgColor: "#777777", bgColor: "#ffffff" };
const rules = (...nodes) => [{ nodes }];

test("missing axe is installed once outside the project, and failed installs do not poison the cache", t => {
  const root = mkdtempSync(join(tmpdir(), "contrast tools-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const modules = join(root, "project", "node_modules");
  const cacheDir = join(root, "cache");
  const setup = { modules, cacheDir };
  assert.throws(() => contrastAxePath({ ...setup, run() {} }), /did not provide axe.min.js/);
  const path = contrastAxePath({ ...setup, run(command, args, { cwd }) {
    assert.equal(command, "npm");
    assert.ok(args.includes("axe-core@4.11.1") && args.includes("--ignore-scripts"));
    const dir = join(cwd, "node_modules", "axe-core");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "axe.min.js"), "");
  } });
  assert.ok(existsSync(path));
  assert.ok(!existsSync(modules));
  assert.equal(contrastAxePath({ ...setup, run: assert.fail }), path);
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
    axePath = createRequire(resolve(process.env.CRACKTRO_NODE_MODULES || ".", "package.json")).resolve("axe-core/axe.min.js");
    chromium = await loadPlaywright();
  } catch (error) {
    t.skip(`Browser scan dependencies unavailable: ${error.message}`);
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

test("lint reports 0.65-opacity muted text on a light band in both themes and only for selected slides", async t => {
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

test("lint measures dim text over a flat stage canvas without guessing through a painted grid", async t => {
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
<script>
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
