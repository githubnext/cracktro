import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { launchBrowser, loadPlaywright, soundtrackMeter, walkSlides, withDeckPage } from "../../skills/cracktro/verify/shoot.mjs";

test("Carbon Copy keeps the handover pinned while the margin changes", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());
  const url = `http://127.0.0.1:${server.address().port}/demos/self-determination/`;
  await withDeckPage({ url, browser }, async (page, slides) => {
    await page.keyboard.press("m");
    assert.equal(await page.locator(".cr-score-button").count(), 0);
    const count = await walkSlides(page, slides, { async visit() {
      assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().available), false);
    } });
    t.diagnostic(`Silent traversal: ${slides.length} slides, ${count} states`);
  });

  const page = await browser.newPage();
  page.setDefaultTimeout(7500);
  await page.goto(url + "?score=1#support");
  await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
  const button = page.getByRole("button", { name: "Score", exact: true });
  const meter = await soundtrackMeter(page);
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  assert.equal(await meter.evaluate(level => level()), undefined);
  await button.click();
  assert.equal(await button.getAttribute("aria-pressed"), "true");
  const check = async (name, hz) => {
    assert.equal(await page.getByRole("button", { name, exact: true }).getAttribute("aria-pressed"), "true");
    await page.waitForFunction(({ level, hz }) => level(196) > -65 && level(hz) > -65 &&
      [294, 247, 330].every(f => f === hz || level(f) < level(hz) - 16), { level: meter, hz });
    const levels = await meter.evaluate(level => [196, 294, 247, 330].map(f => Math.round(level(f))));
    t.diagnostic(`${name} G3 D4 B3 E4 (dB): ${levels.join(", ")}`);
  };
  await check("Autonomy", 294);
  await page.keyboard.press("ArrowRight");
  await check("Competence", 247);
  await page.getByRole("button", { name: "Relatedness", exact: true }).click();
  await check("Relatedness", 330);
  await page.keyboard.press("m");
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  await page.waitForFunction(level => level() < -100, meter);
  await button.click();
  await check("Relatedness", 330);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(level => level() < -100, meter);
  assert.equal(await button.getAttribute("aria-pressed"), "true");
});
