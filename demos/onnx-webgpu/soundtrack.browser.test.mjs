import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../../skills/cracktro/perf/perf.mjs";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { gradeSoundtrack } from "../../skills/cracktro/soundtrack-grade.mjs";
import { soundtrackSlides } from "../../skills/cracktro/verify/soundtrack-slides.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("Return Path adds the handoff voice and falls silent for the benchmark", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(7500);
  const url = `http://127.0.0.1:${server.address().port}/demos/onnx-webgpu/`;
  const preview = await startPreview({ dir: fileURLToPath(new URL("./", import.meta.url)),
    serve: fileURLToPath(new URL("../../", import.meta.url)), port: 0 });
  t.after(() => preview.server.close());
  for (const base of [url, preview.url]) {
    const { score, slides } = await soundtrackSlides({ browser, url: `${base}?score=1`, score: true });
    assert.equal(slides.some(s => s.id === "ontology" && s.quiet), base === preview.url);
    assert.deepEqual(gradeSoundtrack(score, { slides, dwell: 10 }).failures, []);
  }
  const button = page.getByRole("button", { name: "Score", exact: true });
  await page.goto(url + "#chunked-default");
  await page.keyboard.press("m");
  assert.equal(await button.count(), 0);
  assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().available), false);

  await page.goto(url + "?score=1#chunked-default");
  await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  await page.evaluate(() => {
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
  await page.waitForFunction(() => level(247) > -65 && level(370) < -80);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => level(247) > -65 && level(370) > -65);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => level(247) < -100 && level(370) < -100);
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => level(247) > -65 && level(370) > -65);
  await page.keyboard.press("m");
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  await page.waitForFunction(() => level(247) < -100 && level(370) < -100);
});
