import assert from "node:assert/strict";
import { glob, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { serve } from "../../skills/cracktro/perf/perf.mjs";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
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

test("gallery search and clickable labels filter decks and sync URL state", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = join(import.meta.dirname, "../../skills/cracktro/workspace/fixtures/observatory");
  const { server, url } = await workspace(["preview", "--source", "--root", root, "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(url);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  const visibleCards = () => page.locator("section[aria-label='Presentations'] > article:not([hidden])");
  assert.equal(await visibleCards().count(), 3);

  // Filter via filter bar label pill
  const filterBar = page.getByRole("group", { name: "Filter by label" });
  await filterBar.getByRole("button", { name: "oxygen" }).click();
  assert.equal(await visibleCards().count(), 1);
  assert.match(await visibleCards().first().textContent(), /A curtain of light/);
  assert.equal(new URL(page.url()).searchParams.get("tag"), "oxygen");

  // Multi-label intersection with a label from another card yields empty state
  await filterBar.getByRole("button", { name: "corona" }).click();
  assert.equal(await visibleCards().count(), 0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await visibleCards().count(), 3);

  // Clicking a label directly on a deck card toggles that filter
  await page.locator(".gallery-card-tags .gallery-tag[data-tag='orbit']").click();
  assert.equal(await visibleCards().count(), 1);
  assert.match(await visibleCards().first().textContent(), /Inside the shadow/);
  assert.equal(await filterBar.getByRole("button", { name: "orbit" }).getAttribute("aria-pressed"), "true");
  await filterBar.getByRole("button", { name: "All" }).click();
  assert.equal(await visibleCards().count(), 3);

  // Search bar filters by description/title/category and persists via URL
  const search = page.getByRole("searchbox", { name: "Search presentations" });
  await search.fill("galaxies");
  assert.equal(await visibleCards().count(), 1);
  assert.match(await visibleCards().first().textContent(), /Light from the past/);
  assert.equal(new URL(page.url()).searchParams.get("q"), "galaxies");

  await page.reload();
  assert.equal(await visibleCards().count(), 1);
  assert.equal(await search.inputValue(), "galaxies");

  // Backdrop lines and color shift as the user scrolls down.
  await page.getByRole("button", { name: "Clear filters" }).click();
  const backdrop = page.locator(".gallery-backdrop");
  const topState = await backdrop.evaluate(el => ({
    filter: getComputedStyle(el).filter,
    afterRotate: getComputedStyle(el, "::after").rotate,
  }));
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector(".gallery-backdrop")).getPropertyValue("--scroll")) > 0.5);
  const bottomState = await backdrop.evaluate(el => ({
    filter: getComputedStyle(el).filter,
    afterRotate: getComputedStyle(el, "::after").rotate,
  }));
  assert.notEqual(bottomState.filter, topState.filter);
  assert.notEqual(bottomState.afterRotate, topState.afterRotate);
  assert.deepEqual(errors, []);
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
