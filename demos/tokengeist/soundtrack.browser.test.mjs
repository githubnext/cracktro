import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { launchBrowser, loadPlaywright, soundtrackMeter, walkSlides, withDeckPage } from "../../skills/cracktro/verify/shoot.mjs";

test("Ghost Print follows the identity of the retained sources, not their count", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());
  const url = `http://127.0.0.1:${server.address().port}/demos/tokengeist/`;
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
  await page.goto(url + "?score=1#trace-lab");
  await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
  const button = page.getByRole("button", { name: "Score", exact: true });
  const meter = await soundtrackMeter(page);
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  assert.equal(await meter.evaluate(level => level()), undefined);
  await button.click();
  const check = async (build, cap) => {
    await page.waitForFunction(({ level, build, cap }) => level(330) > -68 &&
      (build ? level(220) > -68 : level(220) < -85) &&
      (cap ? level(494) > -68 : level(494) < -85), { level: meter, build, cap });
    const levels = await meter.evaluate(level => [220, 330, 494].map(f => Math.round(level(f))));
    t.diagnostic(`Build ${build}, cap ${cap}: A3 E4 B4 (dB) ${levels.join(", ")}`);
  };
  await check(false, false);
  const depth = page.getByRole("combobox", { name: "Depth limit" });
  const cutoff = page.getByRole("combobox", { name: "Relative cutoff" });
  await depth.selectOption("3");
  await check(false, true);
  await depth.selectOption("4");
  await check(true, true);
  await cutoff.selectOption("95");
  await check(true, false);
  await cutoff.selectOption("90");
  await check(true, true);
  await button.click();
  await page.waitForFunction(level => level() < -100, meter);
  await page.keyboard.press("m");
  await check(true, true);
  await page.keyboard.press("Alt+ArrowRight");
  await page.waitForURL("**#reported-results");
  await page.waitForFunction(level => level() < -100, meter);
  assert.equal(await button.getAttribute("aria-pressed"), "true");
});
