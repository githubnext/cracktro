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

test("relief previews its terrain before entry and preserves the grid scene and steps", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-relief-${randomUUID()}`);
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
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const url = new URL(server.url);
  url.searchParams.set("layout", "spatial");
  url.hash = "feature-shaders";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="relief"]');
  const visual = frame.locator('svg.ct-relief-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.ok((await visual.boundingBox()).height >= (await frame.boundingBox()).height * .4);
  assert.equal(await frame.locator(".plot canvas").count(), 0);
  if (process.env.RELIEF_CAPTURE) await page.screenshot({ path: process.env.RELIEF_CAPTURE });
  await page.locator('[data-preview="relief"]').click();
  await page.keyboard.press("Escape");
  await visual.waitFor();

  url.searchParams.set("layout", "grid");
  url.hash = "relief";
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".plot canvas").waitFor();
  assert.equal(await slide.locator(".ct-relief-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await slide.locator("h1").innerText(), "Same map.\nMore relief.");
  assert.match(await slide.locator(".reading").innerText(), /Vertical scale\s+\d+\.\d+×/i);
  assert.deepEqual(await page.evaluate(() => window.CracktroDeck.deck().state().steps), [0, 2]);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 1);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 2);
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 1);
  assert.deepEqual(errors, []);
});
