import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../skills/cracktro/perf/perf.mjs";
import { gradeSoundtrack } from "../skills/cracktro/soundtrack-grade.mjs";
import { soundtrackPlan } from "../skills/cracktro/engine/soundtrack.js";
import { soundtrackSlides } from "../skills/cracktro/verify/soundtrack-slides.mjs";
import { launchBrowser, loadPlaywright, walkSlides } from "../skills/cracktro/verify/shoot.mjs";
import { readFile } from "node:fs/promises";
import { compileLocalization } from "../skills/cracktro/build/localization.js";
import { checkLocalizations } from "../skills/cracktro/build/localization-files.js";
import { lintDeck } from "../skills/cracktro/build/lint.js";
import { workspace } from "../skills/cracktro/workspace.mjs";

test("Waterloo has no animation clocks outside the graph", () => {
  const { findings } = lintDeck(fileURLToPath(new URL("waterloo/", import.meta.url)), undefined, { animations: true });
  assert.deepEqual(findings.filter(f => f.rule === "deck/animation-clock"), []);
});

test("the disputed sightline comparison changes the scene and outcome", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = fileURLToPath(new URL("../", import.meta.url));
  const { server, url } = await workspace(["--root", root, "preview", "demos/waterloo", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, "--enable-unsafe-swiftshader", process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" ") });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
  t.after(() => page.close());
  await page.goto(new URL("?lang=en#can-he-see-the-prussians", url).href);
  const slide = page.locator(".wl-can-he-see-the-prussians.active");
  const world = slide.locator(".wl-world[data-rendered]");
  await world.waitFor();
  const seven = slide.getByRole("button", { name: "7 km" });
  const eight = slide.getByRole("button", { name: "8 km" });
  const map = slide.getByRole("link", { name: "Compare both positions through a telescope (3D)" });
  await map.waitFor();
  const sightlinesURL = "https://waterloo-sightlines.netlify.app/#route";
  assert.equal(await map.getAttribute("href"), sightlinesURL);
  assert.equal(await map.getAttribute("target"), "_blank");
  assert.equal(await seven.getAttribute("aria-pressed"), "true");
  assert.equal(await slide.getByRole("heading", { name: "7 km: hidden" }).isVisible(), true);
  const before = await world.screenshot();
  await eight.focus();
  await page.keyboard.press("Enter");
  assert.equal(await eight.getAttribute("aria-pressed"), "true");
  assert.equal(await seven.getAttribute("aria-pressed"), "false");
  assert.equal(await slide.getByRole("heading", { name: "8 km: visible" }).isVisible(), true);
  assert.equal(await map.isVisible(), true);
  let changed = false;
  for (let i = 0; i < 10 && !changed; i++) {
    await page.waitForTimeout(100);
    changed = !before.equals(await world.screenshot());
  }
  assert.ok(changed, "switching distance should redraw the terrain scene");
  await seven.click();
  assert.equal(await slide.getByRole("heading", { name: "7 km: hidden" }).isVisible(), true);
  await page.goto(new URL("?lang=fr#can-he-see-the-prussians", url).href);
  await slide.getByRole("heading", { name: "7 km : cachés" }).waitFor();
  assert.equal(await slide.getByRole("link", { name: "Comparez les deux positions à la lunette (3D)" }).getAttribute("href"), sightlinesURL);
  await slide.getByRole("button", { name: "8 km" }).click();
  assert.equal(await slide.getByRole("heading", { name: "8 km : visibles" }).isVisible(), true);
});

test("the cipher scene stays rendered across repeated paints and step changes", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, "--enable-unsafe-swiftshader", process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" ") });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  t.after(() => page.close());
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/waterloo/?lang=en#a-letter-in-numbers`);
  const world = page.locator(".wl-a-letter-in-numbers.active .wl-world");
  await page.waitForFunction(() => document.querySelector(".wl-a-letter-in-numbers.active .wl-world[data-rendered]"));
  await page.waitForTimeout(250);
  assert.equal(await world.getAttribute("data-rendered"), "");

  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => document.querySelector(".wl-a-letter-in-numbers.active .wl-line")?.textContent.includes("Maret"));
  assert.equal(await world.getAttribute("data-rendered"), "");
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => document.querySelector(".wl-a-letter-in-numbers.active .wl-line")?.textContent.includes("Three years before"));
  assert.equal(await world.getAttribute("data-rendered"), "");
});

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
      if (name === "motion") {
        const missing = await page.evaluate(() => {
          const deck = window.CracktroDeck.deck();
          return deck.slides.filter(slide => slide.el.classList.contains("wl") &&
            (!slide.graph?.scene3D || slide.graph.soundtrack === undefined)).map(slide => slide.id);
        });
        assert.deepEqual(missing, [], "each authored Waterloo scene owns its renderer and score");
      }
      assert.deepEqual(await shown(page), expected);
      if (expected.line) {
        await page.evaluate(() => window.CracktroDeck.deck().localization);
        const line = await page.locator(".title-line").boundingBox();
        const slide = await page.locator(".wl-title.active").boundingBox();
        assert.ok(line.y > slide.y + slide.height / 2 && line.y + line.height <= slide.y + slide.height,
          "static marching instructions must stay inside the lower half of the title");
      }
      if (name === "forced colors") await page.locator(".wl-title .wl-description").waitFor();
      if (name !== "motion") return;
      await page.locator(".wl-title .wl-world[data-rendered]").waitFor();
      assert.ok(workers.some(path => path.endsWith("/voxel-worker.js")));
      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      assert.deepEqual(await shown(page), { line: true, wave: false });
    } finally { await page.close(); }
  });

  await t.test("the timeline minimap follows the battle clock in both directions", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      await page.goto(`${url}#hour-by-hour`);
      const field = page.locator(".slide.active .hour-field .wl-world[data-rendered]");
      await field.waitFor();
      assert.deepEqual(await page.locator(".slide.active .hour-key.units span").allTextContents(),
        ["Infanterie", "Cavalerie"]);
      const at = async time => {
        await page.waitForFunction(t => document.querySelector(".slide.active .hour-clock")?.textContent === t, time);
        return field.screenshot();
      };
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      const battery = await at("13:00");
      const horizon = () => page.locator(".slide.active .hour-sky").evaluate(el => el.style.getPropertyValue("--horizon"));
      const before = await horizon();
      await page.keyboard.press("ArrowRight");
      const arrival = await at("13:15");
      assert.notEqual(await horizon(), before);
      // Changing sunlight alone also changes the screenshot. Count the gold formation on the right.
      const formations = (png, charge = false) => page.evaluate(async ({ bytes, charge }) => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        if (!charge) {
          const strip = Math.floor(bitmap.width / 5);
          const { data } = ctx.getImageData(bitmap.width - strip, 0, strip, bitmap.height);
          let gold = 0;
          for (let i = 0; i < data.length; i += 4)
            if (data[i] === 242 && data[i + 1] === 194 && data[i + 2] === 48) gold++;
          const field = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
          let shot = 0, spill = 0;
          for (let i = 0; i < field.length; i += 4) {
            if (field[i] === 16 && field[i + 1] === 16 && field[i + 2] === 24) shot++;
            if (field[i] === 254 && field[i + 1] === 50 && field[i + 2] === 48) spill++;
          }
          return { gold, shot, spill };
        }
        // At 16:00 the centre of Ney's chevron rises above its wings, unlike the flat Guard.
        const blueTop = (x, y) => {
          const pixels = ctx.getImageData(x, y, 1, 40).data;
          for (let i = 0; i < pixels.length; i += 4)
            if (pixels[i] === 143 && pixels[i + 1] === 168 && pixels[i + 2] === 255) return i / 4;
          throw new Error(`Missing French formation at ${x}, ${y}`);
        };
        const rise = (x, y) => Math.min(blueTop(x - 12, y), blueTop(x + 12, y)) - blueTop(x, y);
        return { cavalry: rise(206, 104), guard: rise(222, 300) };
      }, { bytes: Array.from(png), charge });
      const volley = await formations(battery), quiet = await formations(arrival);
      assert.ok(quiet.gold > volley.gold, "the Prussians did not appear");
      assert.ok(volley.shot > 0 && volley.spill > 0, "the battery should show cannonballs and an impact");
      assert.equal(quiet.shot + quiet.spill, 0, "the volley should clear before the Prussians arrive");
      await page.keyboard.press("ArrowLeft");
      assert.ok(battery.equals(await at("13:00")), "rewinding did not restore the earlier formations");
      assert.equal(await horizon(), before);
      for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
      const { cavalry, guard } = await formations(await at("16:00"), true);
      assert.ok(cavalry >= 6 && Math.abs(guard) <= 2, `Expected chevron and flat bars, got rises ${cavalry}, ${guard}`);
    } finally { await page.close(); }
  });

  await t.test("landing language choices select a language, advance, and remember the selection", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(url);
      const title = page.locator(".wl-title");
      const french = title.getByRole("button", { name: "Français (1815)", exact: true });
      const english = title.getByRole("button", { name: "English", exact: true });
      await french.waitFor();
      await page.evaluate(() => window.CracktroDeck.deck().localization);
      assert.equal(await french.getAttribute("aria-pressed"), "true");
      await french.click();
      await page.locator(".wl-count-the-enemy.active").waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "fr");

      await page.evaluate(() => window.CracktroDeck.deck().go("title", { restart: true }));
      await page.locator(".wl-title.active").waitFor();
      await english.click();
      await page.locator(".wl-count-the-enemy.active").waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "en");

      await page.reload();
      await page.locator(".slide.active").waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      await page.evaluate(() => window.CracktroDeck.deck().go("title", { restart: true }));
      await page.locator(".wl-title.active").waitFor();
      await french.click();
      await page.locator(".wl-count-the-enemy.active").waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "fr");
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

  for (const [id, selector] of [
    ["ride-the-order", ".wl-view"],
    ["read-the-drums", ".drum-player"],
    ["before-elba", ".bust"],
    ["grognards", ".bust"],
  ]) await t.test(`${id} has idle figure motion independent of the beats`, async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 1280, height: 720 } });
    try {
      await page.goto(`${url}#${id}`);
      const slide = page.locator(`.wl-${id}.active`);
      const figure = slide.locator(selector);
      await figure.locator(".wl-world[data-rendered]").waitFor();
      if (id === "ride-the-order") {
        const poses = await page.evaluate(() => {
          const node = { id: "horse-test", instances: new Float32Array(64 * 19), version: 0 };
          const horse = new window.WaterlooArmies.Brush(node);
          return [null, { time: 1, strength: .65 }, { time: 2, strength: .65 }].map(motion => {
            horse.figureMotion = motion;
            horse.begin().horse(0, 0, 0, Math.PI / 2, { phase: .4, tilt: .1 }).end();
            const boxes = Array.from({ length: node.count }, (_, i) => Array.from(node.instances.slice(i * 19, (i + 1) * 19)));
            return { head: boxes[5], hooves: boxes.slice(-12).filter((_, i) => i % 3 === 2) };
          });
        });
        assert.notDeepEqual(poses[1].head, poses[2].head, "the resting horse did not nod");
        assert.deepEqual(poses.map(p => p.hooves), Array(3).fill(poses[0].hooves), "idle motion altered the authored trot pose");
      }
      const before = await figure.screenshot();
      await page.waitForTimeout(750);
      assert.ok(!before.equals(await figure.screenshot()), "the figure froze at rest");

      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      // The neutral graph sample can render after the motion-off class appears.
      let previous = await figure.screenshot();
      let stopped = false;
      for (let i = 0; i < 4 && !stopped; i++) {
        await page.waitForTimeout(750);
        const current = await figure.screenshot();
        stopped = previous.equals(current);
        previous = current;
      }
      assert.ok(stopped, "the figure kept moving with motion off");
    } finally { await page.close(); }
  });

  await t.test("temperature marks follow the graph through a reveal and rewind", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}?lang=fr#year-without-summer`);
      const slide = page.locator(".wl-year-without-summer.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      const late = () => slide.locator(".late").evaluateAll(nodes => nodes.map(node => getComputedStyle(node).opacity));
      for (let i = 1; i <= 3; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      assert.equal(await slide.locator(".dot").last().evaluate(node => getComputedStyle(node).opacity), "1");
      assert.ok(await slide.locator(".summer > svg").getByText("moyenne", { exact: true }).isVisible());
      assert.deepEqual(await late(), ["0", "0", "0"]);
      await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-4: 1;"]').waitFor();
      assert.deepEqual(await late(), ["1", "1", "1"]);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-4: 0;"]').waitFor();
      assert.deepEqual(await late(), ["0", "0", "0"]);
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

  await t.test("both portraits render in high resolution with accessible descriptions", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      for (const [id, name] of [["before-elba", /Napoleon in a black bicorne/], ["grognards", /Old Guard grenadier/]]) {
        await page.goto(`${url}?lang=en#${id}`);
        const portrait = page.locator(`.wl-${id}.active`).getByRole("img", { name });
        const canvas = portrait.locator(".wl-world[data-rendered] canvas");
        const [width, height] = await canvas.evaluate(el => [el.width, el.height]);
        assert.ok(width >= 1920 && height >= 1080, `${id} portrait rendered at ${width} x ${height}`);
      }
    } finally { await page.close(); }
  });

  await t.test("the cannon reveal spills blood only along the dry lane and clears it on back", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference" });
    try {
      await page.goto(`${url}#cannon-versus-mud`);
      await page.locator(".wl-cannon-versus-mud.active .wl-world[data-rendered]").waitFor();
      await page.evaluate(() => {
        const { Brush } = window.WaterlooArmies;
        const death = Brush.prototype.death;
        window.spills = [];
        Brush.prototype.death = function (x, y, z, progress, scale) {
          const before = this.n;
          const result = death.call(this, x, y, z, progress, scale);
          if (this.n > before) window.spills.push({ z, progress });
          return result;
        };
      });
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => window.spills.length > 0);
      await page.locator('.slide.active[style*="--reveal-1: 1;"]').waitFor();
      await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-2: 1;"]').waitFor();
      const spills = await page.evaluate(() => window.spills);
      assert.ok(spills.every(({ z, progress }) => z < 0 && progress > 0 && progress < 1));
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 20000 }));
      assert.equal(await page.evaluate(() => window.spills.length), spills.length);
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
      await page.goto(`${url}?lang=en#flight-of-the-eagle`);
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

  await t.test("the uphill charge reaches the guns and rewinds in reduced motion", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 960, height: 540 } });
    try {
      await page.goto(`${url}?lang=fr#up-the-ridge`);
      const scene = page.locator(".wl-up-the-ridge.active");
      await scene.locator(".wl-world[data-rendered]").waitFor();
      const field = () => page.screenshot({ clip: { x: 120, y: 150, width: 720, height: 270 } });
      const approach = await field();
      await page.keyboard.press("ArrowRight");
      await scene.locator(".wl-line").filter({ hasText: "Le canon tonne" }).waitFor();
      assert.ok(!approach.equals(await field()));
      await page.keyboard.press("ArrowLeft");
      await scene.locator(".wl-line").filter({ hasText: "dix mille" }).waitFor();
      assert.deepEqual(await field(), approach);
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
      await page.goto(`${url}?lang=en#la-butte-du-lion`);
      const slide = page.locator(".wl-la-butte-du-lion.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 3; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
        assert.ok(await slide.locator(".wl-world[data-rendered] canvas").isVisible());
        if (i === 1) assert.match(await slide.locator(".wl-description").textContent(), /Workers haul baskets/);
      }
      assert.match(await slide.locator(".wl-line").textContent(), /226 steps.*41 metres/);
      assert.match(await slide.locator(".wl-description").textContent(), /visitors climb.*Hot-air balloons.*planes/);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-3: 0;"]').waitFor();
      assert.equal(await slide.locator(".wl-when").textContent(), "1826");
      assert.doesNotMatch(await slide.locator(".wl-description").textContent(), /balloons|planes/);
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  });

  await t.test("the battlefield clears by late morning, reddens under fire and darkens after dusk", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}#hour-by-hour`);
      await page.locator(".wl-hour-by-hour.active").waitFor();
      const [storm, morning, opening, battery, cavalry, guard, night] = await page.evaluate(() =>
        [2, 8, 11.5, 13, 16, 19.5, 21.5].map(window.WaterlooField.battleLight));
      assert.ok(storm.low[0] < morning.low[0] && morning.low[0] < opening.low[0]);
      assert.ok(opening.low[2] > opening.low[0] && opening.dir[0] > 0);
      assert.ok(opening.haze < battery.haze && battery.haze < cavalry.haze);
      assert.ok(cavalry.low[0] > cavalry.low[2] && cavalry.fog[0] < opening.fog[0]);
      assert.ok(cavalry.dir[0] < 0 && cavalry.dir[1] > guard.dir[1]);
      assert.ok(night.low[0] < guard.low[0] && night.low[2] > night.low[0]);
    } finally { await page.close(); }
  });

  await t.test("battle smoke drifts over the 16:00 charge without advancing the sun", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 960, height: 540 } });
    try {
      await page.goto(`${url}#horses-and-squares`);
      await page.locator(".wl-horses-and-squares.active .wl-world[data-rendered]").waitFor();
      const sky = () => page.screenshot({ clip: { x: 60, y: 2, width: 560, height: 18 } });
      const before = await sky();
      await page.waitForTimeout(750);
      assert.ok(!before.equals(await sky()), "smoke froze during the hold");
      assert.equal(await page.locator(".active .wl-time").textContent(), "16:00");
      await page.keyboard.press("q");
      await page.waitForFunction(() => document.documentElement.classList.contains("motion-off"));
      await page.waitForTimeout(500);
      const still = await sky();
      await page.waitForTimeout(750);
      assert.deepEqual(await sky(), still);
      const red = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
        return data.every((v, i) => i % 4 !== 0 || v > data[i + 1] && v > data[i + 2]);
      }, Array.from(still));
      assert.ok(red, "the held sky should still be smoke-red");
    } finally { await page.close(); }
  });

  await t.test("rain keeps moving during a held Waterloo night step", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 960, height: 540 } });
    try {
      await page.goto(`${url}#night-of-rain`);
      await page.locator(".wl-night-of-rain.active .wl-world[data-rendered]").waitFor();
      const rain = { x: 180, y: 80, width: 300, height: 240 };
      const before = await page.screenshot({ clip: rain });
      await page.waitForTimeout(750);
      assert.ok(!before.equals(await page.screenshot({ clip: rain })), "rain froze while the first camp beat was held");
      await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-1: 1;"]').waitFor();
      const held = await page.screenshot({ clip: rain });
      await page.waitForTimeout(750);
      assert.ok(!held.equals(await page.screenshot({ clip: rain })), "rain froze after advancing a step");
    } finally { await page.close(); }
  });

  await t.test("the sky keeps moving without shifting the completed Lion’s Mound", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 960, height: 540 } });
    try {
      await page.goto(`${url}#la-butte-du-lion`);
      await page.locator(".wl-la-butte-du-lion.active .wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 3; i++) await page.keyboard.press("ArrowRight");
      await page.locator('.slide.active[style*="--reveal-3: 1;"] .wl-world[data-rendered] canvas').waitFor();
      const sky = { x: 305, y: 10, width: 650, height: 155 };
      const slope = { x: 350, y: 220, width: 70, height: 100 };
      const before = await page.screenshot({ clip: sky });
      const ground = await page.screenshot({ clip: slope });
      assert.ok(!before.equals(await page.screenshot({ clip: sky })), "sky froze after the reveal");
      assert.ok(ground.equals(await page.screenshot({ clip: slope })), "mound moved during the hold");
    } finally { await page.close(); }
  });

  await t.test("Back from the lone hat restores the St Helena portrait and memoirs", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}?lang=en#the-last-island`);
      const slide = page.locator(".wl-the-last-island.active");
      await slide.locator(".wl-world[data-rendered]").waitFor();
      for (let i = 1; i <= 7; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      assert.match(await slide.locator(".wl-description").textContent(), /Only Napoleon's black hat/);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-7: 0;"]').waitFor();
      assert.match(await slide.locator(".wl-description").textContent(), /stick resting on the ground/);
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
      for (let i = 1; i <= 6; i++) {
        await page.keyboard.press("ArrowRight");
        await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      }
      const map = page.locator(".slide.active .wl-tag.place:visible");
      await map.first().waitFor();
      assert.deepEqual(await map.allTextContents(), ["Hougoumont", "La Haye Sainte", "Plancenoit"]);
      assert.match(await page.locator(".slide.active .tally section").innerText(), /19 juin.*50\s000/s);
      const lights = await page.locator(".slide.active .wl-view > canvas").evaluate(canvas => {
        const { data, width } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        const colors = [0x6db6ff, 0xff926d, 0xffdb49];
        const counts = [0, 0, 0], southeast = [0, 0, 0];
        // Sample one pixel per map cell, excluding the road and contour colours.
        for (let y = 224; y <= 784; y += 7) for (let x = 70; x <= 1330; x += 7) {
          const i = (y * width + x) * 4;
          const army = colors.indexOf(data[i] << 16 | data[i + 1] << 8 | data[i + 2]);
          if (army < 0) continue;
          counts[army]++;
          if (x > 900 && y > 500) southeast[army]++;
        }
        return { counts, southeast };
      });
      assert.deepEqual(lights.counts, [2500, 1700, 700]);
      assert.ok(lights.southeast[0] > 100 && lights.southeast[2] > 350 && lights.southeast[1] < 50);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-6: 0;"]').waitFor();
      assert.equal(await map.count(), 0);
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
      await page.goto(`${url}?lang=en#theories`);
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

  await t.test("voxel figures glow and open the same plate as the slide thumbnail", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}?lang=en#before-elba`);
      const active = page.locator(".slide.active");
      const subject = active.locator(".cr-voxel-subject");
      const dialog = page.getByRole("dialog");
      for (const id of ["before-elba", "grognards", "beat-the-charge", "read-the-drums", "the-last-island"]) {
        await page.evaluate(id => window.CracktroDeck.deck().go(id), id);
        await page.locator(`.wl-${id}.active .wl-world[data-rendered]`).waitFor();
        if (id === "the-last-island") {
          assert.equal(await subject.isVisible(), false);
          for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
        }
        await subject.hover();
        assert.notEqual(await subject.evaluate(el => getComputedStyle(el).boxShadow), "none", id);
        await subject.click();
        await dialog.waitFor();
        assert.equal(await dialog.locator("img").getAttribute("src"),
          await active.locator(".cr-historical img").evaluate(img => img.src), id);
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        await page.waitForFunction(() => document.activeElement.matches(".cr-voxel-subject"));
      }
      await page.keyboard.press("ArrowRight");
      await subject.waitFor({ state: "hidden" });
    } finally { await page.close(); }
  });

  await t.test("the historical gallery preserves each plate's French description and source", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    try {
      await page.goto(`${url}?lang=fr#the-hill-is-a-trap`);
      await page.evaluate(() => window.CracktroDeck.deck().localization);
      const trigger = page.locator(".slide.active .cr-historical button");
      assert.equal(await trigger.locator(".cr-historical-count").textContent(), "1 / 2");
      await trigger.click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: "Image suivante" }).click();
      assert.match(await dialog.locator("h2").textContent(), /Les crêtes de Waterloo en coupe \(The Waterloo ridges in section\)/);
      assert.match(await dialog.locator("img").getAttribute("alt"), /deux crêtes opposées/);
      assert.match(await dialog.locator("#evd-d").innerText(), /Illustrateur non crédité[\s\S]*Interprétation postérieure/);
      assert.match(await dialog.getByRole("link", { name: /Source originale/ }).getAttribute("href"), /i155\.jpg$/);
      await page.keyboard.press("Escape");
      await trigger.locator("css=:scope:focus").waitFor();
    } finally { await page.close(); }
  });

  await t.test("French resources cover every slide and step, including dynamic accessible text", async () => {
    const readJSON = async path => JSON.parse(await readFile(new URL(`waterloo/${path}`, import.meta.url), "utf8"));
    const [manifest, en, fr] = await Promise.all(["localization.json", "locales/en.json", "locales/fr.json"].map(readJSON));
    assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
    assert.deepEqual(compileLocalization(manifest, { en, fr }).warnings, []);
    checkLocalizations(fileURLToPath(new URL("waterloo/", import.meta.url)));
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    try {
      await page.goto(`${url}#title`);
      await page.evaluate(() => window.CracktroDeck.deck().localization);
      assert.equal(await page.locator("html").getAttribute("lang"), "fr");
      assert.match(await page.locator(".title-line").textContent(), /18 juin 1815/);
      const sourceOnly = Object.entries(en).filter(([key, text]) => fr[key].trim() !== text.trim()).map(([, text]) => text.trim());
      const slides = await page.evaluate(() => window.CracktroDeck.deck().list());
      const fallbacks = [];
      await walkSlides(page, slides, { timeout: 20000, async visit({ slide, step }) {
        await page.evaluate(async () => (await window.CracktroDeck.deck().localization).relayout());
        if (!step && slide.id !== "bibliography") {
          const plate = page.locator(".slide.active .cr-historical");
          const { ref, alt, credit } = await plate.evaluate(async el => {
            const img = el.querySelector("img");
            await img.decode();
            return { ref: img.dataset.ctImage, alt: img.alt, credit: el.querySelector("a").hash };
          });
          assert.equal(alt, fr[`historical.${ref}`], slide.id);
          assert.equal(credit, `#bibliography&ref=${ref}`, slide.id);
        }
        const remaining = await page.evaluate(source => {
          const english = new Set(source), root = document.querySelector(".slide.active");
          const values = [];
          for (const heading of root.querySelectorAll("h1,h2,h3")) if (english.has(heading.textContent.trim())) values.push(heading.textContent.trim());
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (node.parentElement.closest("script,style,.ch,[hidden]")) continue;
            if (english.has(node.nodeValue.trim())) values.push(node.nodeValue.trim());
          }
          for (const el of root.querySelectorAll("[aria-label],[title]")) {
            for (const attr of ["aria-label", "title"]) if (english.has(el.getAttribute(attr))) values.push(el.getAttribute(attr));
          }
          return values;
        }, sourceOnly);
        fallbacks.push(...remaining.map(text => `${slide.id}/${step}: ${text}`));
        if (slide.id === "year-without-summer" && step === 4) {
          const chart = page.locator(".slide.active .summer");
          const head = await page.locator(".slide.active .wl-head").boundingBox();
          assert.ok((await chart.boundingBox()).y >= head.y + head.height);
          assert.match(await chart.textContent(), /1816: −1,64 °C/);
          assert.doesNotMatch(await chart.textContent(), /average/);
        }
        if (slide.id === "two-battles-at-once" && step === 4) {
          const button = page.locator(".slide.active .prussian-hours button");
          const time = page.locator(".slide.active .wl-time");
          const held = await time.textContent();
          await button.click();
          assert.equal(await page.locator(".slide.active #prussian-comparison section:visible").count(), 2);
          assert.equal(await time.textContent(), held);
          await button.click();
          assert.equal(await button.getAttribute("aria-expanded"), "false");
        }
        if (slide.id === "hour-by-hour" && step === slide.steps) {
          const cards = await page.locator(".slide.active .hs-card").evaluateAll(nodes => nodes.map(node => {
            const { left, right } = node.getBoundingClientRect();
            return left >= 0 && right <= innerWidth && node.scrollHeight <= node.clientHeight + 1;
          }));
          assert.deepEqual(cards, Array(10).fill(true));
        }
        if (slide.id === "theories" && step === 4) {
          assert.deepEqual(await page.locator(".slide.active .theory-verdict").allTextContents(),
            ["FAUX", "FAUX", "NON ÉTABLI", "ÉTAYÉ"]);
          const clipped = await page.locator(".slide.active .theory-shelf li").evaluateAll(cards => cards.flatMap(card => {
            const claim = card.querySelector(".theory-claim"), paragraph = card.querySelector(".theory-result p");
            const range = document.createRange();
            range.selectNodeContents(claim);
            const divider = claim.getBoundingClientRect().bottom - parseFloat(getComputedStyle(claim).borderBottomWidth);
            return range.getBoundingClientRect().bottom > divider ||
              paragraph.getBoundingClientRect().bottom > card.getBoundingClientRect().bottom
              ? [claim.textContent] : [];
          }));
          assert.deepEqual(clipped, []);
        }
        if (slide.id === "flight-of-the-eagle" && step === 5) {
          assert.equal(await page.locator(".slide.active .wl-tag.battle").textContent(), "Les Quatre-Bras de Baisy-Thy\nBataille du 16 juin");
          assert.match(await page.locator(".slide.active .wl-line").textContent(), /vous suivez Wellington par Genappe/);
        }
        if (slide.id === "the-last-island" && step === 6) {
          assert.match(await page.locator(".slide.active .wl-line").textContent(), /À Longwood House, vous dictez vos mémoires/);
          assert.match(await page.locator(".slide.active .wl-description").textContent(), /Vue rapprochée à Sainte-Hélène/);
        }
        if (slide.id === "la-butte-du-lion" && step === 3) {
          assert.match(await page.locator(".slide.active .wl-line").textContent(), /226 marches.*41 mètres/);
          assert.match(await page.locator(".slide.active .wl-description").textContent(), /montgolfières.*deux avions/);
        }
        if (slide.id === "flying-ambulances" && step === 4) {
          assert.match(await page.locator(".slide.active .wl-line").textContent(), /lord Uxbridge.*anecdote/i);
          assert.match(await page.locator(".slide.active .wl-source").textContent(), /scie.*amputer lord Uxbridge/i);
        }
        if (slide.id === "flying-ambulances" && step === 2) {
          assert.deepEqual(await page.locator(".slide.active .wl-controls button").allTextContents(),
            ["1 Bras rompu", "2 Pouls foible", "3 Entaille à la main"]);
          assert.deepEqual(await page.locator(".slide.active .wl-tag:visible").allTextContents(),
            ["1 Bras rompu, parle", "2 Pouls foible, silencieux", "3 Entaille à la main, assis"]);
          await page.getByRole("button", { name: "1 Bras rompu", exact: true }).click();
        }
        if (slide.id === "flying-ambulances" && step === 3) {
          assert.match(await page.locator(".slide.active .wl-line").textContent(), /Vous aviez choisi l’homme au bras rompu/);
          await page.evaluate(() => window.CracktroDeck.deck().step(-1));
          await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 20000 }));
          await page.getByRole("button", { name: "3 Entaille à la main", exact: true }).click();
          await page.evaluate(() => window.CracktroDeck.deck().step(1));
          await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 20000 }));
          assert.match(await page.locator(".slide.active .wl-line").textContent(), /Vous aviez choisi le blessé à la main/);
        }
        if (slide.id === "read-the-drums") {
          assert.ok(await page.getByRole("img", { name: /coup simple/ }).count() > 0);
          assert.equal(await page.getByRole("img", { name: /\b(?:rest|tap|accent|flam|short roll|held roll|hold)\b/ }).count(), 0);
          assert.match(await page.locator(".slide.active .drum-stories").textContent(), /quatorze ans.*304 tambours britanniques.*vingt-cinq ans/);
        }
        if (slide.id === "one-cube-ten-men" && step === 4) {
          const labels = await page.locator(".slide.active .wl-tag:visible").allTextContents();
          for (const prefix of ["Les vôtres :", "Wellington :", "Blücher :"]) {
            assert.ok(labels.some(label => label.startsWith(prefix)), prefix);
          }
        }
        if ((slide.id === "flight-of-the-eagle" && step === 5) || (slide.id === "one-cube-ten-men" && step === 4)) {
          const overlaps = await page.evaluate(() => {
            const root = document.querySelector(".slide.active");
            const visible = el => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
            const furniture = [...root.querySelectorAll(".wl-head,.wl-right,.wl-foot")].filter(visible);
            return [...root.querySelectorAll(".wl-tag")].filter(visible).flatMap(tag => {
              const a = tag.getBoundingClientRect();
              return furniture.filter(el => {
                const b = el.getBoundingClientRect();
                return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
              }).map(el => `${tag.textContent} overlaps ${el.className}`);
            });
          });
          assert.deepEqual(overlaps, []);
        }
      } });
      assert.deepEqual(fallbacks, []);
      await page.evaluate(() => window.CracktroDeck.deck().go("read-the-drums"));
      const cycle = page.locator('.cr-toolbar [data-toolbar-id="cracktro-locale"]');
      await cycle.click();
      assert.equal(await page.locator(".slide.active h2").textContent(), "Three orders on one drum");
      await cycle.click();
      assert.equal(await page.locator(".slide.active h2").textContent(), "Trois ordres sur un tambour");
      const citation = page.locator(".slide.active [data-bibliography-refs=bnf-tambours]");
      assert.equal(await citation.textContent(), "Instruction des tambours de 1754");
      assert.match(await citation.getAttribute("href"), /./);
      await page.getByRole("button", { name: "Jouer La Charge", exact: true }).click();
      await page.waitForFunction(() => /On répète|Le tambour ne peut se faire entendre/.test(document.querySelector(".slide.active [role=status]").textContent));
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  });

  await t.test("the 11:30 battery sounds once per gun and stays quiet on muted replay", async () => {
    const page = await browser.newPage({ reducedMotion: "no-preference" });
    try {
      await page.goto(`${url}#night-of-rain`);
      await page.locator(".wl-night-of-rain.active .wl-world[data-rendered]").waitFor();
      await page.evaluate(() => {
        window.CracktroDeck.deck().sound(true);
        const scene = document.querySelector(".wl-night-of-rain");
        window.booms = [];
        const ramp = AudioParam.prototype.exponentialRampToValueAtTime;
        AudioParam.prototype.exponentialRampToValueAtTime = function (value, end) {
          // The kick's pitch sweep ends at 48 Hz.
          if (value === 48) window.booms.push(Number(scene.style.getPropertyValue("--reveal-4")));
          return ramp.call(this, value, end);
        };
      });
      for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
      const settled = page.locator('.slide.active[style*="--reveal-4: 1;"]');
      await settled.waitFor();
      const shots = await page.evaluate(() => window.booms);
      assert.equal(shots.length, 6);
      assert.ok(shots.every(v => v > .38 && v < 1), `unexpected volley timing: ${shots}`);
      await page.keyboard.press("ArrowLeft");
      await page.locator('.slide.active[style*="--reveal-4: 0;"]').waitFor();
      await page.evaluate(() => window.CracktroDeck.deck().sound(false));
      await page.keyboard.press("ArrowRight");
      await settled.waitFor();
      assert.deepEqual(await page.evaluate(() => window.booms), shots);
    } finally { await page.close(); }
  });

  await t.test("the French gun crew renders at full resolution and replays in reduced motion", async () => {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1920, height: 1080 } });
    try {
      await page.goto(`${url}?lang=en#one-french-gun`);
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
    assert.deepEqual(drums("up-the-ridge", 0), ["gallop"]);
    assert.deepEqual(drums("up-the-ridge", 1), ["gallop"]);
    assert.deepEqual(drums("the-guard-recoils", 3), []);
    assert.deepEqual(drums("the-guard-recoils", 4), ["recall"]);
    assert.deepEqual(drums("la-butte-du-lion", 0), []);
    assert.deepEqual(drums("la-butte-du-lion", 1), ["steady"]);
    assert.deepEqual(drums("la-butte-du-lion", 2), ["retreat"]);
  });
});
