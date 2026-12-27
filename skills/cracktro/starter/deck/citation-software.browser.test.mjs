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

test("software citation has a cold spatial illustration and retains the grid slide", async t => {
  const root = resolve(`.cracktro-citation-software-${randomUUID()}`);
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
  url.hash = "citation-software";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="citation-software"]');
  const visual = frame.locator('svg.ct-software-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.ok((await visual.boundingBox()).width >= (await frame.boundingBox()).width * .8);
  await page.locator('[data-preview="citation-software"]').click();
  await page.keyboard.press("Escape");
  await visual.waitFor();

  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.locator("#alce-evaluator").waitFor();
  assert.equal(await slide.locator(".ct-software-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.match(await slide.locator("#alce-evaluator").textContent(), /cited passages together/);
  assert.match(await slide.locator(".ct-code").textContent(), /locator: lines 355–376/);
  assert.match(await slide.locator(".ct-note").textContent(), /Gao et al\. \(2023\)/);
  assert.deepEqual(errors, []);
});
