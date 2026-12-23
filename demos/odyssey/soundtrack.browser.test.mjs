import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../../skills/cracktro/perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("Sideband stays opt-in and loses only the upper voice in the radio shadow", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(7500);
  const url = `http://127.0.0.1:${server.address().port}/demos/odyssey/`;
  const button = page.getByRole("button", { name: "Score", exact: true });
  await page.goto(url + "#radio-shadow");
  await page.keyboard.press("m");
  assert.equal(await button.count(), 0);
  assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().available), false);

  await page.goto(url + "?score=1#radio-shadow");
  await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  await page.evaluate(() => {
    // Measure the actual mix going to the speakers, not just the declared gains.
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        const analyser = this.context.createAnalyser();
        analyser.fftSize = 4096;
        analyser.smoothingTimeConstant = 0;
        connect.call(this, analyser);
        const bins = new Float32Array(analyser.frequencyBinCount);
        window.level = hz => {
          analyser.getFloatFrequencyData(bins);
          return bins[Math.round(hz * analyser.fftSize / this.context.sampleRate)];
        };
      }
      return connect.call(this, dest, ...args);
    };
  });
  await button.click();
  await page.waitForFunction(() => level(131) > -65 && level(392) > -65);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => level(131) > -65 && level(392) < -75);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => level(131) > -65 && level(392) > -65);
  await page.keyboard.press("m");
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  await page.waitForFunction(() => level(131) < -100 && level(392) < -100);
});
