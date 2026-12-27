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

test("dynamics previews its feedback model cold and keeps grid simulation working", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-dynamics-${randomUUID()}`);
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const url = new URL(server.url);
  url.searchParams.set("layout", "spatial");
  url.hash = "workflow";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="dynamics"]');
  const visual = frame.locator('svg.ct-dynamics-preview[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual((await visual.locator("text").allTextContents()).slice(0, 3), ["Debt", "Productivity", "Features"]);
  assert.ok((await visual.boundingBox()).width >= (await frame.boundingBox()).width * .8);
  assert.equal(await frame.locator('[role="status"]').textContent(), "");
  if (process.env.DYNAMICS_CAPTURE) await page.screenshot({ path: process.env.DYNAMICS_CAPTURE });
  await page.locator('[data-preview="dynamics"]').click();
  await frame.getByRole("status").getByText("Step 0").waitFor();
  await page.keyboard.press("Escape");
  await visual.waitFor();

  url.searchParams.set("layout", "grid");
  url.hash = "dynamics";
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  await slide.getByRole("status").getByText("Step 0").waitFor();
  assert.equal(await slide.locator(".ct-dynamics-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.deepEqual(await slide.locator("h2").allTextContents(), ["Features only", "25% maintenance"]);
  assert.deepEqual(await slide.locator("article").first().locator("dt").allTextContents(),
    ["Week", "Technical debt (points)", "Productivity (points/week)", "Features (points/week)", "Delivered (points)"]);
  const initial = await slide.locator("dd").allTextContents();
  await slide.getByRole("button", { name: "Advance 5 weeks" }).click();
  await slide.getByRole("status").getByText("Step 10").waitFor();
  assert.notDeepEqual(await slide.locator("dd").allTextContents(), initial);
  await slide.getByRole("button", { name: "Rewind to start" }).click();
  await slide.getByRole("status").getByText("Step 0").waitFor();
  assert.deepEqual(await slide.locator("dd").allTextContents(), initial);
  assert.deepEqual(errors, []);
});
