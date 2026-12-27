import assert from "node:assert/strict";
import test from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("LLGuidance's live spreads preserve the story and its active build", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/llguidance", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const active = page.locator(".stage > .slide.active");
  const panel = page.locator("[data-cr-panel]");
  const selected = page.locator('[data-preview][aria-current="true"]');
  const mode = layout => page.locator(`.stage[data-layout="${layout}"]`).waitFor();
  const key = name => page.keyboard.press(name);
  const position = () => page.evaluate(() => {
    const { id, steps } = CracktroDeck.deck().state();
    return { id, steps, hash: location.hash };
  });
  const revealed = () => active.locator(".cr-reveal-lit").evaluateAll(nodes => nodes.map(el => el.dataset.lit));

  await page.goto(`${url}#transition-miss`);
  await mode("grid");
  await key("ArrowRight");
  const build = { id: "transition-miss", steps: [1, 4], hash: "#transition-miss" };
  const lit = await revealed();
  assert.deepEqual(await position(), build);
  await key("i");
  await mode("spatial");
  assert.equal(await panel.getAttribute("data-cr-panel"), build.id);
  await key("Escape");
  assert.equal(await panel.count(), 0, "reduced motion returns directly to the spread");
  assert.equal(await selected.getAttribute("data-preview"), build.id);
  await key("ArrowRight");
  assert.equal(await selected.getAttribute("data-preview"), "earley-closure");
  await key("ArrowLeft");
  assert.equal(await selected.getAttribute("data-preview"), build.id);
  await key("Enter");
  assert.deepEqual(await position(), build);
  assert.deepEqual(await revealed(), lit);
  await key("ArrowRight");
  assert.deepEqual((await position()).steps, [2, 4]);
  await key("ArrowLeft");
  await key("i");
  await mode("grid");
  assert.deepEqual(await position(), build);
  assert.deepEqual(await revealed(), lit);
  assert.equal(await active.locator("[data-cr-part]").count(), 0, "grid restores normal framing");

  await page.goto(`${url}?layout=spatial#title`);
  await selected.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const slides = await page.evaluate(() => CracktroDeck.deck().list().map(slide => slide.id));
  const spreads = [
    ["title", 1], ["prefix-quotient", 4], ["nullable-number", 5], ["earley-closure", 5],
    ["measured-replay", 4], ["unbounded-obligations", 4], ["shared-edges", 4],
    ["dense-slices", 3], ["slice-tree", 4], ["maskbench", 2], ["forced-boundary", 3], ["verdict", 1],
  ];
  let start = 0;
  for (const [first, count] of spreads) {
    assert.equal(await selected.getAttribute("data-preview"), first);
    const frames = await page.locator("[data-cr-frame]").evaluateAll(nodes => nodes.map(el => {
      const title = el.querySelector('[data-cr-preview="title"][data-cr-part="title"]');
      const svg = el.querySelector('svg.ll-figure[data-cr-preview="visual"][data-cr-part="visual"]');
      const bounds = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(title);
      const ink = range.getBoundingClientRect();
      const style = getComputedStyle(title);
      return {
        id: el.dataset.crFrame,
        titleSize: parseFloat(style.fontSize) * parseFloat(style.scale) * bounds.width / el.offsetWidth,
        fits: ink.width > 0 && ink.height > 0 && ink.left >= bounds.left && ink.right <= bounds.right &&
          ink.top >= bounds.top && ink.bottom <= bounds.bottom,
        liveArt: svg?.childElementCount > 0 && svg.checkVisibility({ opacityProperty: true }),
      };
    }));
    assert.deepEqual(frames.map(frame => frame.id), slides.slice(start, start + count));
    for (const frame of frames)
      assert.ok(frame.fits && frame.titleSize >= 24 && frame.liveArt, JSON.stringify(frame));
    start += count;
    if (start < slides.length) await key("ArrowRight");
  }
  assert.equal(start, slides.length);
  assert.equal((await position()).hash, "#title", "page turns do not visit slides");

  await page.goto(`${url}?layout=spatial#derivative-lab`);
  assert.equal(await selected.getAttribute("data-preview"), "derivative-lab");
  await key("Enter");
  await active.getByRole("button", { name: "i", exact: true }).click();
  const result = await active.locator("output").textContent();
  assert.match(result, /^i\s+·.*Accept \{ID\}$/);
  await key("Escape");
  await selected.focus();
  await key("Enter");
  assert.equal(await active.locator("output").textContent(), result);
  await key("i");
  await mode("grid");
  assert.equal(await active.locator("output").textContent(), result);
  assert.deepEqual(errors, []);
});
