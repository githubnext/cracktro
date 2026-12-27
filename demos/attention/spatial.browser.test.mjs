import assert from "node:assert/strict";
import test from "node:test";
import { TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("Attention spreads reframe the same live steps and query", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/attention", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const stage = page.locator(".stage");
  const frame = stage.locator(".slide.active");
  const state = () => page.evaluate(() => {
    const { id, steps } = CracktroDeck.deck().state();
    return [id, steps, location.hash];
  });
  const panels = () => page.locator("[data-preview]").evaluateAll(nodes => nodes.map(node => node.dataset.preview));

  await page.goto(`${url}#attention`);
  await stage.locator(".attention-example.active").waitFor();
  await page.locator('.stage[data-layout="grid"]').waitFor();
  const alternate = frame.getByRole("button", { name: "q = [0, 1]", exact: true });
  await alternate.click();
  await page.keyboard.press("ArrowRight");
  const start = await state();
  assert.deepEqual(start, ["attention", [1, 5], "#attention"]);
  await page.keyboard.press("i");
  await page.locator('.stage[data-layout="spatial"] [data-cr-panel="attention"]').waitFor();
  await page.keyboard.press("Escape");
  await page.locator('[data-preview="attention"][aria-current="true"]').waitFor();
  assert.deepEqual(await panels(), ["mechanism", "bottleneck", "attention"]);
  const overview = stage.locator('[data-cr-frame="attention"][data-cr-reframe]');
  assert.equal(await overview.locator('h2[data-cr-part="title"]').isVisible(), true);
  assert.equal(await overview.locator('svg[data-cr-part="visual"]').isVisible(), true);
  await page.keyboard.press("ArrowRight");
  await page.locator('[data-preview="multi-head"][aria-current="true"]').waitFor();
  assert.deepEqual(await panels(), ["multi-head", "architecture"]);
  const coldHeads = page.locator('[data-cr-frame="multi-head"] [data-cr-part="visual"]');
  assert.equal(await coldHeads.isVisible(), true);
  assert.equal(await coldHeads.locator(".head-weight:visible").count(), 0);
  assert.deepEqual(await state(), start);
  await page.keyboard.press("ArrowLeft");
  await page.locator('[data-preview="attention"][aria-current="true"]').waitFor();
  await page.keyboard.press("Enter");
  await stage.locator('[data-cr-panel="attention"]').waitFor();
  assert.deepEqual(await state(), start);
  assert.equal(await alternate.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("ArrowRight");
  assert.deepEqual(await state(), ["attention", [2, 5], "#attention"]);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("i");
  await page.locator('.stage[data-layout="grid"]').waitFor();
  assert.deepEqual(await state(), start);
  assert.equal(await alternate.getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
});
