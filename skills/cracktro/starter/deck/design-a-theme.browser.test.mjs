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

test("theme design has a cold spatial illustration and preserves grid steps", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-theme-${randomUUID()}`);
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
  url.hash = "design-a-theme";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="design-a-theme"]');
  const visual = frame.locator('svg.ct-th-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual(await visual.locator("text").allTextContents(), ["SKIN", "Features", "Build", "Move", "Show"]);
  const graphicBox = await visual.boundingBox(), frameBox = await frame.boundingBox();
  assert.ok(graphicBox.width >= frameBox.width * .7, JSON.stringify({ graphicBox, frameBox }));
  assert.ok(graphicBox.x >= frameBox.x && graphicBox.x + graphicBox.width <= frameBox.x + frameBox.width);
  if (process.env.CRACKTRO_THEME_CAPTURE) await page.screenshot({ path: process.env.CRACKTRO_THEME_CAPTURE });

  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-th-mini").waitFor();
  assert.equal(await slide.locator(".ct-th-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  for (let step = 1; step <= 5; step++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(expected => window.CracktroDeck.deck().state().steps[0] === expected, step);
    if (step === 1) assert.equal(await slide.locator(".ct-th-mini.bg").count(), 1);
    if (step === 2) assert.equal(await slide.locator(".ct-th-mini.ui").count(), 1);
    if (step === 3) assert.equal(await slide.locator(".ct-th-mini.snd").count(), 1);
    if (step === 4) assert.equal(await slide.locator(".ct-th-tile.bg.ui").count(), 4);
    if (step === 5) assert.equal(await slide.locator(".ct-th-try").isVisible(), true);
  }
  const skin = await page.evaluate(() => window.CracktroDeck.deck().skin());
  await page.keyboard.press("t");
  await page.waitForFunction(previous => window.CracktroDeck.deck().skin() !== previous, skin);
  for (let step = 4; step >= 0; step--) {
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(expected => window.CracktroDeck.deck().state().steps[0] === expected, step);
  }
  assert.equal(await slide.locator(".ct-th-mini.bg, .ct-th-tile.bg").count(), 0);
});
