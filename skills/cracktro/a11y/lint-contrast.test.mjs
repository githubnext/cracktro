import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { findChrome } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";
import { contrastFindings, contrastSchemes, scanContrast } from "./lint-contrast.mjs";

const node = (target, data, failureSummary = "Review the background") => ({
  target: [target], any: [{ data }], failureSummary,
});
const colors = { fgColor: "#777777", bgColor: "#ffffff" };
const rules = (...nodes) => [{ nodes }];

test("selects both schemes or an explicit scheme without treating typos as a mode", () => {
  assert.deepEqual(contrastSchemes("both"), ["light", "dark"]);
  assert.deepEqual(contrastSchemes("dark"), ["dark"]);
  assert.throws(() => contrastSchemes("dakr"), /--scheme/);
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
      { step: 2, target: [".small"], ratio: 4.47, minimum: 4.5, foreground: "#777777", background: "#ffffff" },
      { step: 2, target: [".large"], ratio: 2.99, minimum: 3, foreground: "#777777", background: "#ffffff" },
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

test("lint measures dim text over a flat stage canvas without guessing through a painted grid", async t => {
  let axePath, chromium;
  try {
    axePath = createRequire(resolve("package.json")).resolve("axe-core/axe.min.js");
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
