import assert from "node:assert/strict";
import test from "node:test";
import { findChrome } from "../../perf/perf.mjs";
import { loadPlaywright } from "../../verify/shoot.mjs";

test("simulator pane shows its heading and a focused pipeline graphic", async t => {
  const url = process.env.CRACKTRO_SIMULATORS_URL;
  if (!url) return t.skip("Set CRACKTRO_SIMULATORS_URL to an isolated scaffold preview.");
  const chromium = await loadPlaywright();
  const browser = await chromium.launch({ executablePath: findChrome() || chromium.executablePath(), headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const spatial = new URL(url);
  spatial.searchParams.set("layout", "spatial");
  spatial.hash = "feature-simulators";
  await page.goto(spatial.href);
  const frame = page.locator('[data-cr-frame="feature-simulators"]');
  await frame.locator('[data-cr-part="visual"]').first().waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').count(), 1);
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('svg[data-cr-part="visual"] path').count() > 0, true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);

  const grid = new URL(url);
  grid.searchParams.set("layout", "grid");
  grid.hash = "feature-simulators";
  await page.goto(grid.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-simulator-card").first().waitFor();
  assert.equal(await slide.locator(".ct-simulator-card").count(), 6);
  assert.deepEqual(await slide.locator(".ct-simulator-card").evaluateAll(cards => cards.map(card => card.getAttribute("href"))),
    ["#feature-simulation", "#agents", "#dynamics", "#experiments", "#pde1d", "#feature-uas-explorer"]);
  assert.equal(await slide.locator(".ct-simulator-card svg").isVisible(), true);
  await slide.locator(".ct-simulator-card").first().click();
  await page.waitForURL(/#feature-simulation$/);
});
