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

test("cold spatial panels show finished ink without starting the surface scene", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const preview = await workspace(["preview", "demos/wanninkhof", "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: "no-preference" });
  t.after(() => page.close());
  await page.goto(`${preview.url}?layout=spatial#title`);
  await page.locator('.stage[data-layout="spatial"]').waitFor();
  await page.keyboard.press("ArrowRight");
  await page.locator(".slide[data-cr-frame='surface'] [data-cr-part='visual']").first().waitFor();
  assert.equal(await page.locator(".surface-view canvas").count(), 0, "browsing spreads must not start the 3D scene");

  await page.goto(`${preview.url}?layout=spatial#fetch`);
  await page.locator('.stage[data-layout="spatial"]').waitFor();

  // #lakes shares the Field checks spread with #fetch but hasn't been entered.
  const lakes = page.locator(".slide[data-cr-frame='lakes']");
  await lakes.locator("[data-cr-part='visual']").waitFor();
  assert.equal(await lakes.evaluate(el => el.classList.contains("active")), false);
  const ink = await lakes.evaluate(el => [...el.querySelectorAll(".show:not([aria-hidden='true']) :is(.draw,.reveal), .show.reveal:not([aria-hidden='true'])")]
    .map(node => ({ opacity: getComputedStyle(node).opacity, offset: getComputedStyle(node).strokeDashoffset })));
  assert.ok(ink.length > 0, "lakes must have visible reveal layers at step 0");
  for (const { opacity, offset } of ink) {
    assert.equal(opacity, "1", "a cold panel must show its revealed layers");
    if (offset !== "0px" && offset !== "0") assert.fail(`a cold panel must show finished traces, got ${offset}`);
  }
});
