import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { gradeSoundtrack } from "../soundtrack-grade.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("ambient studies: live and still pixels, queue steps, export and instanced displacement", { timeout: 60000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "no-preference" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const url = `http://127.0.0.1:${server.address().port}/ambient/examples/`;
  await page.addInitScript(() => {
    window.audioStarts = 0;
    window.roomStarts = 0;
    for (const type of [OscillatorNode, AudioBufferSourceNode]) {
      const start = type.prototype.start;
      type.prototype.start = function (...args) {
        window.audioStarts++;
        if (this instanceof AudioBufferSourceNode && this.loop) window.roomStarts++;
        return start.apply(this, args);
      };
    }
  });
  await page.goto(url);
  const active = page.locator(".slide.active");
  const next = () => page.keyboard.press("Alt+ArrowRight");
  async function checkScore() {
    const { score, slides } = await page.evaluate(() => {
      const deck = CracktroDeck.deck();
      return { score: deck.soundState().score, slides: deck.list() };
    });
    const grade = gradeSoundtrack(score, { slides, dwell: 30 });
    assert.equal(grade.verdict, "needs-listening", JSON.stringify(grade.failures));
    assert.deepEqual(grade.warnings, []);
  }
  async function compare(selector) {
    const image = active.locator(selector);
    // Isolate the artwork from sub-pixel rounding in the slide's radial gradient.
    const pixels = () => image.screenshot({ style: ".standby .art { background: #101923; }" });
    await image.waitFor();
    await delay(900);
    const first = await pixels();
    await delay(300);
    assert.ok(!first.equals(await pixels()), `expected live motion: ${selector}`);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => {
      const deck = CracktroDeck.deck();
      return CracktroDeck.reducedMotion() && deck.slides[deck.current()].remaining() === 0;
    });
    const still = await pixels();
    await delay(300);
    assert.ok(still.equals(await pixels()), `expected neutral pixels: ${selector}`);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
  await compare(".art svg");
  await checkScore();
  const music = active.getByRole("button", { name: /Music/ });
  assert.equal(await page.evaluate(() => window.audioStarts), 0);
  assert.equal(await music.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => window.audioStarts >= 3);
  assert.equal(await music.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("ArrowRight");
  await active.locator('[data-cr-ambient][style*="--ambient-strength: 0;"]').first().waitFor();
  await page.waitForFunction(() => window.audioStarts >= 7);
  await next();
  await compare(".art[data-rendered] canvas");
  assert.equal(await page.evaluate(() => window.roomStarts), 1, "the air layer crosses the cut without restarting");
  await page.keyboard.press("m");
  const mutedStarts = await page.evaluate(() => window.audioStarts);
  assert.equal(await music.getAttribute("aria-pressed"), "false");
  await next();
  await active.getByText("0 busy / 0 waiting").waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await active.getByText("3 busy / 13 waiting").waitFor();
  await active.locator('#motor0[style*="--ambient-strength:"]:not([style*="--ambient-strength: 0;"])').waitFor();
  await next();
  await compare(".art canvas");
  const resume = Promise.withResolvers();
  await page.route("**/sim/work-queue.js", async route => {
    await resume.promise;
    await route.continue();
  }, { times: 1 });
  await page.keyboard.press("Alt+ArrowLeft");
  try {
    await active.getByText("Sampling queue…").waitFor();
    await active.locator('#motor0[data-on="false"][style*="--ambient-strength: 0;"]').waitFor();
  } finally { resume.resolve(); }
  await active.getByText("3 busy / 13 waiting").waitFor();
  await next();
  await page.keyboard.press("s");
  const share = page.locator("dialog.cr-shr");
  await share.locator('input[value="pdf"]').check({ force: true });
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 25000 }),
    share.getByRole("button", { name: "Download PDF" }).click()]);
  assert.match((await readFile(await download.path())).toString("latin1"), /\/Type \/Pages \/Kids \[[^\]]+\] \/Count 4\b/);
  assert.equal(await page.evaluate(() => window.audioStarts), mutedStarts);
  await page.goto(`${url}?bench#gpu-1000`);
  await compare(".art[data-rendered] canvas");
  await checkScore();
  assert.deepEqual(errors, []);
});
