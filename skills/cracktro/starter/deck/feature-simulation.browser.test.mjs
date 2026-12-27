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

test("simulation has a cold pipeline pane and keeps its live grid controls", async t => {
  const chromium = await loadPlaywright();
  const root = resolve(`.cracktro-simulation-${randomUUID()}`);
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
  const url = new URL(server.url);
  url.searchParams.set("layout", "spatial");
  url.hash = "feature-simulation";
  await page.goto(url.href);
  const frame = page.locator('[data-cr-frame="feature-simulation"]');
  const visual = frame.locator('svg.ct-sim-pipeline[data-cr-part="visual"]');
  await visual.waitFor();
  assert.equal(await frame.locator('[data-cr-part="title"]').isVisible(), true);
  assert.equal(await frame.locator('[data-cr-part="visual"]').count(), 1);
  assert.deepEqual(await visual.locator("text").allTextContents(), ["Preparation", "Human review", "Merged"]);
  assert.equal(await visual.locator("rect, path, circle").count() > 5, true);
  assert.ok((await visual.boundingBox()).width >= (await frame.boundingBox()).width * .8);
  if (process.env.CRACKTRO_SIMULATION_CAPTURE_DIR) {
    await page.screenshot({ path: resolve(process.env.CRACKTRO_SIMULATION_CAPTURE_DIR, "spatial.png") });
  }

  await page.keyboard.press("Enter");
  const slide = page.locator(".slide.active");
  await slide.locator(".ct-sim-knobs .crk-panel").waitFor();
  assert.equal(await slide.locator(".ct-sim-pipeline").isVisible(), true);
  url.searchParams.set("layout", "grid");
  await page.goto(url.href);
  await slide.locator(".ct-sim-knobs .crk-panel").waitFor();
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".slide.active .ct-sim-svg path")].every(path => path.getAttribute("d")));
  assert.equal(await slide.locator(".ct-sim-metric").count(), 4);
  assert.equal(await slide.locator(".ct-sim-pipeline").isVisible(), true);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => document.querySelector(".slide.active").dataset.step === "1");
  await page.waitForFunction(() => document.querySelector(".slide.active .ct-sim-agents strong").textContent === "2");
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => document.querySelector(".slide.active").dataset.step === "0");
  await slide.getByRole("button", { name: "Add work", exact: true }).click();
  assert.equal(await slide.evaluate(el => {
    const board = el.querySelector(".ct-sim-board").getBoundingClientRect();
    const note = el.querySelector(".ct-sim-note").getBoundingClientRect();
    return note.bottom <= board.bottom;
  }), true, "the illustration must not push the live slide's explanation out of the board");
  if (process.env.CRACKTRO_SIMULATION_CAPTURE_DIR) {
    await page.screenshot({ path: resolve(process.env.CRACKTRO_SIMULATION_CAPTURE_DIR, "grid.png") });
  }
});
