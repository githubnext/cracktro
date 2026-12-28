import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("Dark matter frames headings and art in spreads and keeps the revealed step across layouts", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = resolve(import.meta.dirname, "../..");
  const { server, url } = await workspace(["preview", "demos/dark-matter", "--root", root, "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const stage = page.locator(".stage");
  const slide = stage.locator(".slide.active");
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const press = key => page.keyboard.press(key);
  const position = () => page.evaluate(() => {
    const { id, steps } = CracktroDeck.deck().state();
    return [id, steps, location.hash, document.querySelector(".slide.active")?.dataset.phase];
  });

  await page.goto(`${url}#stars`);
  await page.locator('.stage[data-layout="grid"] .slide.active[data-story="stars"]').waitFor();
  await press("ArrowRight");
  await page.waitForFunction(() => document.querySelector(".slide.active")?.dataset.phase === "1");
  const revealed = await position();
  assert.equal(revealed[2], "#stars");

  await press("i");
  await page.locator('.stage[data-layout="spatial"] [data-cr-panel]').waitFor();
  await press("Escape");
  await stage.locator('[data-preview="stars"][aria-current="true"]').waitFor();
  const gravity = stage.locator('.sky-scene[data-cr-frame="gravity"]');
  await gravity.locator('h2[data-cr-part="title"]').waitFor();
  assert.equal(await gravity.locator('h2[data-cr-part="title"]').textContent(), "The stars alone can’t explain the pull");
  assert.equal(await gravity.locator('.sky-art[data-cr-part="visual"]').getAttribute("role"), "img");
  await press("Shift+ArrowRight");
  await stage.locator('[data-preview="pattern"][aria-current="true"]').waitFor();
  assert.deepEqual(await position(), revealed);
  await press("Shift+ArrowLeft");
  await stage.locator('[data-preview="stars"][aria-current="true"]').waitFor();
  await press("Enter");
  await page.locator(".stage:not([data-overview]) [data-cr-panel]").waitFor();
  assert.deepEqual(await position(), revealed);
  await press("i");
  await page.locator('.stage[data-layout="grid"]').waitFor();
  assert.deepEqual(await position(), revealed);
  assert.equal(await slide.locator(".sky-prose p:not([hidden])").textContent(), await slide.locator('[data-i18n="stars.result"]').textContent());
  assert.deepEqual(errors, []);
});
