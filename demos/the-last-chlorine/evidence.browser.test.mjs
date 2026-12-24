import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("the paper evidence retains its context and the finale distinguishes origin from complete conversion", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const root = fileURLToPath(new URL("../../", import.meta.url));
  const { server, url } = await workspace(["preview", "demos/the-last-chlorine", "--root", root, "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.goto(`${url}?motion=0#vinyl-queue`);
  await page.keyboard.press("ArrowRight");
  await page.getByText("7.64 µmol VC had accumulated", { exact: true }).waitFor();
  await page.getByText("PCE additions stopped on day 55", { exact: true }).waitFor();

  await page.goto(`${url}?motion=0#tracer`);
  const trace = page.locator(".lc-tracer-chart");
  await page.getByRole("button", { name: /Show methanol/ }).click();
  await trace.locator(".lc-tracer-sample.shown").getByText("68.7%", { exact: true }).waitFor();
  assert.equal(await trace.locator(".lc-tracer-sample.shown").count(), 1);
  await page.getByRole("button", { name: /Show glucose/ }).click();
  await trace.locator(".lc-tracer-sample.shown").getByText("87.9%", { exact: true }).waitFor();
  assert.equal(await trace.locator(".lc-tracer-sample.shown").count(), 2);
  assert.match(await trace.getAttribute("aria-label"), /radiocarbon remaining per bottle/);
  await page.getByText("Remaining label per bottle, not starting yield.", { exact: true }).waitFor();

  await page.goto(`${url}?motion=0#methanogens`);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.getByText("No repeat shown for TCE", { exact: true }).waitFor();
  await page.getByText("PCE stop reported", { exact: true }).waitFor();

  await page.goto(`${url}?motion=0#finale`);
  const verdict = page.getByText("Gone does not mean finished.");
  const namedFigure = page.getByRole("figure", { name: "Gone does not mean finished." });
  assert.equal(await namedFigure.count(), 0);
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await verdict.waitFor();
  assert.equal(await namedFigure.count(), 1);
  await page.getByRole("button", { name: "Reset question" }).click();
  await verdict.waitFor({ state: "hidden" });
  assert.equal(await namedFigure.count(), 0);
  await page.locator(".lc-finale-toggle").press("Enter");
  await verdict.waitFor();
  assert.deepEqual(errors, []);
});
