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

test("comparison has a cold spatial graphic and retains grid focus steps", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-runtime-parts-${randomUUID()}`);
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
  url.hash = "runtime-slide-parts";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="runtime-slide-parts"]');
  const visual = frame.locator('svg.ct-rp-spatial[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual(await visual.locator("text").allTextContents(),
    ["Before · 8 reads", "8 candidate rows", "After · 1 shared read", "8 candidate rows"]);
  assert.equal(await visual.locator("rect").count(), 25);
  const graphicBox = await visual.boundingBox(), frameBox = await frame.boundingBox();
  assert.ok(graphicBox.width >= frameBox.width * .7);
  assert.ok(graphicBox.x >= frameBox.x && graphicBox.x + graphicBox.width <= frameBox.x + frameBox.width);
  if (process.env.CRACKTRO_RUNTIME_PARTS_CAPTURE) await page.screenshot({ path: process.env.CRACKTRO_RUNTIME_PARTS_CAPTURE });

  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".cr-compare").waitFor();
  assert.equal(await slide.locator(".ct-rp-spatial").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.deepEqual(await slide.locator(".cr-compare-side figcaption").allTextContents(), ["Before", "After"]);
  assert.equal(await slide.locator('[data-compare-id="before"]').getAttribute("aria-current"), "step");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 1);
  assert.equal(await slide.locator('[data-compare-id="after"]').getAttribute("aria-current"), "step");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 2);
  assert.match(await slide.locator(".ct-rp-proof").textContent(), /same eight-row batch/);
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 1);
  assert.equal(await slide.locator(".ct-rp-proof").textContent(), "");
});
