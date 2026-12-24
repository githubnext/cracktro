import assert from "node:assert/strict";
import test from "node:test";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("finale reveals stay within the active slide", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/gan", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const stage = page.locator(".stage");
  await page.goto(`${url}#title`);
  await page.locator(".slide.active h1").waitFor();
  await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 10000 }));
  assert.doesNotMatch(await stage.ariaSnapshot(), /PREDICT \/ SYNTHETIC TELEMETRY/);
  assert.equal(await page.locator(".gan-diagnose-art [data-current]").evaluate(el => getComputedStyle(el).visibility), "hidden");

  await page.goto(`${url}#diagnose-the-generator`);
  const art = page.locator(".slide.active .gan-diagnose-art");
  await art.waitFor();
  assert.match(await stage.ariaSnapshot(), /PREDICT \/ SYNTHETIC TELEMETRY/);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => document.querySelector(".slide.active .gan-diagnose-art")?.hasAttribute("data-fresh-judge"));
  assert.match(await stage.ariaSnapshot(), /TRAIN A FRESH D/);

  await page.goto(`${url}#balance-the-mix`);
  await page.locator(".slide.active .mix-bench").waitFor();
  await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 10000 }));
  assert.equal(await page.locator(".gan-diagnose-art .dg-fresh").evaluate(el => getComputedStyle(el).visibility), "hidden");
  const snapshot = await stage.ariaSnapshot();
  assert.doesNotMatch(snapshot, /PREDICT \/ SYNTHETIC TELEMETRY|TRAIN A FRESH D|02 \/ JUDGE TEST/);
});
