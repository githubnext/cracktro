import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { launchBrowser, loadPlaywright, walkSlides, withDeckPage } from "../../skills/cracktro/verify/shoot.mjs";

test("One Strand follows the urn's changing shares, not the presenter step", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());
  const url = `http://127.0.0.1:${server.address().port}/demos/path-dependence/`;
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
  await page.goto(url + "?score=1#urn-lab");
  await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
  const button = page.getByRole("button", { name: "Score", exact: true });
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  const meter = await page.evaluateHandle(() => {
    const connect = AudioNode.prototype.connect;
    let analyser, bins;
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        AudioNode.prototype.connect = connect;
        analyser = this.context.createAnalyser();
        analyser.fftSize = 8192;
        analyser.smoothingTimeConstant = 0;
        bins = new Float32Array(analyser.frequencyBinCount);
        connect.call(this, analyser);
      }
      return connect.call(this, dest, ...args);
    };
    return hz => {
      if (!analyser) return;
      analyser.getFloatFrequencyData(bins);
      return bins[Math.round(hz * analyser.fftSize / analyser.context.sampleRate)];
    };
  });
  const report = async name => {
    const levels = await meter.evaluate(level => [147, 220, 262, 349, 392].map(hz => Math.round(level(hz))));
    t.diagnostic(`${name} A-E (dB): ${levels.join(", ")}`);
  };
  const quiet = () => page.waitForFunction(level => [147, 220, 262, 349, 392].every(hz => level(hz) < -100), meter);
  await button.click();
  await page.waitForFunction(level => [147, 220, 262, 349].every(hz => level(hz) > -68) && level(392) < -85, meter);
  await report("Equal");
  const advanceRun = async () => {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelectorAll(".ul-tick.on").length === 240);
  };
  await advanceRun();
  await page.waitForFunction(level => level(262) > level(147) + 20, meter);
  await report("Strong, seed 1");
  await advanceRun();
  await page.waitForFunction(level => level(147) > level(262) + 20, meter);
  await report("Strong, seed 7");
  await advanceRun();
  await page.waitForFunction(level => level(147) > -60 && level(392) < -80, meter);
  await report("Strong, late entrant");
  await advanceRun();
  await page.waitForFunction(level => level(262) > -65 && level(392) > -74, meter);
  await report("Weak, late entrant");
  await page.getByRole("button", { name: "strong", exact: true }).click();
  await page.waitForFunction(level => level(147) > level(262) + 20 && level(392) < -80, meter);
  await report("Manual strong");
  await page.keyboard.press("m");
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  await quiet();
  await button.click();
  await page.waitForFunction(level => level(147) > -60, meter);
  await page.keyboard.press("Alt+ArrowRight");
  await quiet();
  await page.evaluate(() => {
    const deck = CracktroDeck.deck();
    deck.go(deck.list().find(s => s.id === "break-the-path").index);
    for (let i = 0; i < 4; i++) deck.step(1);
  });
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(level => [147, 220, 262, 349].every(hz => level(hz) > -78), meter);
  await quiet();
});
