import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("a voxel stage is pixelated, quantised and rebuilt after every visit", { timeout: 120000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: "--enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", m => { if (m.type() === "error" || /CracktroVoxel|Cracktro3D/.test(m.text())) errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/cracktro3d/examples/`);
  await page.waitForFunction(() => window.CracktroDeck?.deck());

  const result = await page.evaluate(async () => {
    const deck = CracktroDeck.deck();
    const settle = () => deck.whenSettled({ timeout: 10000 });
    const canvas = () => document.querySelector(".slide.active .cracktro-voxel[data-rendered] canvas");
    function pixels() {
      const copy = document.createElement("canvas");
      copy.width = canvas().width;
      copy.height = canvas().height;
      const context = copy.getContext("2d");
      context.drawImage(canvas(), 0, 0);
      return context.getImageData(0, 0, copy.width, copy.height).data;
    }
    const pose = () => String(pixels().filter((_, i) => i % 41 === 0));
    async function visit() { deck.go("tide", { restart: true }); await settle(); }

    await visit();
    const host = document.querySelector(".slide.active .study-view");
    const out = {
      ratio: [host.clientWidth / canvas().width, host.clientHeight / canvas().height],
      scaling: getComputedStyle(canvas()).imageRendering,
      levels: [...new Set(pixels().filter((_, i) => i % 4 !== 3))].sort((a, b) => a - b),
    };
    const high = pose();
    deck.step(1); await settle();
    const low = pose();
    deck.step(-1); await settle();
    out.steps = high !== low;
    out.reverses = pose() === high;

    const lose = canvas().getContext("webgl2").getExtension("WEBGL_lose_context");
    lose.loseContext();
    await new Promise(resolve => setTimeout(resolve, 100));
    out.lost = !canvas();
    lose.restoreContext();
    await new Promise(resolve => setTimeout(resolve, 300));
    await settle();
    out.restored = pose() === high;

    deck.go("replicas"); await settle();
    await visit();
    out.revisits = pose() === high && document.querySelectorAll(".cracktro-voxel canvas").length === 1;

    // World points reach HTML labels in host pixels, whatever the pixel size.
    const label = async pixel => {
      const el = document.querySelector(".slide.active"), box = document.createElement("div");
      box.style.cssText = "position:absolute;left:0;top:0;width:800px;height:400px";
      el.append(box);
      const points = [];
      const view = CracktroVoxel.scene(el, { host: box, pixel, layers: { one: 1 },
        camera: { position: [0, 0, 10], target: [0, 0, 0] }, draw: project => points.push(project([0, 0, 0]), project([0, 0, 50])) });
      await view.enter(1);
      view.tick(0, { t: 0, values: {} });
      view.leave(1);
      box.remove();
      return points.slice(0, 2);
    };
    out.labels = [await label(4), await label(1)];
    return out;
  });
  assert.ok(result.ratio.every(ratio => Math.abs(ratio - 4) < .05), `expected quarter resolution, got ${result.ratio}`);
  assert.equal(result.scaling, "pixelated");
  assert.ok(result.levels.length > 3 && result.levels.every(level => Math.abs(level / 255 * 7 - Math.round(level / 255 * 7)) < .02),
    `expected eight evenly spaced channel levels, got ${result.levels}`);
  for (const key of ["steps", "reverses", "lost", "restored", "revisits"]) assert.ok(result[key], key);
  for (const [front, behind] of result.labels) {
    assert.ok(Math.abs(front[0] - 400) < 1 && Math.abs(front[1] - 200) < 1, `label at ${front}`);
    assert.equal(behind, null);
  }
  assert.deepEqual(errors, []);
});
