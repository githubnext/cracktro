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

test("release workflow previews its test gate without changing grid builds", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-release-workflow-${randomUUID()}`);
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
  url.hash = "release-workflow";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="release-workflow"]');
  const visual = frame.locator('svg.ct-rw-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual(await visual.locator("text").allTextContents(), ["Dispatch", "Tests", "Tag"]);
  assert.ok((await visual.boundingBox()).width >= (await frame.boundingBox()).width * .8);
  if (process.env.RELEASE_WORKFLOW_CAPTURE) await page.screenshot({ path: process.env.RELEASE_WORKFLOW_CAPTURE });

  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-rw-yml").waitFor();
  assert.equal(await slide.locator(".ct-rw-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await slide.locator(".ct-rw-stage").count(), 4);
  const stepTo = async (key, step) => {
    await page.keyboard.press(key);
    await slide.and(page.locator(`[data-step="${step}"]`)).waitFor();
  };
  await stepTo("ArrowRight", 1);
  assert.equal(await slide.locator('[data-s="1"]').isVisible(), true);
  await stepTo("ArrowRight", 2);
  const gate = slide.locator('[data-s="2"]');
  assert.equal(await gate.isVisible(), true);
  assert.deepEqual(await gate.locator(".ct-rw-chips span").allTextContents(), ["fast suite", "no browser tests"]);
  await stepTo("ArrowLeft", 1);
  await gate.waitFor({ state: "hidden" });
});
