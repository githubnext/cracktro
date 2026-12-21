import assert from "node:assert/strict";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CORE_ENGINE, starterIndex } from "../../skills/cracktro/scaffold.mjs";
import { ontologyReadyAt } from "../../skills/cracktro/build/ontology.js";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { stagePages, stagePagesDemos } from "./pages-demos.mjs";

async function stageAtRelease(t, stage, site) {
  t.mock.timers.enable({ apis: ["Date"], now: ontologyReadyAt });
  try { await stage(site); }
  finally { t.mock.timers.reset(); }
}

test("the starter and both demos display their local card before the runtime arrives", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-loader-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await writeFile(join(site, "runtime.js"), "// delayed runtime");
  await writeFile(join(site, "index.html"), starterIndex("Cracktro"));
  await cp(new URL("../../skills/cracktro/starter/favicon.svg", import.meta.url), join(site, "favicon.svg"));
  const { server, url } = await startPreview({ dir: site, serve: site, port: 0 });
  t.after(() => server.close());
  await stageAtRelease(t, stagePages, site);
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  for (const path of ["", "demos/tokengeist/", "demos/onnx-webgpu/"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const gate = Promise.withResolvers();
    await page.route("**/runtime.js", async route => {
      await gate.promise;
      await route.abort();
    });
    try {
      await page.goto(url + path, { waitUntil: "commit" });
      const image = page.locator("#cracktro-loader img");
      await image.waitFor({ timeout: 5000 });
      assert.equal(await image.evaluate(async img => { await img.decode(); return img.naturalWidth; }), 1200);
      const box = await image.boundingBox();
      assert.ok(box.width > 300 && box.x >= 0 && box.x + box.width <= 390, path);
      const favicon = await page.locator('link[rel="icon"]').evaluate(async link => {
        const icon = new Image(16, 16);
        icon.src = link.href;
        await icon.decode();
        return link.href;
      });
      assert.equal(favicon, `${url}${path}favicon.svg`);
    } finally {
      gate.resolve();
      await page.close();
    }
  }
});

test("the token factory traces routes and keeps comparisons visible through the benchmark beat", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-motion-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await Promise.all(CORE_ENGINE.map(file =>
    cp(join(import.meta.dirname, "../../skills/cracktro/engine", file), join(site, file))));
  await stageAtRelease(t, stagePagesDemos, site);
  const { server, url } = await startPreview({ dir: join(site, "demos", "onnx-webgpu"), serve: site, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.route("https://avatars.githubusercontent.com/**", route => route.fulfill({
    contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
  }));
  await page.goto(`${url}#title`);
  await page.waitForFunction(() => {
    const slide = document.querySelector(".slide.active.factory-cover");
    const sample = name => Number(slide?.style.getPropertyValue(`--factory-${name}`));
    const output = sample("output");
    return output > 0 && output < 1 && sample("intake") === 1 && sample("prefill") === 1 && sample("again") === 0;
  });
  await page.locator('.slide.active.factory-cover[style*="--factory-again: 1;"]').waitFor();

  await page.goto(`${url}#decode-attention`);
  const slide = page.locator(".slide.active.factory");
  await slide.locator('[aria-hidden="false"] h3', { hasText: "Before" }).waitFor();
  await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 5000 }));
  await page.keyboard.press("ArrowRight");
  await slide.locator(".factory-metaphor").waitFor();
  await page.waitForFunction(() => {
    const slide = document.querySelector('.slide.active[data-beat="1"]');
    const offset = phase => Number.parseFloat(getComputedStyle(slide.querySelector(`[data-flow="${phase}"]`)).strokeDashoffset);
    return slide && offset("entry") === 0 && offset("handoff") > 0 && offset("handoff") < 1;
  });
  assert.match(await slide.locator(".factory-metaphor").innerText(), /shared bench/);
  await page.locator('.slide.active[style*="--reveal-1: 1;"]').waitFor();
  await page.keyboard.press("ArrowRight");
  await slide.getByText("13.5 → 22.4 tok/s", { exact: true }).waitFor();
  await page.keyboard.press("ArrowLeft");
  await slide.locator(".factory-metaphor").waitFor();
  await page.keyboard.press("ArrowLeft");
  await slide.locator('[aria-hidden="false"] h3', { hasText: "Before" }).waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("ArrowRight");
  await page.locator('.slide.active[data-beat="1"][style*="--reveal-1: 1;"]').waitFor();
  assert.ok(await slide.locator('[data-flow="handoff"]').evaluateAll(paths =>
    paths.length > 0 && paths.every(path => Number.parseFloat(getComputedStyle(path).strokeDashoffset) === 0)));

  for (const id of ["draft-topk", "int4-verification"]) {
    await page.goto(`${url}#${id}`);
    const before = slide.locator('[data-compare-id="before"]');
    const after = slide.locator('[data-compare-id="after"]');
    await slide.locator('[data-compare-id="before"][aria-current="step"]').waitFor();
    assert.ok(await after.isVisible(), id);
    await page.keyboard.press("ArrowRight");
    await slide.locator('[data-compare-id="after"][aria-current="step"]').waitFor();
    await page.keyboard.press("ArrowRight");
    await slide.getByRole("heading", { name: "Measured result" }).waitFor();
    assert.ok(await before.isVisible() && await after.isVisible(), id);
  }
  for (const [demo, concept, label] of [["onnx-webgpu", "prefill", "Prefill"], ["tokengeist", "trace", "Recursive tracing"]]) {
    await page.goto(new URL(`../${demo}/#ontology&concept=${concept}`, url).href);
    const explorer = page.getByRole("region", { name: "Ontology explorer" });
    await explorer.locator("aside strong").getByText(label, { exact: true }).waitFor();
    assert.ok(await explorer.locator(".cg-et").count() > 0);
  }
  assert.deepEqual(errors, []);
});
