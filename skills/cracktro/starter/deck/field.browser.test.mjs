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

test("field previews its contours before entry and retains the live grid shader", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-field-${randomUUID()}`);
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
  const frame = page.locator('[data-cr-frame="field"]');
  const visual = frame.locator('svg.ct-field-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.equal(await visual.locator("circle").count(), 4);
  assert.ok((await visual.boundingBox()).height >= (await frame.boundingBox()).height * .4);
  assert.equal(await frame.locator(".plot canvas").count(), 0);
  if (process.env.FIELD_CAPTURE) await page.screenshot({ path: process.env.FIELD_CAPTURE });
  await page.locator('[data-preview="field"]').click();
  await page.keyboard.press("Escape");
  await visual.waitFor();

  url.searchParams.set("layout", "grid");
  url.hash = "field";
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".plot canvas").waitFor();
  assert.equal(await slide.locator(".ct-field-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await slide.locator("h1").innerText(), "Two peaks.\nOne saddle.");
  await slide.locator(".reading").getByText(/Highlight\s+\d+\.\d+ \/ 1\.00/i).waitFor();
  assert.deepEqual(errors, []);
});
