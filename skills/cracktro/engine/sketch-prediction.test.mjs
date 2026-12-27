import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";
import { prediction } from "./sketch-prediction.js";

test("predictions reject malformed samples instead of moving the model onto the chart", () => {
  for (const actual of [[], [NaN], [-.1], [1.1], [0, , 1]])
    assert.throws(() => prediction(null, { actual }), /normalized/);
  assert.throws(() => prediction(null, { actual: [0, 1], fallback: [.5] }), /fallback/);
  assert.throws(() => prediction(null, { actual: [0, 1], missing: [0, 2] }), /interval/);
});

test("@browser: normalized drawing, independent commit, chart completion and deterministic export", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("./", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ hasTouch: true });
  await page.goto(`http://127.0.0.1:${server.address().port}/sketch-prediction.js`);
  await page.setContent('<svg viewBox="0 0 300 180" width="600" height="360" style="transform:scale(.75)"></svg>');
  await page.evaluate(async () => {
    const { prediction } = await import("./sketch-prediction.js");
    window.mount = options => {
      window.view?.destroy();
      window.view = prediction(document.querySelector("svg"), { x: 50, y: 40, width: 200, height: 100, ...options });
    };
    window.mount({ actual: [.5, .5, .5, .5, .5], fallback: [.25, .25, .25, .25, .25] });
  });
  const pad = page.getByRole("slider");
  const state = () => page.evaluate(() => {
    const data = window.view.snapshot();
    data.values = data.values.map(v => v === null ? null : +v.toFixed(12));
    return data;
  });
  const { x, y, width, height } = await pad.boundingBox();
  await page.mouse.move(x + width - 1, y + height * .25);
  await page.mouse.down();
  await page.mouse.move(x + 1, y + height * .75);
  await page.mouse.up();
  const drawn = [.25, .375, .5, .625, .75];
  assert.deepEqual((await state()).values, drawn);
  await page.evaluate(() => window.view.commit());
  assert.equal((await state()).committed, true);
  assert.equal((await state()).actual, null);
  assert.equal(await page.locator("[data-result]").getAttribute("d"), "");
  await page.touchscreen.tap(x + width / 2, y);
  assert.deepEqual((await state()).values, drawn);
  await page.evaluate(() => window.view.reveal());
  assert.deepEqual((await state()).actual, [.5, .5, .5, .5, .5]);
  const hatch = page.locator("[data-gap]");
  assert.ok((await hatch.boundingBox()).height > 0);
  assert.equal(await hatch.evaluate(el => document.querySelector(el.getAttribute("fill").slice(4, -1)).localName), "pattern");
  await assert.rejects(page.evaluate(() => window.view.reveal([.2])), /sample grid/);
  await page.evaluate(() => window.view.reveal([0, .25, .5, .75, 1]));
  assert.deepEqual((await state()).actual, [0, .25, .5, .75, 1]);
  await page.evaluate(() => window.view.still());
  assert.deepEqual((await state()).actual, [.5, .5, .5, .5, .5]);
  assert.equal((await state()).fallback, true);
  assert.deepEqual((await state()).values, [.25, .25, .25, .25, .25]);
  await page.evaluate(() => window.view.revise());
  assert.deepEqual((await state()).values, drawn);
  await pad.press("ArrowRight");
  await pad.press("End");
  assert.deepEqual((await state()).values, [.25, 1, .5, .625, .75]);
  await page.evaluate(() => window.view.reset());
  assert.deepEqual((await state()).values, [null, null, null, null, null]);
  await page.evaluate(() => window.view.reveal());
  assert.equal((await state()).fallback, true);

  await page.evaluate(() => window.mount({ actual: [0, .25, .5, .75, 1], missing: [2, 3] }));
  assert.equal(await page.locator("[data-result]").getAttribute("d"), "M0 100h0L50 75M200 0h0");
  await page.touchscreen.tap(x + 2, y + 2);
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await pad.press("ArrowLeft");
  await pad.press("ArrowDown");
  assert.deepEqual((await state()).values, [null, null, .49, null, null]);
  await page.evaluate(() => window.mount({ actual: [0, .5, 1], kind: "points" }));
  const pen = await page.context().newCDPSession(page);
  const tip = { pointerType: "pen", button: "left", clickCount: 1, y: y + height / 2 };
  await pen.send("Input.dispatchMouseEvent", { ...tip, type: "mousePressed", x: x + 1 });
  await pen.send("Input.dispatchMouseEvent", { ...tip, type: "mouseMoved", x: x + width - 1 });
  await pen.send("Input.dispatchMouseEvent", { ...tip, type: "mouseReleased", x: x + width - 1 });
  assert.deepEqual((await state()).values, [.5, null, .5], "pen points must not interpolate unmarked samples");
  await page.evaluate(() => window.mount({ actual: [.25] }));
  await pad.press("Home");
  await page.evaluate(() => window.view.reveal());
  assert.equal((await hatch.boundingBox()).width, width, "a threshold spans the plot");
  await page.evaluate(() => window.view.destroy());
  assert.equal(await page.locator("[data-cr-prediction]").count(), 0);
});
