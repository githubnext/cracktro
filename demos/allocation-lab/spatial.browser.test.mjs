import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("Allocation Lab canvas matches its slide paper in both schemes outside 16:9", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = resolve(import.meta.dirname, "../..");
  const { server, url } = await workspace(["preview", "demos/allocation-lab", "--root", root, "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  await page.goto(`${url}#title`);
  await page.locator(".slide.active.lab-frame").waitFor();

  for (const [scheme, expected] of [
    ["dark", [35, 24, 40]],
    ["light", [255, 248, 234]],
  ]) {
    await page.evaluate(scheme => CracktroDeck.deck().scheme(scheme), scheme);
    await page.waitForFunction(scheme => document.documentElement.dataset.scheme === scheme, scheme);
    const result = await page.waitForFunction(expected => {
      const canvas = document.querySelector("canvas.cr-bg");
      if (!canvas?.width || !canvas.height) return false;
      const pixels = canvas?.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
      if (!pixels) return false;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] !== expected[0] || pixels[i + 1] !== expected[1] ||
            pixels[i + 2] !== expected[2] || pixels[i + 3] !== 255) return false;
      }
      return true;
    }, expected);
    assert.ok(result, `${scheme} canvas should stay flat and match the slide paper`);
    assert.equal(await page.locator(".slide.active.lab-frame").evaluate(slide => getComputedStyle(slide).backgroundColor),
      `rgb(${expected.join(", ")})`);
  }
});

test("Allocation Lab illustrates cold spreads and preserves a live allocation across layouts", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = resolve(import.meta.dirname, "../..");
  const { server, url } = await workspace(["preview", "demos/allocation-lab", "--root", root, "--port", "0"]);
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
    return [id, steps, location.hash];
  });

  await page.goto(`${url}#pick-unenvied`);
  await page.locator('.stage[data-layout="grid"] .slide.active .pick-board').waitFor();
  assert.equal(await stage.locator(".lab-board-preview").count(), 0);
  await slide.getByRole("button", { name: "Give to B" }).click();
  const chosen = await position();
  assert.deepEqual(chosen, ["pick-unenvied", [1, 1], "#pick-unenvied"]);
  const diagram = slide.locator(".pick-board");
  const label = await diagram.getAttribute("aria-label");
  assert.match(label, /A has 2; B has 2/);

  await press("i");
  await page.locator('.stage[data-layout="spatial"] [data-cr-panel]').waitFor();
  await press("Escape");
  const repeat = stage.locator('.lab-frame[data-cr-frame="repeat-and-bound"]');
  const opening = repeat.locator(".lab-board-preview");
  await opening.waitFor();
  assert.match(await opening.getAttribute("aria-label"), /Fixed cap.*No completed rounds/);
  assert.ok(await opening.locator('[data-viz-id="gauge"]').isVisible());
  assert.equal(await repeat.locator(".lab-board > svg").count(), 1, "the cold graph has not started");
  const previews = () => stage.locator("[data-preview]").evaluateAll(nodes => nodes.map(node => node.dataset.preview));
  assert.deepEqual(await previews(), ["title", "draw-envy", "rotate-bundles", "pick-unenvied", "repeat-and-bound"]);
  await press("Shift+ArrowRight");
  await stage.locator('[data-preview="choose-the-score"]').waitFor();
  assert.deepEqual(await previews(), ["choose-the-score", "try-a-misreport", "ignore-reports", "finale", "bibliography"]);
  assert.deepEqual(await position(), chosen);
  await press("Shift+ArrowLeft");
  await stage.locator('[data-preview="pick-unenvied"][aria-current="true"]').waitFor();
  await press("Enter");
  await page.locator(".stage:not([data-overview]) [data-cr-panel]").waitFor();
  assert.deepEqual(await position(), chosen);
  assert.equal(await diagram.getAttribute("aria-label"), label);
  await press("i");
  await page.locator('.stage[data-layout="grid"]').waitFor();
  assert.deepEqual(await position(), chosen);
  assert.equal(await diagram.getAttribute("aria-label"), label);

  await page.goto(`${url}?layout=spatial#draw-envy`);
  const rotated = stage.locator('.lab-frame[data-cr-frame="rotate-bundles"]');
  await rotated.locator(".lab-board-preview").waitFor();
  assert.equal(await rotated.locator('h2[data-cr-part="title"]').textContent(), "Rotate the bundles, not the people");
  await stage.locator('[data-preview="rotate-bundles"]').click();
  await slide.locator('.lab-board > svg:not(.lab-board-preview) [data-viz-id="maximum"]').waitFor();
  assert.equal(await slide.locator('[data-viz-id="maximum"]').count(), 1);
  await press("Space");
  await page.waitForFunction(() => document.querySelector('.slide.active .lab-board > svg:not(.lab-board-preview) [data-viz-id="maximum"]')?.textContent === "2");
  assert.deepEqual(await position(), ["rotate-bundles", [1, 1], "#rotate-bundles"]);
  assert.deepEqual(errors, []);
});
