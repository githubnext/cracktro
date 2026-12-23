import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

export async function open(t, mode = "reduce", debug = false) {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { t.skip(error.message); return; }
  const browser = await launchBrowser(chromium, { ...process.env, CRACKTRO_SHOOT_CHROME_ARGS:
    mode === "disabled" ? "--disable-webgl" : "--enable-unsafe-swiftshader --disable-gpu-compositing" });
  t.after(() => browser.close());
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: "dark",
    reducedMotion: mode === "moving" ? "no-preference" : "reduce", forcedColors: mode === "forced" ? "active" : "none" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(`http://127.0.0.1:${server.address().port}/art-direction/${debug ? "?art-debug" : ""}`);
  await page.locator(".active .art-model").waitFor();
  return page;
}
