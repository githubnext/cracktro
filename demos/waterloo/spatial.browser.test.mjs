import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("Waterloo spreads draw the original dioramas without advancing the story", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const { server, url } = await workspace(["--root", root, "preview", "demos/waterloo", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (/Cracktro3D:|Waterloo: could not render/.test(message.text())) errors.push(message.text());
  });

  const id = "the-hill-is-a-trap";
  await page.goto(`${url}?lang=en#${id}`);
  const stage = page.locator(".stage");
  const current = page.locator(".slide.active");
  await current.locator(".wl-world[data-rendered]").waitFor();
  assert.equal(await stage.getAttribute("data-layout"), "grid");

  const position = () => page.evaluate(() => {
    const { id, steps } = CracktroDeck.deck().state();
    return { id, steps, hash: location.hash };
  });
  await page.keyboard.press("ArrowRight");
  const active = await position();
  assert.equal(active.steps[0], 1);

  await page.keyboard.press("i");
  await page.locator('.stage[data-layout="spatial"]').waitFor();
  await page.keyboard.press("Escape");
  const frames = () => stage.locator("[data-cr-frame]").evaluateAll(nodes => nodes.map(node => node.dataset.crFrame));
  const cold = stage.locator(".wl-cold-world[data-rendered]");
  await cold.first().waitFor();
  assert.deepEqual(await frames(), ["the-trap", id, "sixty-paces", "reach-and-rate", "one-french-gun"]);
  await page.waitForFunction(() => document.querySelectorAll(".stage .wl-cold-world[data-rendered]").length === 3);
  assert.equal(await stage.locator(".wl-cold-world[data-rendered] > canvas").count(), 3);
  assert.equal(await current.locator(".wl-cold-world").count(), 0);
  assert.equal(await stage.locator("[data-cr-panel]").count(), 0, "reduced motion returns to the spread immediately");

  await page.keyboard.press("ArrowRight");
  const drummer = stage.locator('[data-cr-frame="read-the-drums"] .wl-cold-world[data-rendered]');
  await drummer.waitFor();
  assert.deepEqual(await frames(), ["rally-to-the-flag", "beat-the-charge", "read-the-drums", "ride-the-order", "a-letter-in-numbers"]);
  assert.equal(await stage.locator("[data-cr-frame].wl-sixty-paces .wl-cold-world").count(), 0);
  assert.deepEqual(await position(), active);

  await page.keyboard.press("ArrowLeft");
  await stage.locator(`[data-preview="${id}"][aria-current="true"]`).waitFor();
  await page.keyboard.press("Enter");
  await current.locator(".wl-world[data-rendered]").waitFor();
  assert.equal(await current.getAttribute("data-cr-panel"), id);
  assert.deepEqual(await position(), active);
  await page.keyboard.press("ArrowRight");
  assert.equal((await position()).steps[0], 2);
  await page.keyboard.press("ArrowLeft");
  assert.deepEqual(await position(), active);
  await page.keyboard.press("i");
  await page.locator('.stage[data-layout="grid"]').waitFor();
  assert.equal(await cold.count(), 0);
  assert.deepEqual(await position(), active);
  assert.deepEqual(errors, []);
});
