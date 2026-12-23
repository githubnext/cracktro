import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { startPreview } from "../skills/cracktro/serve.mjs";
import { launchBrowser, loadPlaywright } from "../skills/cracktro/verify/shoot.mjs";

test("gallery scenes expose the documented conclusion and restore each presenter hold", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());

  for (const [deck, id] of [["odyssey", "radio-shadow"], ["wanninkhof", "surface"]]) {
    const cwd = join(import.meta.dirname, deck);
    const { spatial } = JSON.parse(await readFile(join(cwd, "stories", `${id}.json`), "utf8"));
    const { server, url } = await startPreview({ cwd, port: 0, log() {} });
    t.after(() => server.close());
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(15000);
    await page.goto(`${url}#${id}`);
    const slide = page.locator(".slide.active");
    const canvas = slide.locator('[data-rendered] canvas[aria-hidden="true"]');
    await canvas.waitFor();
    const description = () => slide.getByRole("img").getAttribute("aria-label");
    const labels = [await description()];
    for (let i = 1; i < spatial.beats.length; i++) {
      await page.keyboard.press("ArrowRight");
      await page.locator(`.slide.active[style*="--reveal-${i}: 1;"]`).waitFor();
      await canvas.waitFor();
      labels.push(await description());
    }
    assert.equal(new Set(labels).size, spatial.beats.length);
    assert.equal(labels.at(-1), spatial.description);
    for (let i = labels.length - 1; i > 0; i--) {
      await page.keyboard.press("ArrowLeft");
      await page.locator(`.slide.active[style*="--reveal-${i}: 0;"]`).waitFor();
      assert.equal(await description(), labels[i - 1]);
    }
    await page.close();
  }
});
