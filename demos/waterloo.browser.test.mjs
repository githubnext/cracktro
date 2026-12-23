import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../skills/cracktro/perf/perf.mjs";
import { gradeSoundtrack } from "../skills/cracktro/soundtrack-grade.mjs";
import { soundtrackSlides } from "../skills/cracktro/verify/soundtrack-slides.mjs";
import { launchBrowser, loadPlaywright } from "../skills/cracktro/verify/shoot.mjs";

test("Waterloo's title is always readable and its score fits the mixer", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" ") });
  t.after(() => browser.close());
  const url = `http://127.0.0.1:${server.address().port}/demos/waterloo/`;

  const shown = page => page.evaluate(() => ({
    line: getComputedStyle(document.querySelector(".title-line")).clipPath === "none",
    wave: getComputedStyle(document.querySelector(".title-sine")).display !== "none",
  }));
  for (const [name, options, expected] of [
    ["motion", { reducedMotion: "no-preference" }, { line: false, wave: true }],
    ["reduced motion", { reducedMotion: "reduce" }, { line: true, wave: false }],
    ["forced colors", { reducedMotion: "no-preference", forcedColors: "active" }, { line: true, wave: false }],
  ]) await t.test(name, async () => {
    const page = await browser.newPage(options);
    try {
      await page.goto(`${url}#title`);
      await page.locator(".wl-title.active").waitFor();
      assert.deepEqual(await shown(page), expected);
      if (name !== "motion") return;
      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      assert.deepEqual(await shown(page), { line: true, wave: false });
    } finally { await page.close(); }
  });

  await t.test("soundtrack", async () => {
    const { score, slides } = await soundtrackSlides({ browser, url, score: true, quiet: ["one-cube-ten-men"] });
    assert.deepEqual(gradeSoundtrack(score, { slides }).failures, []);
  });
});
