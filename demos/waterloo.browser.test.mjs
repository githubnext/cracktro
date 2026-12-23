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
      const workers = [];
      page.on("worker", worker => workers.push(new URL(worker.url()).pathname));
      await page.goto(`${url}#title`);
      await page.locator(".wl-title.active").waitFor();
      assert.deepEqual(await shown(page), expected);
      if (name === "forced colors") await page.locator(".wl-title .wl-description").waitFor();
      if (name !== "motion") return;
      await page.locator(".wl-title .wl-world[data-rendered]").waitFor();
      assert.ok(workers.some(path => path.endsWith("/voxel-worker.js")));
      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      assert.deepEqual(await shown(page), { line: true, wave: false });
    } finally { await page.close(); }
  });

  await t.test("the firing line shifts between orders until motion is disabled", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 1920, height: 1080 } });
    try {
      await page.goto(`${url}#sixty-paces`);
      await page.locator(".wl-sixty-paces.active .wl-world[data-rendered]").waitFor();
      const line = () => page.screenshot({ clip: { x: 40, y: 570, width: 230, height: 220 } });
      const before = await line();
      await page.waitForTimeout(750);
      assert.ok(!before.equals(await line()), "the standing rank froze");
      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      await page.waitForTimeout(500);
      const still = await line();
      await page.waitForTimeout(750);
      assert.ok(still.equals(await line()), "the rank kept moving with motion off");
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

  await t.test("powder smoke hides the flag but only partly veils the flanks", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 960, height: 540 } });
    try {
      await page.goto(`${url}#rally-to-the-flag`);
      await page.locator(".wl-rally-to-the-flag.active .wl-world[data-rendered]").waitFor();
      const clip = { x: 180, y: 190, width: 370, height: 140 };
      const clear = await page.screenshot({ clip });
      await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-1: 1;"]').waitFor();
      const smoke = await page.screenshot({ clip });
      const { flag, flank } = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        const red = (x, y, w, h) => ctx.getImageData(x, y, w, h).data.filter((_, i) => i % 4 === 0);
        return { flag: Math.min(...red(285, 5, 18, 45)), flank: new Set(red(0, 110, 110, 15)).size };
      }, Array.from(smoke));
      assert.ok(flag > 135, `blue stripe still visible: minimum red ${flag}`);
      assert.ok(flank > 32, `only ${flank} red levels across the smoke edge`);
      await page.keyboard.press("ArrowLeft");
      await page.locator(".wl-rally-to-the-flag .wl-tag:visible").waitFor();
      assert.deepEqual(await page.screenshot({ clip }), clear);
    } finally { await page.close(); }
  });

  await t.test("the Belgium close-up keeps the crossroads and villages clear of the captions", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}#flight-of-the-eagle`);
      const slide = page.locator(".wl-flight-of-the-eagle.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 5; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      await slide.locator(".wl-tag.battle").waitFor();
      const labels = await slide.locator(".wl-tag:visible, .wl-head, .wl-say").evaluateAll(nodes =>
        nodes.filter(node => getComputedStyle(node).opacity === "1").map(node => ({ text: node.textContent, ...node.getBoundingClientRect().toJSON() })));
      for (const place of ["Wellington's ridge", "Genappe", "Houtain-le-Val", "Les Quatre-Bras de Baisy-Thy\nBattle of 16 June", "Ligny"]) {
        const tag = labels.find(label => label.text === place);
        assert.ok(tag, place);
        for (const other of labels) if (other !== tag) {
          assert.ok(tag.right <= other.left || other.right <= tag.left || tag.bottom <= other.top || other.bottom <= tag.top,
            `${place} overlaps ${other.text}`);
        }
      }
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

  await t.test("the last French block keeps all 100 lights during the pan", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference" });
    try {
      await page.goto(`${url}#one-cube-ten-men`);
      await page.locator(".wl-one-cube-ten-men.active .wl-world[data-rendered]").waitFor();
      await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-1: 1;"]').waitFor();
      const tally = page.locator(".slide.active .tally dl div");
      assert.deepEqual(await tally.evaluateAll(rows => rows.map(row => getComputedStyle(row).opacity)), ["1", "0.35", "0.35"]);
      await page.keyboard.press("ArrowRight");
      const sample = await page.waitForFunction(() => {
        const ctx = document.querySelector(".slide.active .wl-view > canvas").getContext("2d");
        // At the close-up scale the top row is centred at y=276, with 12px per light.
        const row = ctx.getImageData(0, 276, 1920, 1).data;
        let right = 1919;
        while (right >= 0 && row[right * 4 + 3] < 128) right--;
        if (right < 450 || right > 1050) return false;
        const pixels = ctx.getImageData(right - 116, 272, 120, 116).data;
        let area = 0;
        for (let i = 3; i < pixels.length; i += 4) area += pixels[i] / 255;
        return { area };
      });
      const { area } = await sample.jsonValue();
      assert.ok(Math.abs(area - 100 * 6 * 6) < 10, `lit area during pan: ${area}`);
    } finally { await page.close(); }
  });

  await t.test("the overhead memorial shows every light, including after Back", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      await page.goto(`${url}#one-cube-ten-men`);
      await page.locator(".wl-one-cube-ten-men.active .wl-world[data-rendered]").waitFor();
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

  await t.test("the French gun crew renders at full resolution and replays in reduced motion", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      await page.goto(`${url}#one-french-gun`);
      const scene = page.locator(".wl-one-french-gun.active");
      await scene.locator(".wl-world[data-rendered]").waitFor();
      const size = await scene.locator(".wl-world canvas").evaluate(canvas => [canvas.width, canvas.height]);
      assert.deepEqual(size, [1920, 1080]);
      for (const [key, text] of [["ArrowRight", "loader steps away"], ["ArrowRight", "wheels"],
        ["ArrowRight", "heave"], ["ArrowLeft", "wheels"]]) {
        await page.keyboard.press(key);
        await scene.locator(".wl-say").filter({ hasText: text }).waitFor();
      }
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
    assert.deepEqual(drums("first-assaults", 0), ["assembly"]);
    assert.deepEqual(drums("first-assaults", 1), ["march"]);
    assert.ok(drums("first-assaults", 3).includes("charge"));
    assert.deepEqual(drums("the-guard-recoils", 3), []);
    assert.deepEqual(drums("the-guard-recoils", 4), ["recall"]);
    assert.deepEqual(drums("la-butte-du-lion", 0), []);
    assert.deepEqual(drums("la-butte-du-lion", 1), ["steady"]);
    assert.deepEqual(drums("la-butte-du-lion", 2), ["retreat"]);
  });
});
