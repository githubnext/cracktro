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

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${url}?layout=spatial#reported-results`);
  const ranks = page.locator(".slide.active .gan-results-art .rr-stage");
  await ranks.first().waitFor();
  assert.equal(await ranks.evaluateAll(rows => rows.every(row => getComputedStyle(row).visibility === "visible")), true);
  await page.keyboard.press("Enter");
  await ranks.first().waitFor({ state: "hidden" });
  assert.equal(await ranks.evaluateAll(rows => rows.filter(row => row.hasAttribute("data-revealed")).length), 0);
  await page.keyboard.press("ArrowRight");
  await page.locator(".slide.active .rr-stage[data-revealed]").first().waitFor();
  assert.equal(await page.locator(".slide.active .rr-stage[data-revealed]").count(), 2);
});
