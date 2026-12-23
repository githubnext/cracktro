import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../skills/cracktro/perf/perf.mjs";
import { gradeSoundtrack } from "../skills/cracktro/soundtrack-grade.mjs";
import { soundtrackPlan } from "../skills/cracktro/engine/soundtrack.js";
import { soundtrackSlides } from "../skills/cracktro/verify/soundtrack-slides.mjs";
import { launchBrowser, loadPlaywright } from "../skills/cracktro/verify/shoot.mjs";

test("Waterloo's voxel scenes, accessible title and soundtrack", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, "--enable-unsafe-swiftshader", process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" ") });
  t.after(() => browser.close());
  const url = `http://127.0.0.1:${server.address().port}/demos/waterloo/`;

  const shown = page => page.evaluate(() => ({
    line: getComputedStyle(document.querySelector(".title-line")).clipPath === "none",
    wave: getComputedStyle(document.querySelector(".title-sine")).display !== "none",
  }));
  for (const [name, options, expected] of [
    ["motion", { reducedMotion: "no-preference" }, { line: false, wave: true }],
    ["reduced motion", { reducedMotion: "reduce" }, { line: true, wave: false }],
    ["forced colors", { reducedMotion: "no-preference", forcedColors: "active" }, { line: true, wave: false }],
  ]) await t.test(name, async () => {
    const page = await browser.newPage(options);
    try {
      await page.goto(`${url}#title`);
      await page.locator(".wl-title.active").waitFor();
      assert.deepEqual(await shown(page), expected);
      if (name === "forced colors") await page.locator(".wl-title .wl-description").waitFor();
      if (name !== "motion") return;
      await page.locator(".wl-title .wl-world[data-rendered]").waitFor();
      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      assert.deepEqual(await shown(page), { line: true, wave: false });
    } finally { await page.close(); }
  });

  await t.test("the sunset is smooth and the field retains fine shades", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      await page.goto(`${url}#title`);
      await page.locator(".wl-title.active .wl-world[data-rendered]").waitFor();
      // Sample the open sky left of the sun and the grass above the scrolling text.
      const png = await page.screenshot({ clip: { x: 40, y: 400, width: 400, height: 464 } });
      const { sky, jump, grass } = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        const red = (x, y, w, h) => ctx.getImageData(x, y, w, h).data.filter((_, i) => i % 4 === 0);
        const column = red(40, 0, 1, 280);
        const jump = column.reduce((max, r, i) => i ? Math.max(max, Math.abs(r - column[i - 1])) : max, 0);
        return { sky: new Set(column).size, jump, grass: new Set(red(0, 400, 400, 64)).size };
      }, Array.from(png));
      assert.ok(sky > 32 && jump <= 3, `${sky} sky shades, largest adjacent change ${jump}`);
      assert.ok(grass > 32, `only ${grass} red levels in the grass`);
    } finally { await page.close(); }
  });

  await t.test("the detailed horses fit both cavalry waves", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${url}#horses-and-squares`);
      const world = page.locator(".wl-horses-and-squares.active .wl-world[data-rendered]");
      await world.waitFor();
      for (let i = 1; i <= 3; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      assert.ok(await world.isVisible());
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  });

  await t.test("the Lion’s Mound reveals the modern climb only after 1826", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${url}#la-butte-du-lion`);
      const slide = page.locator(".wl-la-butte-du-lion.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 3; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
        assert.ok(await slide.locator(".wl-world[data-rendered] canvas").isVisible());
        if (i === 1) assert.match(await slide.locator(".wl-view").getAttribute("aria-label"), /Workers haul baskets/);
      }
      assert.match(await slide.locator(".wl-line").textContent(), /226 steps.*41 metres/);
      assert.match(await slide.locator(".wl-view").getAttribute("aria-label"), /visitors climb.*Hot-air balloons.*planes/);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-3: 0;"]').waitFor();
      assert.equal(await slide.locator(".wl-when").textContent(), "1826");
      assert.doesNotMatch(await slide.locator(".wl-view").getAttribute("aria-label"), /balloons|planes/);
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  });

  await t.test("only the sky keeps moving above the completed Lion’s Mound", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 960, height: 540 } });
    try {
      await page.goto(`${url}#la-butte-du-lion`);
      await page.locator(".wl-la-butte-du-lion.active .wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 3; i++) await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-3: 1;"] .wl-world[data-rendered] canvas').waitFor();
      const sky = { x: 305, y: 10, width: 650, height: 155 };
      const slope = { x: 350, y: 220, width: 260, height: 100 };
      const before = await page.screenshot({ clip: sky });
      const ground = await page.screenshot({ clip: slope });
      assert.ok(!before.equals(await page.screenshot({ clip: sky })), "sky froze after the reveal");
      assert.ok(ground.equals(await page.screenshot({ clip: slope })), "mound moved during the hold");
    } finally { await page.close(); }
  });

  await t.test("Back from the lone hat restores the St Helena portrait and memoirs", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}#the-last-island`);
      const slide = page.locator(".wl-the-last-island.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 7; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      assert.match(await slide.locator(".wl-view").getAttribute("aria-label"), /Only Napoleon's black hat/);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-7: 0;"]').waitFor();
      assert.match(await slide.locator(".wl-view").getAttribute("aria-label"), /stick resting on the ground/);
      assert.match(await slide.locator(".wl-line").textContent(), /Longwood House.*memoirs/);
    } finally { await page.close(); }
  });

  await t.test("the overhead memorial shows one pixel per light, including after Back", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      const workers = [];
      page.on("worker", worker => workers.push(new URL(worker.url()).pathname));
      await page.goto(`${url}#one-cube-ten-men`);
      await page.locator(".wl-one-cube-ten-men.active .wl-world[data-rendered]").waitFor();
      assert.ok(workers.some(path => path.endsWith("/voxel-worker.js")));
      for (let i = 1; i <= 5; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-5: 0;"]').waitFor();
      // Sample only the field between the labels and the narration, at the stage's 4x pixel scale.
      const png = await page.screenshot({ clip: { x: 0, y: 324, width: 1380, height: 380 } });
      const counts = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = new OffscreenCanvas(bitmap.width / 4, bitmap.height / 4).getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bitmap, 0, 0, ctx.canvas.width, ctx.canvas.height);
        const pixels = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
        const counts = [0, 0, 0];
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          if (b > 150 && b > r) counts[0]++;
          else if (r > 150) counts[g > 180 ? 2 : 1]++;
        }
        return counts;
      }, Array.from(png));
      assert.deepEqual(counts, [2500, 1700, 700]);
    } finally { await page.close(); }
  });

  await t.test("theories reveal one verdict at a time and Back restores the question", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}#theories`);
      const slide = page.locator(".wl-theories.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      assert.equal(await slide.locator(".theory-claim:visible").count(), 4);
      const results = slide.locator(".theory-result:visible");
      assert.equal(await results.count(), 0);
      for (const n of [1, 2, 3, 4]) {
        await page.keyboard.press("ArrowRight");
        await results.nth(n - 1).waitFor();
        assert.equal(await results.count(), n);
      }
      assert.deepEqual(await results.locator(".theory-verdict").allTextContents(),
        ["FALSE", "FALSE", "NOT ESTABLISHED", "SUPPORTED"]);
      await page.keyboard.press("ArrowLeft");
      await results.nth(3).waitFor({ state: "hidden" });
      assert.equal(await results.count(), 3);
    } finally { await page.close(); }
  });

  await t.test("soundtrack", async () => {
    const { score, slides } = await soundtrackSlides({ browser, url, score: true, quiet: ["one-cube-ten-men"] });
    assert.deepEqual(gradeSoundtrack(score, { slides }).failures, []);
    function drums(id, step) {
      const slide = slides.find(s => s.id === id);
      const values = Object.fromEntries(Array.from({ length: slide.steps }, (_, i) => [`--reveal-${i + 1}`, Number(i < step)]));
      const events = soundtrackPlan(score, slide, { seconds: 5, frame: { values } });
      const calls = events.map(({ layer }) => {
        const [scope, key, name] = layer.split(":");
        const row = scope === "band" ? score.bands[key][name] : score.slides[key][name];
        return row.instrument === "tambour" && row.motif;
      });
      return [...new Set(calls.filter(Boolean))];
    }
    assert.deepEqual(drums("beat-the-charge", 0), []);
    assert.deepEqual(drums("beat-the-charge", 1), ["charge"]);
    assert.deepEqual(drums("read-the-drums", 0), []);
    assert.deepEqual(drums("the-guard-recoils", 3), []);
    assert.deepEqual(drums("the-guard-recoils", 4), ["recall"]);
    assert.deepEqual(drums("la-butte-du-lion", 0), []);
    assert.deepEqual(drums("la-butte-du-lion", 1), ["steady"]);
    assert.deepEqual(drums("la-butte-du-lion", 2), ["retreat"]);
  });
});
