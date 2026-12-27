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

test("preview and publish has a cold spatial graphic and unchanged grid steps", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-preview-publish-${randomUUID()}`);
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
  url.hash = "preview-and-publish";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="preview-and-publish"]');
  const visual = frame.locator('svg.ct-pp-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual(await visual.locator("text").allTextContents(), ["PREVIEW", "PUBLISHED"]);
  const graphicBox = await visual.boundingBox(), frameBox = await frame.boundingBox();
  if (process.env.CRACKTRO_PP_CAPTURE) await page.screenshot({ path: process.env.CRACKTRO_PP_CAPTURE });
  assert.ok(graphicBox.width >= frameBox.width * .7, JSON.stringify({ graphicBox, frameBox }));
  assert.ok(graphicBox.x >= frameBox.x && graphicBox.x + graphicBox.width <= frameBox.x + frameBox.width);

  await page.locator('[data-preview="preview-and-publish"]').click();
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-pp-box").first().waitFor();
  assert.equal(await slide.locator(".ct-pp-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  await slide.locator(".ct-pp-box").first().waitFor();
  assert.equal(await slide.locator(".ct-pp-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  for (let step = 1; step <= 4; step++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(expected => window.CracktroDeck.deck().state().steps[0] === expected, step);
  }
  assert.equal(await slide.locator(".ct-pp-o .ct-pp-mo .live").evaluate(el => getComputedStyle(el).opacity), "1");
  for (let step = 3; step >= 0; step--) {
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(expected => window.CracktroDeck.deck().state().steps[0] === expected, step);
  }
});
