import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, serve } from "../perf/perf.mjs";

const { chromium } = await import("playwright").catch(error => {
  if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
  return {};
});
const chrome = findChrome(chromium?.executablePath());

test("phase contours, sweep accumulation and particle motion agree with CPU; SVG and GPU instances seek together", {
  skip: (!chromium || !chrome) && "Playwright and Chromium required", timeout: 30000,
}, async t => {
  const server = await serve(fileURLToPath(new URL("./", import.meta.url)));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: chrome,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/phase-render.browser.fixture.html`);
  await page.locator("output").filter({ hasText: /./ }).waitFor({ state: "attached" });
  assert.equal(await page.locator("output").textContent(), "ok");
});
