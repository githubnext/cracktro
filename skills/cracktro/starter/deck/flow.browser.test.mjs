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

test("flow previews packet lanes before entry and preserves the grid shader", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-flow-${randomUUID()}`);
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
  const frame = page.locator('[data-cr-frame="flow"]');
  const visual = frame.locator('svg.ct-flow-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.equal(await visual.locator("g").count(), 7);
  assert.ok((await visual.boundingBox()).width >= (await frame.boundingBox()).width * .8);
  assert.equal(await frame.locator(".plot canvas").count(), 0);
  if (process.env.FLOW_CAPTURE) await page.screenshot({ path: process.env.FLOW_CAPTURE });
  await page.locator('[data-preview="flow"]').click();
  await page.keyboard.press("Escape");
  await visual.waitFor();

  url.searchParams.set("layout", "grid");
  url.hash = "flow";
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".plot canvas").waitFor();
  assert.equal(await slide.locator(".ct-flow-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await slide.locator("h1").innerText(), "Same speed.\nMore data.");
  assert.equal(await slide.locator(".endpoints").innerText(), "SENDER →\n→ RECEIVER");
  assert.match(await slide.locator(".reading").innerText(), /THROUGHPUT INDEX\s+\d+ \/ 100/);
  assert.equal(await slide.locator(".meter").count(), 1);
  assert.deepEqual(errors, []);
});
