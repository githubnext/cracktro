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

test("the graph has a cold spatial illustration and retains its live grid tour", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-graph-${randomUUID()}`);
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
  url.hash = "feature-graph";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="feature-graph"]');
  const visual = frame.locator('svg.ct-graph-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.equal(await visual.locator("circle").count(), 10);
  const graphicBox = await visual.boundingBox(), frameBox = await frame.boundingBox();
  assert.ok(graphicBox.width >= frameBox.width * .7);
  assert.ok(graphicBox.x >= frameBox.x && graphicBox.x + graphicBox.width <= frameBox.x + frameBox.width,
    "the whole network must fit inside the pane");
  if (process.env.CRACKTRO_GRAPH_CAPTURE_DIR) {
    await page.screenshot({ path: resolve(process.env.CRACKTRO_GRAPH_CAPTURE_DIR, "graph-spatial.png") });
  }

  await page.locator('[data-preview="feature-graph"]').click();
  await page.locator(".cg-screen .cg").waitFor();
  assert.equal(await page.locator(".slide.active .ct-graph-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  await page.locator(".cg-screen .cg").waitFor();
  assert.equal(await page.locator(".slide.active .ct-graph-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.deepEqual(await page.locator(".slide.active .ct-graph-counts span").allTextContents(),
    ["1,937 Go files", "11,120 call dependencies"]);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 1);
  assert.deepEqual(await page.evaluate(() => window.CracktroDeck.deck().state().steps), [1, 5]);
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 0);
});
