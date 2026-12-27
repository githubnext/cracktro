import assert from "node:assert/strict";
import test from "node:test";
import { findChrome } from "../../perf/perf.mjs";
import { loadPlaywright } from "../../verify/shoot.mjs";

test("title spatial preview uses the existing icon without changing grid steps", async t => {
  const url = process.env.CRACKTRO_TITLE_URL;
  if (!url) return t.skip("Set CRACKTRO_TITLE_URL to an isolated scaffold preview.");
  const chromium = await loadPlaywright();
  const chrome = findChrome() || chromium.executablePath();
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const spatial = new URL(url);
  spatial.searchParams.set("layout", "spatial");
  spatial.hash = "title";
  await page.goto(spatial.href);
  const frame = page.locator('[data-cr-frame="title"]');
  await frame.locator('[data-cr-part="visual"]').waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').count(), 1);
  assert.equal(await frame.locator('svg[data-cr-part="visual"] path').count() > 0, true);
  assert.equal(await frame.locator(".ct-title-repo span").evaluate(el => getComputedStyle(el).opacity), "0");

  const grid = new URL(url);
  grid.searchParams.set("layout", "grid");
  grid.hash = "title";
  await page.goto(grid.href);
  const slide = page.locator(".slide.active");
  await slide.locator("h1").waitFor();
  assert.equal(await slide.locator(".ct-title-repo svg path").count() > 0, true);
  assert.equal(await slide.locator(".ct-title-shown").count(), 0);
  await page.keyboard.press("ArrowRight");
  assert.equal(await slide.locator(".ct-title-shown").count(), 1);
});
