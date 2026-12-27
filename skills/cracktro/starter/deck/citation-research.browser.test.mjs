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

test("research citation has a cold spatial illustration and retains the grid slide", async t => {
  const root = resolve(`.cracktro-citation-research-${randomUUID()}`);
  mkdirSync(root);
  const oldTmp = process.env.TMPDIR;
  process.env.TMPDIR = process.cwd();
  t.after(() => {
    if (oldTmp === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = oldTmp;
    rmSync(root, { recursive: true, force: true });
  });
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
  const chromium = await loadPlaywright();
  const browser = await chromium.launch({
    executablePath: findChrome() || chromium.executablePath(), headless: true, args: TEST_STORAGE_ARGS,
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const url = new URL(server.url);
  url.searchParams.set("layout", "spatial");
  url.hash = "citation-research";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="citation-research"]');
  const visual = frame.locator('svg.ct-citation-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.equal(await visual.locator("rect").count(), 2);
  assert.ok((await visual.boundingBox()).width >= (await frame.boundingBox()).width * .8);
  await page.locator('[data-preview="citation-research"]').click();
  await page.keyboard.press("Escape");
  await visual.waitFor();

  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-citation-stat").waitFor();
  assert.equal(await slide.locator(".ct-citation-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await slide.locator(".ct-citation-stat").textContent(), "50%");
  assert.match(await slide.locator(".ct-citation-finding").textContent(), /sources didn’t back up the whole answer/);
  assert.match(await slide.locator(".ct-code").textContent(), /locator: page 6465/);
  assert.match(await slide.locator(".ct-citation-prompt").textContent(), /Gao et al\. \(2023\)/);
  assert.deepEqual(errors, []);
});
