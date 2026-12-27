import assert from "node:assert/strict";
import test from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("The Last Chlorine frames each heading and diagram and round-trips spreads", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/the-last-chlorine", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const panel = page.locator("[data-cr-panel]");
  const selected = page.locator('[data-preview][aria-current="true"]');
  const mode = layout => page.locator(`.stage[data-layout="${layout}"]`).waitFor();
  const key = name => page.keyboard.press(name);
  const position = () => page.evaluate(() => {
    const { id, steps } = CracktroDeck.deck().state();
    return { id, steps, hash: location.hash };
  });

  await page.goto(`${url}#last-gate`);
  await mode("grid");
  await key("ArrowRight");
  const build = await position();
  assert.equal(build.id, "last-gate");
  assert.equal(build.steps[0], 1);
  await key("i");
  await mode("spatial");
  assert.equal(await panel.getAttribute("data-cr-panel"), "last-gate");
  await key("Escape");
  assert.equal(await panel.count(), 0);
  assert.equal(await selected.getAttribute("data-preview"), "last-gate");
  await key("ArrowRight");
  assert.notEqual(await selected.getAttribute("data-preview"), "last-gate");
  await key("ArrowLeft");
  assert.equal(await selected.getAttribute("data-preview"), "last-gate");
  await key("Enter");
  assert.deepEqual(await position(), build);
  await key("i");
  await mode("grid");
  assert.deepEqual(await position(), build);

  await page.goto(`${url}?layout=spatial#title`);
  await selected.waitFor();
  const ids = ["title", "last-gate", "vinyl-queue", "tracer", "cross-check", "donor", "methanogens", "finale"];
  const seen = new Set();
  for (let turns = 0; turns < ids.length; turns++) {
    const frames = await page.locator("[data-cr-frame]").evaluateAll(nodes => nodes.map(el => ({
      id: el.dataset.crFrame,
      title: !!el.querySelector('[data-cr-preview="title"][data-cr-part="title"]'),
      visual: !!el.querySelector('svg[data-cr-preview="visual"][data-cr-part="visual"], [data-cr-preview="visual"][data-cr-part="visual"] svg'),
    })));
    for (const frame of frames.filter(frame => ids.includes(frame.id))) {
      assert.ok(frame.title && frame.visual, `${frame.id} frames its heading and diagram`);
      seen.add(frame.id);
    }
    await key("ArrowRight");
  }
  assert.deepEqual([...seen].sort(), [...ids].sort());
  assert.deepEqual(errors, []);
});
