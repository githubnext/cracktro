import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startPreview } from "../../serve.mjs";
import { findChrome, TEST_STORAGE_ARGS } from "../../perf/perf.mjs";
import { loadPlaywright } from "../../verify/shoot.mjs";

test("voice flow has a cold spatial graphic and preserves grid steps", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-voice-preview-${randomUUID()}`);
  mkdirSync(root);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", root]);
  execFileSync(process.execPath, [
    fileURLToPath(new URL("../../scaffold.mjs", import.meta.url)), "--dir", "tutorial",
  ], { cwd: root, stdio: "pipe" });
  const server = await startPreview({ cwd: root, dir: "tutorial", port: 0 });
  t.after(() => {
    server.server.closeAllConnections();
    return new Promise(resolve => server.server.close(resolve));
  });
  assert.equal((await fetch(server.url)).status, 200);
  const browser = await chromium.launch({
    executablePath: findChrome() || chromium.executablePath(), headless: true, args: TEST_STORAGE_ARGS,
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const url = new URL(server.url);
  url.searchParams.set("layout", "spatial");
  url.hash = "how-the-voice-works";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="how-the-voice-works"]');
  const visual = frame.locator("svg.ct-vo-spatial[data-cr-part=visual]");
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual(await visual.locator("text").allTextContents(),
    ["Captions", "Fingerprint", "Match → recording", "Changed → browser voice"]);
  const graphicBox = await visual.boundingBox(), frameBox = await frame.boundingBox();
  assert.ok(graphicBox.width >= frameBox.width * .7);
  assert.ok(graphicBox.x >= frameBox.x && graphicBox.x + graphicBox.width <= frameBox.x + frameBox.width);
  if (process.env.CRACKTRO_VOICE_PREVIEW_CAPTURE) await page.screenshot({ path: process.env.CRACKTRO_VOICE_PREVIEW_CAPTURE });

  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-vo").waitFor();
  assert.equal(await slide.locator(".ct-vo-spatial").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await slide.locator(".ct-vo-lines li").count(), 4);
  for (let step = 1; step <= 4; step++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(expected => window.CracktroDeck.deck().state().steps[0] === expected, step);
    if (step === 3) {
      assert.equal(await slide.locator(".ct-vo.stale").count(), 1);
      assert.equal(await slide.locator(".ct-vo-sign").textContent(), "≠");
    }
  }
  assert.equal(await slide.locator(".ct-vo.fresh").count(), 1);
  assert.equal(await slide.locator(".ct-vo-sign").textContent(), "=");
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 3);
  assert.equal(await slide.locator(".ct-vo.stale").count(), 1);
});
