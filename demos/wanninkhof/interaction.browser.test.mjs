import assert from "node:assert/strict";
import { test } from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("the gust-lab surplus stays inside its result card at the slider maximum", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const preview = await workspace(["preview", "demos/wanninkhof", "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.goto(`${preview.url}#gust-lab`);

  const slide = page.locator(".slide.active");
  const slider = slide.getByRole("slider");
  await slider.focus();
  await slider.press("End");
  assert.equal(await slider.inputValue(), "6");
  await page.getByRole("button", { name: "Next step" }).click();

  const delta = slide.locator(".delta");
  assert.equal(await delta.textContent(), "+11.16 cm/h vs steady");
  const [cardBox, deltaBox] = await Promise.all([
    slide.locator("[data-result-card]").boundingBox(),
    delta.boundingBox(),
  ]);
  assert.ok(cardBox && deltaBox, "the result card and surplus must be rendered");
  assert.ok(deltaBox.x >= cardBox.x + 8, "the surplus must not escape the card's left edge");
  assert.ok(deltaBox.x + deltaBox.width <= cardBox.x + cardBox.width - 8,
    "the surplus must not escape the card's right edge");
  await page.getByRole("button", { name: "Reset" }).click();
  assert.equal(await slider.inputValue(), "4");
  assert.equal(await delta.textContent(), "+4.96 cm/h vs steady");
});
