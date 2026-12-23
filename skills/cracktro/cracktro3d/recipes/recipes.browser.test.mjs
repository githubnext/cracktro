import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { SPATIAL_RECIPES } from "../../build/visualization.js";
import { serve } from "../../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../../verify/shoot.mjs";

test("spatial recipes replay their poses, hold, reverse, revisit and export", { timeout: 480000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/cracktro3d/recipes/`);
  await page.waitForFunction(() => window.CracktroDeck?.deck());
  for (const mode of ["reduce", "off", "live"]) {
    if (mode === "off") await page.emulateMedia({ reducedMotion: "no-preference" });
    if (mode !== "reduce") await page.keyboard.press("q");
    const scheme = mode === "off" ? "light" : "dark";
    const motion = await page.evaluate(scheme => {
      const deck = CracktroDeck.deck();
      deck.scheme(scheme);
      return { scheme: deck.scheme(), reduced: deck.motionState().reduced };
    }, scheme);
    assert.deepEqual(motion, { scheme, reduced: mode !== "live" });
    for (const id of SPATIAL_RECIPES) {
      t.diagnostic(`${mode}: ${id}`);
      const result = await page.evaluate(async ({ id, mode }) => {
        const deck = CracktroDeck.deck();
        const settle = () => deck.whenSettled({ timeout: 10000 });
        deck.go(id, { restart: true });
        await settle();
        const el = document.querySelector(".slide.active");
        const host = el.querySelector(".model");
        function pose() {
          const canvas = host.querySelector("canvas");
          if (!host.hasAttribute("data-rendered") || canvas?.getAttribute("aria-hidden") !== "true")
            throw new Error(`${id}: missing rendered scene`);
          const thumb = document.createElement("canvas");
          thumb.width = 140;
          thumb.height = 102;
          thumb.getContext("2d").drawImage(canvas, 0, 0, thumb.width, thumb.height);
          return thumb.toDataURL();
        }
        const poses = [pose()];
        if (mode === "live") {
          deck.step(1);
          await new Promise(resolve => requestAnimationFrame(resolve));
          deck.step(-1);
          await settle();
          if (pose() !== poses[0]) throw new Error(`${id}: interrupted step did not reverse`);
        }
        const total = deck.state().steps[1];
        const fps = [];
        for (let i = 0; i < total; i++) {
          let frames = 0, request;
          function count() {
            frames++;
            request = requestAnimationFrame(count);
          }
          const start = performance.now();
          deck.step(1);
          if (mode === "live") request = requestAnimationFrame(count);
          await settle();
          if (mode === "live") {
            cancelAnimationFrame(request);
            fps.push(Math.round(frames * 1000 / (performance.now() - start)));
          }
          const next = pose();
          if (next === poses.at(-1)) throw new Error(`${id}: no visual change at step ${poses.length}`);
          poses.push(next);
        }
        await new Promise(resolve => setTimeout(resolve, 120));
        if (pose() !== poses.at(-1)) throw new Error(`${id}: moving during hold`);
        if (mode === "reduce") {
          const shot = await deck.capture(id, { width: 640, height: 360 });
          if (shot.final !== "still" || !shot.image) throw new Error(`${id}: missing static capture`);
        }
        if (mode === "live") {
          for (let i = poses.length - 2; i >= 0; i--) {
            deck.step(-1);
            await settle();
            if (pose() !== poses[i]) throw new Error(`${id}: wrong reverse pose ${i}`);
          }
          deck.step(1); deck.step(-1); deck.step(1);
          await settle();
          if (pose() !== poses[1]) throw new Error(`${id}: rapid reversal`);
          deck.go(id === "concrete-scale" ? "cutaway-peel" : "concrete-scale");
          await settle();
          deck.go(id, { restart: true });
          await settle();
          if (pose() !== poses[0] || document.querySelectorAll(".study canvas").length !== 1)
            throw new Error(`${id}: revisit`);
        }
        return { fps, count: poses.length, description: host.getAttribute("aria-label"), text: el.querySelector("p").textContent };
      }, { id, mode });
      if (mode === "live") {
        t.diagnostic(`${id} live steps at 1080p: ${result.fps.join(", ")} FPS (target 60)`);
        if (process.env.CRACKTRO_RECIPE_PERF === "1")
          assert.ok(result.fps.every(rate => rate >= 30), `${id}: a presenter transition fell below 30 FPS`);
      }
      assert.ok(result.count >= 2 && result.count <= 5, id);
      assert.ok(result.description && result.description === result.text, id);
      assert.deepEqual(errors, []);
    }
  }
  await page.keyboard.press("s");
  await page.locator('dialog.cr-shr input[value="pdf"]').check({ force: true });
  const download = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "Download PDF" }).click();
  const pdf = await readFile(await (await download).path(), "latin1");
  assert.equal(Number(/\/Type \/Pages \/Kids \[[^\]]+\] \/Count (\d+)\b/.exec(pdf)?.[1]), SPATIAL_RECIPES.length);
  assert.deepEqual(errors, []);
});
