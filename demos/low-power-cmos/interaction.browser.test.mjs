import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("the voltage lab works with presenter steps, keyboard controls, and Reading view", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const preview = await workspace(["preview", "demos/low-power-cmos", "--root", root, "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(`${preview.url}#square-law`);

  const slide = page.locator(".slide.active");
  const slider = slide.getByRole("slider", { name: "Supply voltage" });
  const status = slide.locator("output");
  const points = slide.locator("circle[data-cr-chart-mark]:visible");
  await slider.waitFor();
  assert.equal(await status.innerText(), "2.5 V");
  assert.equal(await points.count(), 1, "only the reference point is shown during prediction");
  await page.keyboard.press("ArrowRight");
  assert.equal(await status.innerText(), "2.5 V · 25% energy");
  assert.equal(await points.count(), 2, "the reference and calculated energy are the only points");

  await slider.press("End");
  assert.equal(await status.innerText(), "5.0 V · 100% energy");
  await slider.press("ArrowLeft");
  assert.equal(await status.innerText(), "4.9 V · 96% energy");
  await slider.blur();
  await page.keyboard.press("i");
  await page.locator('[data-cr-panel="square-law"]').waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".stage[data-overview]").waitFor();
  await page.keyboard.press("Enter");
  await page.keyboard.press("i");
  await page.locator('.stage[data-layout="grid"]').waitFor();
  assert.equal(await status.innerText(), "4.9 V · 96% energy");
  await slide.getByRole("button", { name: "Reset voltage" }).click();
  assert.equal(await status.innerText(), "2.5 V · 25% energy");

  await page.keyboard.press("ArrowLeft");
  assert.equal(await status.innerText(), "2.5 V");

  await page.goto(`${preview.url}?view=reading#square-law`);
  const reader = page.getByRole("main", { name: "Low vision reading view" });
  await reader.getByRole("heading", { name: "What if we halve the voltage?" }).waitFor();
  await reader.getByText(/This is energy per switching event, not total chip power/).waitFor();
  await reader.getByRole("heading", { name: "Closed captions" }).waitFor();
  await reader.getByRole("button", { name: "Next slide" }).click();
  await reader.getByRole("heading", { name: "Will lower voltage meet the deadline?" }).waitFor();
});

test("the final layout comparison keeps its design and voltage labels separate", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const preview = await workspace(["preview", "demos/low-power-cmos", "--root", root, "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  await page.goto(`${preview.url}#silicon-receipt`);
  const slide = page.locator(".slide.active");
  await slide.getByText("Basic", { exact: true }).waitFor();
  assert.equal(await page.locator('[data-cr-pending="routes"]').count(), 1);
  const layers = await page.evaluate(() => CracktroDeck.deck().soundState().score.slides);
  assert.equal(layers.routes.relay.instrument, "mechanical");
  assert.deepEqual(layers["silicon-receipt"], layers.routes);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  const design = slide.getByText("Parallel + pipeline", { exact: true });
  const voltage = slide.getByText("2.0 V", { exact: true });
  await design.waitFor();
  const designBox = await design.boundingBox();
  const voltageBox = await voltage.boundingBox();
  assert.ok(designBox && voltageBox, "both labels are visible");
  assert.ok(designBox.x + designBox.width + 4 <= voltageBox.x, "design and voltage labels do not overlap");
});
