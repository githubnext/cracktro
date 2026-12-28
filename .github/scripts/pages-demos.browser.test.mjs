import assert from "node:assert/strict";
import { glob, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { serve } from "../../skills/cracktro/perf/perf.mjs";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { launchBrowser, loadPlaywright, soundtrackMeter } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { stagePages } from "./pages-demos.mjs";

async function roundTripSpread(page, id, part = "visual") {
  const position = () => page.evaluate(() => [location.hash, CracktroDeck.deck().state().steps]);
  const before = await position();
  await page.keyboard.press("i");
  await page.locator(`[data-cr-panel="${id}"]`).waitFor();
  await page.keyboard.press("Escape");
  const frame = page.locator(`[data-cr-frame="${id}"]`);
  await frame.locator(`[data-cr-part="${part}"]`).first().waitFor();
  await page.keyboard.press("Enter");
  await page.locator(`[data-cr-panel="${id}"]`).waitFor();
  await page.keyboard.press("i");
  await page.locator('.stage[data-layout="grid"]').waitFor();
  assert.deepEqual(await position(), before);
}

test("the Pages tutorial ignores stale classic runtime URLs when opening lazy engines", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const temp = await mkdtemp(join(tmpdir(), "cracktro-pages-engine-cache-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  await stagePages(join(temp, "cracktro"));
  const server = await serve(temp);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const tab = await browser.newPage({ reducedMotion: "reduce" });
  const base = `http://127.0.0.1:${server.address().port}/cracktro/`;
  tab.setDefaultTimeout(10000);
  const stale = [], errors = [];
  tab.on("pageerror", error => errors.push(error.message));
  // Simulate a cache serving old bytes at the classic runtime URLs.
  await tab.route(/\/runtime\/[^/]+\.js(?:\?|$)/, route => {
    stale.push(new URL(route.request().url()).pathname);
    return route.fulfill({ contentType: "application/javascript", body: "/* cached classic script */" });
  });
  await tab.goto(`${base}demo/#feature-city`);
  assert.deepEqual(stale, [], "the tutorial must not request the cached classic runtime");
  await tab.locator(".ccity[role=region]").waitFor();
  await tab.keyboard.press("ArrowRight");
  assert.equal(await tab.locator('.ccity-sr [data-id="issue-34"]').getAttribute("aria-pressed"), "true");
  await tab.goto(`${base}demo/#feature-graph`);
  await tab.locator(".cg-screen .cg").waitFor();
  await tab.goto(`${base}demo/#feature-kinetic`);
  await tab.locator(".slide.active .kn").waitFor();
  await tab.keyboard.press("ArrowRight");
  await tab.waitForFunction(() => window.CracktroDeck.deck().state().steps[0] === 1);
  assert.deepEqual(stale, [], "lazy engines must not request cached classic scripts");
  assert.deepEqual(errors, []);
});

test("every published deck reuses its opening slide across repeated layout changes", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-spreads-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await stagePages(site);
  const { server, url } = await startPreview({ dir: site, serve: site, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  for await (const path of glob(["demo/index.html", "demos/*/index.html"], { cwd: site })) {
    await t.test(path, async t => {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      t.after(() => page.close());
      page.setDefaultTimeout(7500);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(url + path.replaceAll("\\", "/"));
      const slide = await page.locator('.stage[data-layout="grid"] .slide.active').elementHandle();
      const id = await page.evaluate(() => CracktroDeck.deck().state().id);
      for (let i = 0; i < 2; i++) {
        await roundTripSpread(page, id, "title");
        assert.ok(await slide.evaluate(el => el.isConnected && el.classList.contains("active")));
        assert.equal(await page.locator("[data-cr-frame]").count(), 0);
      }
      assert.deepEqual(errors, []);
    });
  }
});

test("the gallery skin controls the turning grid and respects reduced motion without JavaScript", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = join(import.meta.dirname, "../../skills/cracktro/workspace/fixtures/observatory");
  const { server, url } = await workspace(["preview", "--source", "--root", root, "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: "no-preference", viewport: { width: 390, height: 844 } });
  await page.goto(url);
  const backdrop = page.locator(".gallery-backdrop");
  assert.equal(await backdrop.evaluate(el => getComputedStyle(el).color), "rgb(184, 164, 255)");
  const angles = await backdrop.evaluate(el => {
    const [turn] = el.getAnimations({ subtree: true });
    return [0, 120000].map(time => {
      turn.currentTime = time;
      return getComputedStyle(el, "::before").rotate;
    });
  });
  assert.deepEqual(angles, ["15deg", "105deg"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await backdrop.evaluate(el => getComputedStyle(el, "::before").animationName), "none");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.getByRole("link", { name: /A curtain of light/ }).click();
  assert.equal(new URL(page.url()).pathname, "/aurora/");
});

test("the starter and published demos load a local card and favicon before the runtime arrives", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-loader-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await stagePages(site);
  const { server, url } = await startPreview({ dir: site, serve: site, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  for await (const card of glob(["demo/og.png", "demos/**/og.png"], { cwd: site })) {
    const path = card.replaceAll("\\", "/").replace(/og\.png$/, "");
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

test("the starter directory opens staged demos in new tabs with working presenter controls", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const temp = await mkdtemp(join(tmpdir(), "cracktro-pages-directory-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const site = join(temp, "cracktro");
  await stagePages(site);
  const server = await serve(temp);
  const url = `http://127.0.0.1:${server.address().port}/cracktro/`;
  const starterUrl = new URL("demo/", url).href;
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  const [checkpoint] = await Promise.all([
    page.waitForResponse(`${url}runtime/esm/checkpoint.js`),
    page.goto(`${starterUrl}#checkpoint`),
  ]);
  assert.ok(checkpoint.ok());
  await page.locator(".slide.active .ck-q").waitFor();
  await page.goto(`${starterUrl}#feature-demos`);
  const speaker = page => page.getByRole("button", { name: "Toggle sound (M)", exact: true });
  await speaker(page).click();
  assert.equal(await speaker(page).getAttribute("aria-pressed"), "false");
  if (process.env.CRACKTRO_STARTER_SCREENSHOT) {
    await page.locator(".slide.active .ct-demo-directory").waitFor();
    await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 5000 }));
    await page.screenshot({ path: process.env.CRACKTRO_STARTER_SCREENSHOT });
  }

  const chlorineCard = page.locator(".slide.active").getByRole("link", { name: /The Last Chlorine/ });
  assert.equal(await chlorineCard.getAttribute("href"), "../demos/the-last-chlorine/");
  const [chlorine] = await Promise.all([page.waitForEvent("popup"), chlorineCard.click()]);
  const chlorineUrl = new URL("demos/the-last-chlorine/", url);
  await chlorine.locator(".slide.active").getByRole("heading", { name: "The Last Chlorine" }).waitFor({ timeout: 7500 });
  assert.equal(new URL(chlorine.url()).pathname, chlorineUrl.pathname);
  await chlorine.getByRole("button", { name: "More tools" }).click();
  await chlorine.getByRole("menuitem", { name: "Browse all presentations" }).click();
  await chlorine.waitForURL(url);
  const gallery = chlorine.getByRole("region", { name: "Presentations" });
  assert.equal(await gallery.getByRole("link", { name: /The Last Chlorine/ }).evaluate(a => a.href), chlorineUrl.href);
  await gallery.getByRole("link", { name: /Start here/ }).click();
  await chlorine.waitForURL(starterUrl);
  await chlorine.close();

  const allocationCard = page.locator(".slide.active").getByRole("link", { name: /Allocation Lab/ });
  const [allocation] = await Promise.all([page.waitForEvent("popup"), allocationCard.click()]);
  await allocation.getByRole("heading", { name: "Who gets the next good?" }).waitFor();
  assert.equal(new URL(allocation.url()).pathname, new URL("demos/allocation-lab/", url).pathname);
  await allocation.goto(new URL("#rotate-bundles", allocation.url()).href);
  const maximum = allocation.locator('.slide.active [data-viz-id="maximum"]');
  await maximum.filter({ hasText: /^6$/ }).waitFor();
  await allocation.getByRole("button", { name: "Rotate bundles" }).click();
  await maximum.filter({ hasText: /^2$/ }).waitFor();
  await allocation.keyboard.press("ArrowLeft");
  await maximum.filter({ hasText: /^6$/ }).waitFor();
  await allocation.emulateMedia({ reducedMotion: "no-preference" });
  for (const [id, name, mark] of [
    ["title", "Pass the prize", ".opening-prize"],
    ["choose-the-score", "Ratio", ".score-focus"],
    ["try-a-misreport", "Try the misreport", ".report-beam"],
  ]) {
    await allocation.goto(new URL(`demos/allocation-lab/?motion=1#${id}`, url).href);
    await allocation.locator(".slide.active").getByRole("button", { name, exact: true }).click();
    await allocation.waitForFunction(selector => document.querySelector(selector)?.getAnimations()
      .some(a => a.playState === "paused" && a.currentTime > 0), `.slide.active ${mark}`, { timeout: 7500 });
  }
  await allocation.close();

  const maskCard = page.locator(".slide.active").getByRole("link", { name: /LLGuidance/ });
  assert.equal(await maskCard.getAttribute("href"), "../demos/llguidance/");
  const [mask] = await Promise.all([page.waitForEvent("popup"), maskCard.click()]);
  await mask.getByRole("heading", { name: "One extra byte can veto a token" }).waitFor();
  await mask.goto(new URL("demos/llguidance/#derivative-lab", url).href);
  const derivatives = mask.locator(".slide.active .ll-controls");
  for (const key of ["i", "f"]) await derivatives.getByRole("button", { name: key, exact: true }).click();
  assert.match(await derivatives.locator("output").innerText(), /Accept \{IF, ID\}/);
  await derivatives.getByRole("button", { name: "x", exact: true }).click();
  assert.match(await derivatives.locator("output").innerText(), /Accept \{ID\}/);
  await mask.emulateMedia({ reducedMotion: "no-preference" });
  await mask.goto(new URL("demos/llguidance/?motion=1#measured-replay", url).href);
  await mask.waitForFunction(() => document.querySelector(".slide.active .mask-layer")
    ?.getAnimations().some(animation => animation.playState === "paused" && animation.currentTime > 250));
  await mask.close();
  const waterlooCard = page.locator(".slide.active").getByRole("link", { name: /Waterloo/ });
  assert.equal(await waterlooCard.getAttribute("href"), "../demos/waterloo/");
  const [waterloo] = await Promise.all([page.waitForEvent("popup"), waterlooCard.click()]);
  await waterloo.locator(".slide.active").getByRole("heading", { name: "Waterloo", exact: true }).waitFor();
  assert.equal(new URL(waterloo.url()).pathname, new URL("demos/waterloo/", url).pathname);
  await waterloo.goto(new URL("demos/waterloo/?lang=en#night-of-rain", url).href);
  await waterloo.keyboard.press("ArrowDown");
  await waterloo.locator(".slide.active").getByRole("heading", { name: "What’s in the cask?", exact: true }).waitFor();
  await waterloo.keyboard.press("ArrowRight");
  await waterloo.keyboard.press("ArrowRight");
  await waterloo.locator(".slide.active").getByRole("heading", { name: "Mud swallows your best weapon", exact: true }).waitFor();
  for (const [name, ref] of [["Connaître la Wallonie", "wallonie-butte"], ["Comité Royal de Waterloo", "waterloo-butte"]]) {
    await waterloo.goto(new URL("demos/waterloo/#la-butte-du-lion", url).href);
    await waterloo.locator(".slide.active").getByRole("link", { name }).click();
    await waterloo.locator(`.slide.active .cr-bib-item[data-ref="${ref}"]`).waitFor();
    assert.equal(await waterloo.locator(".slide.active .cr-bib-item:visible").count(), 1);
  }
  await waterloo.close();

  const onnx = await context.newPage();
  onnx.setDefaultTimeout(7500);
  await onnx.goto(new URL("demos/onnx-webgpu/#chunked-default", url).href);
  await onnx.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
  assert.equal(await speaker(onnx).getAttribute("aria-pressed"), "true");
  const meter = await soundtrackMeter(onnx);
  assert.equal(await meter.evaluate(level => level()), undefined);
  await onnx.locator(".slide.active").click();
  await onnx.waitForFunction(level => level(247) > -65, meter);
  await speaker(onnx).click();
  await onnx.waitForFunction(level => level() < -100, meter);
  await onnx.reload();
  await speaker(onnx).waitFor();
  assert.equal(await speaker(onnx).getAttribute("aria-pressed"), "false");
  await onnx.close();

  const card = page.locator(".slide.active").getByRole("link", { name: /Generative Adversarial Nets/ });
  assert.equal(await card.getAttribute("href"), "../demos/gan/");
  const [demo] = await Promise.all([page.waitForEvent("popup"), card.click()]);
  const gan = new URL("demos/gan/", url);
  await demo.locator(".slide.active").getByRole("heading", { name: "Generative Adversarial Nets" }).waitFor({ timeout: 7500 });
  assert.equal(new URL(demo.url()).pathname, gan.pathname);
  await demo.goto(new URL("#balance-the-mix", gan).href);
  const mix = demo.locator(".slide.active").getByRole("slider", { name: /Generator mix/ });
  assert.equal(await mix.inputValue(), "75");
  assert.deepEqual(await demo.evaluate(() => (({ available, on }) => ({ available, on }))(CracktroDeck.deck().soundState())), { available: true, on: true });
  await demo.waitForFunction(() => !!window.CracktroSoundtrack, null, { timeout: 7500 });
  await mix.press("Tab");
  await demo.evaluate(() => {
    window.levels = [];
    const automate = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (value, time, smooth) {
      levels.push(value);
      return automate.call(this, value, time, smooth);
    };
  });
  await mix.press("Home");
  await demo.waitForFunction(() => levels.at(-2) === 0 && levels.at(-1) > 0, null, { timeout: 7500 });
  await mix.press("End");
  await demo.waitForFunction(() => levels.at(-2) > 0 && levels.at(-1) === 0, null, { timeout: 7500 });
  await demo.close();

  const gustCard = page.locator(".slide.active").getByRole("link", { name: /The Weight of a Gust/ });
  assert.equal(await gustCard.getAttribute("href"), "../demos/wanninkhof/");
  const [ocean] = await Promise.all([page.waitForEvent("popup"), gustCard.click()]);
  const wanninkhof = new URL("demos/wanninkhof/", url);
  await ocean.locator(".slide.active").getByRole("heading", { name: "The same mean can hide gusts." }).waitFor();
  assert.equal(new URL(ocean.url()).pathname, wanninkhof.pathname);
  await ocean.goto(new URL("#gust-lab", wanninkhof).href);
  const lab = ocean.locator(".slide.active");
  const winds = lab.getByRole("slider", { name: /Gust size/ });
  assert.equal(await winds.inputValue(), "4");
  await lab.getByRole("heading", { name: "Do the gust and lull cancel out?" }).waitFor();
  await ocean.keyboard.press("ArrowRight");
  await lab.getByRole("heading", { name: "The gust adds more than the lull takes away." }).waitFor();
  await lab.getByText("+4.96 cm/h vs steady", { exact: true }).waitFor();
  await lab.getByText("16.12 cm/h across both intervals", { exact: true }).waitFor();
  await winds.press("Home");
  await lab.getByRole("heading", { name: "No gust, no transfer surplus." }).waitFor();
  await winds.press("ArrowRight");
  await lab.getByText("11.47 cm/h across both intervals", { exact: true }).waitFor();
  await winds.press("End");
  await lab.getByText("22.32 cm/h across both intervals", { exact: true }).waitFor();
  await lab.getByRole("button", { name: "Reset" }).click();
  await lab.getByText("16.12 cm/h across both intervals", { exact: true }).waitFor();

  await ocean.goto(new URL("#finale", wanninkhof).href);
  const variance = ocean.locator(".slide.active");
  await variance.getByRole("heading", { name: "Square resolved winds before averaging." }).waitFor();
  await ocean.keyboard.press("ArrowRight");
  const gustSquare = variance.getByText("100 cells", { exact: true }).first();
  await gustSquare.waitFor();
  await ocean.keyboard.press("ArrowRight");
  await variance.getByText("52 m²/s²", { exact: true }).waitFor();
  await variance.getByText("36 m²/s²", { exact: true }).waitFor();
  await variance.getByText("16 m²/s²", { exact: true }).waitFor();
  await ocean.keyboard.press("ArrowLeft");
  await gustSquare.waitFor();
  await variance.getByText("52 m²/s²", { exact: true }).waitFor({ state: "hidden" });

  const carbonCard = page.locator(".slide.active").getByRole("link", { name: /The Hidden Carbon Bill/ });
  assert.equal(await carbonCard.getAttribute("href"), "../demos/ocean-carbon/");
  const [carbon] = await Promise.all([page.waitForEvent("popup"), carbonCard.click()]);
  const carbonUrl = new URL("demos/ocean-carbon/", url);
  await carbon.locator(".slide.active").getByRole("heading", { name: "The Hidden Carbon Bill", exact: true }).waitFor();
  assert.equal(new URL(carbon.url()).pathname, carbonUrl.pathname);
  await carbon.goto(new URL("#carbon-lab", carbonUrl).href);
  const carbonLab = carbon.locator(".slide.active");
  const values = carbonLab.getByRole("status");
  await values.waitFor();
  assert.match(await values.innerText(), /20 demand.*10 biomass.*10 respiration/);
  const low = carbonLab.getByRole("button", { name: "10%", exact: true });
  await low.press("Space");
  await roundTripSpread(carbon, "carbon-lab");
  assert.equal(await low.getAttribute("aria-pressed"), "true");
  assert.match(await values.innerText(), /100 demand.*10 biomass.*90 respiration/);
  await carbon.goto(new URL("#bibliography", carbonUrl).href);
  await carbon.getByText("[1] Heterotrophic activity in the sea revisited", { exact: true }).waitFor();
  await carbon.close();

  const pathCard = page.locator(".slide.active").getByRole("link", { name: /Organizational Path Dependence/ });
  assert.equal(await pathCard.getAttribute("href"), "../demos/path-dependence/");
  const [pathDeck] = await Promise.all([page.waitForEvent("popup"), pathCard.click()]);
  await pathDeck.locator(".slide.active").getByRole("heading", { name: "Organizational Path Dependence" }).waitFor({ timeout: 7500 });
  assert.equal(new URL(pathDeck.url()).pathname, new URL("demos/path-dependence/", url).pathname);

  const sdtCard = page.locator(".slide.active").getByRole("link", { name: /Self-determination theory/ });
  assert.equal(await sdtCard.getAttribute("href"), "../demos/self-determination/");
  const [sdt] = await Promise.all([page.waitForEvent("popup"), sdtCard.click()]);
  const sdtUrl = new URL("demos/self-determination/", url);
  await sdt.locator(".slide.active").getByRole("heading", { name: "Self-determination theory" }).waitFor();
  assert.equal(new URL(sdt.url()).pathname, sdtUrl.pathname);
  await sdt.goto(new URL("#support", sdtUrl).href);
  const support = sdt.locator(".slide.active");
  const need = name => support.getByRole("button", { name, exact: true });
  await need("Autonomy").waitFor();
  assert.equal(await need("Autonomy").getAttribute("aria-pressed"), "true");
  await need("Relatedness").press("Space");
  await support.getByText("Make the next shift a partner", { exact: true }).waitFor();
  assert.equal(await need("Relatedness").getAttribute("aria-pressed"), "true");
  await sdt.keyboard.press("ArrowLeft");
  await support.getByText("Make a good handover visible", { exact: true }).waitFor();
  assert.equal(await need("Competence").getAttribute("aria-pressed"), "true");
  await need("Autonomy").click();
  await support.getByText("Choose how to give the handover", { exact: true }).waitFor();
  await sdt.goto(new URL("#finale", sdtUrl).href);
  const finale = sdt.locator(".slide.active");
  await finale.getByText("What would you change?", { exact: true }).waitFor();
  await sdt.keyboard.press("ArrowRight");
  await finale.getByText("CANNED GOODS", { exact: true }).waitFor();
  await sdt.keyboard.press("ArrowRight");
  await finale.getByText("Keep the rule; show where supplies go.", { exact: true }).waitFor();
  await sdt.keyboard.press("ArrowLeft");
  await finale.getByText("Where would you put the new can now?", { exact: true }).waitFor();
  await sdt.goto(new URL("#bibliography", sdtUrl).href);
  await sdt.locator(".slide.active").getByRole("link", { name: "https://doi.org/10.1037/0003-066X.55.1.68" }).waitFor();

  const tempoCard = page.locator(".slide.active").getByRole("link", { name: /Tempo tracking/ });
  const [tempo] = await Promise.all([page.waitForEvent("popup"), tempoCard.click()]);
  const tempoUrl = new URL("demos/tempo-tracking/", url);
  const prediction = tempo.locator(".slide.active").getByRole("button", { name: "No, stay at 120" });
  await prediction.waitFor();
  assert.equal(new URL(tempo.url()).pathname, tempoUrl.pathname);
  await prediction.press("Space");
  assert.equal(await prediction.getAttribute("aria-pressed"), "true");
  await prediction.press("Space");
  assert.equal(await prediction.getAttribute("aria-pressed"), "false");
  await tempo.goto(new URL("#bibliography", tempoUrl).href);
  await tempo.locator('.slide.active a[href="https://archives.ismir.net/ismir2015/paper/000239.pdf"]').first().waitFor();
  await tempo.close();

  const dcCard = page.locator(".slide.active").getByRole("link", { name: /Data centers in the wild/ });
  const [dc] = await Promise.all([page.waitForEvent("popup"), dcCard.click()]);
  const dcUrl = new URL("demos/dc-traffic/", url);
  const replay = dc.locator(".slide.active").getByRole("button", { name: "Replay both" });
  await replay.waitFor();
  assert.equal(new URL(dc.url()).pathname, dcUrl.pathname);
  await replay.click();
  await dc.locator(".slide.active .load-result").getByText(/one gate has already spilled/).waitFor();
  await dc.goto(new URL("#bibliography", dcUrl).href);
  await dc.locator('.slide.active a[href="https://pages.cs.wisc.edu/~tbenson/papers/imc192.pdf"]').first().waitFor();
  await dc.close();

  const cmosCard = page.locator(".slide.active").getByRole("link", { name: /Same Beat, Less Power/ });
  const directory = page.locator(".slide.active .ct-demo-directory");
  assert.equal(await cmosCard.getAttribute("href"), "../demos/low-power-cmos/");
  const [lastCard, map] = await Promise.all([
    directory.locator("li").last().boundingBox(),
    page.locator(".slide.active .ct-demo-map").boundingBox(),
  ]);
  assert.ok(lastCard.y + lastCard.height <= map.y + map.height, "the last demo row must fit inside the directory");
  const [cmos] = await Promise.all([page.waitForEvent("popup"), cmosCard.click()]);
  const cmosUrl = new URL("demos/low-power-cmos/", url);
  await cmos.locator(".slide.active").getByRole("heading", { name: "Same Beat, Less Power" }).waitFor();
  assert.equal(new URL(cmos.url()).pathname, cmosUrl.pathname);
  await cmos.goto(new URL("#square-law", cmosUrl).href);
  await cmos.locator(".slide.active").getByRole("slider", { name: "Supply voltage" }).waitFor();
});

test("Wanninkhof links each work in the source line clear of graphics and controls", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const root = join(import.meta.dirname, "../..");
  const { server, url } = await startPreview({ dir: join(root, "demos", "wanninkhof"), serve: root, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(7500);
  const slide = page.locator(".slide.active.gust");
  const citations = slide.locator(".source a.cr-bib-credit");
  for (const viewport of [{ width: 1280, height: 720 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(viewport);
    for (const [id, count] of [["finale", 2], ["gust-lab", 1], ["title", 1]]) {
      await page.goto(`${url}#${id}`);
      await citations.nth(count - 1).waitFor();
      await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 5000 }));
      assert.deepEqual(await citations.evaluateAll(links => links.map(link => link.hash)),
        ["#bibliography&ref=wanninkhof-1992", "#bibliography&ref=wanninkhof-2014"].slice(0, count), id);
      assert.equal(await slide.locator(".cr-bib-footer .cr-cite").count(), 0);
      const bounds = await slide.evaluate(el => {
        const art = el.querySelector('svg[role="img"]');
        const { x, y, width, height } = art.viewBox.baseVal;
        const matrix = art.getScreenCTM();
        const chartTop = new DOMPoint(x, y).matrixTransform(matrix).y;
        const chartBottom = new DOMPoint(x + width, y + height).matrixTransform(matrix).y;
        const lead = el.querySelector(".lead").getBoundingClientRect();
        const controls = el.querySelector(".lever")?.getBoundingClientRect();
        const source = el.querySelector(".source").getBoundingClientRect();
        const links = el.querySelector(".source a").getBoundingClientRect();
        const dock = document.querySelector(".cr-fzb").getBoundingClientRect();
        return { chartTop, chartBottom, leadBottom: lead.bottom, controlsTop: controls?.top, controlsBottom: controls?.bottom,
          sourceTop: source.top, sourceBottom: source.bottom, linksTop: links.top, linksBottom: links.bottom, dockTop: dock.top };
      });
      const detail = `${viewport.width}px #${id}: ${JSON.stringify(bounds)}`;
      if (id !== "title") {
        assert.ok(bounds.chartTop >= bounds.leadBottom && bounds.chartTop - bounds.leadBottom < viewport.width * .025,
          `chart must sit just below the lead (${detail})`);
        assert.ok(bounds.chartBottom < bounds.sourceTop, `chart must sit above the source line (${detail})`);
      }
      if (id === "gust-lab") {
        assert.ok(bounds.chartBottom - bounds.controlsTop < .5 && bounds.controlsBottom < bounds.sourceTop,
          `slider must fit between the chart and source line (${detail})`);
      }
      assert.ok(bounds.sourceTop <= bounds.linksTop && bounds.linksBottom <= bounds.sourceBottom,
        `citation must fit inside the source line (${detail})`);
      assert.ok(bounds.sourceBottom < bounds.dockTop, `citations must clear the dock (${detail})`);
    }
  }

  await page.goto(`${url}#bibliography`);
  const index = page.locator(".slide.active").getByRole("region", { name: "References" });
  await index.waitFor();
  await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 5000 }));
  const [results, dock] = await Promise.all([index.boundingBox(), page.locator(".cr-fzb").boundingBox()]);
  assert.ok(results.y + results.height < dock.y, "bibliography links must scroll above the dock");
  await index.getByRole("link", { name: /Square resolved winds before averaging/ }).last().click();
  await citations.nth(1).click();
  await index.getByRole("link", { name: "https://doi.org/10.4319/lom.2014.12.351" }).waitFor();
});

test("Wanninkhof reveals the tank pair and distinguishes lake siting from tracer averages", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const cwd = join(import.meta.dirname, "../../demos/wanninkhof");
  const { server, url } = await startPreview({ cwd, port: 0, log() {} });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({ reducedMotion });
    page.setDefaultTimeout(5000);
    const slide = page.locator(".slide.active.gust");
    const transfer = slide.locator('[data-cr-chart="tank-transfer-pair"]').getByText("≈61", { exact: true });
    await page.goto(`${url}#fetch`);
    await slide.getByText("Would one probe match the whole tank?", { exact: true }).waitFor();
    await transfer.waitFor({ state: "hidden" });
    await page.keyboard.press("ArrowRight");
    await slide.getByText("SAMPLING STATION", { exact: true }).waitFor();
    await slide.getByText("GAS TRANSFER (cm/h, Sc 600)", { exact: true }).waitFor();
    await transfer.waitFor({ state: "hidden" });
    await page.keyboard.press("ArrowRight");
    await transfer.waitFor();
    await slide.getByText("80 m", { exact: true }).waitFor();
    await slide.getByText("At the same wind, the station read higher.", { exact: true }).waitFor();

    await page.goto(`${url}#lakes`);
    const raft = slide.getByText("1.9 m/s", { exact: true });
    const scatter = slide.locator('[data-cr-chart="lake-averages"] > g');
    await slide.getByText("Similar winds, different lake transfer.", { exact: true }).waitFor();
    await scatter.waitFor();
    assert.equal(await scatter.locator("circle").count(), 6);
    await raft.waitFor({ state: "hidden" });
    await page.keyboard.press("ArrowRight");
    await scatter.waitFor({ state: "hidden" });
    const wind = slide.locator('[data-cr-chart="pyramid-wind"]');
    await wind.getByText("Shore station", { exact: true }).waitFor();
    await wind.getByText("Raft", { exact: true }).waitFor();
    await wind.getByText("3.6 m/s", { exact: true }).waitFor();
    await wind.getByText("This comparison did not explain the tracer spread.", { exact: true }).waitFor();
    await raft.waitFor();
    const width = site => wind.locator(`[data-wind-site="${site}"]`).getAttribute("width").then(Number);
    assert.ok(Math.abs(await width("shore") / await width("raft") - 3.6 / 1.9) < .001);
    await page.keyboard.press("ArrowLeft");
    await raft.waitFor({ state: "hidden" });
    await scatter.waitFor();
    await page.close();
  }
});

test("CYP2D6 preserves custom allele choices across layouts and keeps the finale takeaway out of the heading", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const cwd = join(import.meta.dirname, "../../demos/cyp2d6");
  const { server, url } = await startPreview({ cwd, port: 0, log() {} });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  await page.goto(`${url}#activity-score`);
  const allele = page.getByRole("combobox", { name: "Allele 1" });
  await allele.selectOption("*41");
  await allele.blur();
  await roundTripSpread(page, "activity-score");
  assert.equal(await allele.inputValue(), "*41");
  await page.goto(`${url}#finale`);
  const slide = page.locator(".slide.active.cyp");
  const heading = "Every * has a footnote.";
  await slide.getByText("What would you need to know before trusting this?", { exact: true }).waitFor();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await slide.getByRole("heading", { name: heading, exact: true }).waitFor();
  await slide.getByText("Check what was tested, measured and assumed before trusting the label.", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => CracktroDeck.deck().list().find(slide => slide.id === "finale")?.heading), heading);
});

test("Odyssey fits each app through one weak link without label overlap", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const cwd = join(import.meta.dirname, "../../demos/odyssey");
  const { server, url } = await startPreview({ cwd, port: 0, log() {} });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({ reducedMotion, viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(5000);
    await page.goto(`${url}#three-choices`);
    const slide = page.locator(".slide.active");
    await slide.getByText("Video and Web cut bytes; speech moves work", { exact: true }).waitFor();
    await slide.getByText("TOO WIDE FOR THE LINK", { exact: true }).waitFor();
    for (const label of ["LOWER-DETAIL FRAMES", "COMPRESSED IMAGE", "FEATURES"]) {
      await page.keyboard.press("ArrowRight");
      await slide.getByText(label, { exact: true }).waitFor();
    }
    await slide.getByText("Hybrid: send features; matching stays.", { exact: true }).waitFor();
    await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 5000 }));
    const boxes = await slide.locator("svg text").evaluateAll(nodes => nodes
      .filter(node => getComputedStyle(node).opacity !== "0" && node.closest("[aria-hidden=true]") === null)
      .map(node => { const r = node.getBoundingClientRect(); return { text: node.textContent, x: r.x, y: r.y, r: r.right, b: r.bottom }; })
      .filter(box => box.r > box.x));
    assert.ok(boxes.length > 20, `expected visible labels, found ${boxes.length}`);
    const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter(b =>
      Math.min(a.r, b.r) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 2).map(b => `${a.text} / ${b.text}`));
    assert.deepEqual(overlaps, []);
    assert.equal(await slide.getByText("1ST", { exact: true }).count(), 0);
    await page.close();
  }
});

test("the token factory traces routes and keeps comparisons visible through the benchmark beat", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-motion-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await stagePages(site);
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

  await page.goto(`${url}#draft-topk`);
  const topk = page.locator('.slide.active[data-beat="0"]');
  await topk.waitFor();
  assert.equal(await slide.locator(".topk-mark").count(), 173);
  assert.equal(await slide.locator(".topk-mark.keep").count(), 2);
  const decode = slide.locator(".topk-decode");
  assert.equal(Number(await decode.evaluate(panel => getComputedStyle(panel).opacity)), 0);
  await page.keyboard.press("ArrowRight");
  await page.locator('.slide.active[data-beat="1"]').waitFor();
  await page.keyboard.press("ArrowRight");
  await page.locator('.slide.active[data-beat="2"]').waitFor();
  await slide.getByRole("heading", { name: "Measured result" }).waitFor();
  await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 5000 }));
  assert.match(await decode.textContent(), /SEPARATE BENCHMARK · DECODE[\s\S]*13\.49[\s\S]*13\.65/);
  assert.equal(Number(await decode.evaluate(panel => getComputedStyle(panel).opacity)), 1);
  await page.keyboard.press("ArrowLeft");
  await page.locator('.slide.active[data-beat="1"]').waitFor();

  await page.goto(`${url}#int4-verification`);
  const before = slide.locator('[data-compare-id="before"]');
  const after = slide.locator('[data-compare-id="after"]');
  await slide.locator('[data-compare-id="before"][aria-current="step"]').waitFor();
  assert.ok(await after.isVisible());
  await page.keyboard.press("ArrowRight");
  await slide.locator('[data-compare-id="after"][aria-current="step"]').waitFor();
  await page.keyboard.press("ArrowRight");
  await slide.getByRole("heading", { name: "Measured result" }).waitFor();
  assert.ok(await before.isVisible() && await after.isVisible());
  for (const [demo, concept, label] of [["onnx-webgpu", "prefill", "Prefill"], ["tokengeist", "trace", "Recursive tracing"]]) {
    await page.goto(new URL(`../${demo}/#ontology&concept=${concept}`, url).href);
    const explorer = page.getByRole("region", { name: "Ontology explorer" });
    await explorer.locator("aside strong").getByText(label, { exact: true }).waitFor();
    assert.ok(await explorer.locator(".cg-et").count() > 0);
  }
  assert.deepEqual(errors, []);
});
