import { fixtureURL } from "../perf/perf.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("generated spreads navigate one story without starting the other scenes", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = mkdtempSync(join(tmpdir(), "cracktro-spatial-")), dir = join(root, "talk");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const scaffold = (name, ...args) => execFileSync(process.execPath, [join(import.meta.dirname, "../scaffold.mjs"),
    "--root", root, "--dir", name, ...args], { stdio: "pipe" });
  scaffold("talk", "--title", "One story");
  const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [], requests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => requests.push(request.url()));
  const active = (tab, id) => tab.waitForFunction(id => window.CracktroDeck?.deck()?.state().id === id, id);
  const mode = (tab, layout) => tab.locator(`.stage[data-layout="${layout}"]`).waitFor();
  const pending = () => page.locator(".stage > [data-cr-pending]").count();
  const bandIds = (tab, id) => tab.evaluate(id => {
    const { slides } = CracktroDeck.deck(), band = slides.find(s => s.id === id).band;
    return slides.filter(s => s.band === band).map(s => s.id);
  }, id);
  const previews = () => page.locator("[data-preview]").evaluateAll(nodes => nodes.map(b => b.dataset.preview));
  const pair = async () => {
    await page.evaluate(() => CracktroDeck.deck().kiosk(true));
    const [presenter] = await Promise.all([page.waitForEvent("popup"), page.keyboard.press("p")]);
    await page.locator('.cr-pwb[aria-pressed="true"]').waitFor({ state: "attached" });
    presenter.on("pageerror", error => errors.push(error.message));
    return presenter;
  };
  await page.goto(`${url}#steps-before-slides`);
  await active(page, "steps-before-slides");
  await mode(page, "grid");
  assert.ok(!requests.some(src => /\/spatial\.js$/.test(src)));
  const cold = await pending();
  assert.ok(cold > 0);
  await page.keyboard.press("ArrowRight");
  const scene = await page.locator(".stage > .slide.active").elementHandle();
  const position = () => page.evaluate(() => {
    const deck = CracktroDeck.deck(), { id, steps } = deck.state();
    return [id, steps, location.hash, history.length, deck.slides[deck.current()].band];
  });
  const start = await position();
  assert.deepEqual(start[1], [1, 4]);
  await page.keyboard.press("i");
  await mode(page, "spatial");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("[data-cr-panel]").count(), 0, "reduced motion cuts directly to the illustrated spread");
  const current = page.locator('[data-preview="steps-before-slides"]');
  await current.waitFor();
  assert.equal(await current.getAttribute("aria-current"), "true");
  assert.equal(await pending(), cold);
  const checkTitles = async () => {
    await page.evaluate(() => document.fonts.ready);
    const cells = await page.locator("[data-cr-frame]").evaluateAll(nodes => nodes.map(el => {
      const title = el.querySelector('[data-cr-part="title"]');
      const bounds = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(title);
      const ink = range.getBoundingClientRect();
      const style = getComputedStyle(title);
      return {
        id: el.dataset.crFrame, area: bounds.width * bounds.height,
        size: parseFloat(style.fontSize) * parseFloat(style.scale) * bounds.width / el.offsetWidth,
        visible: ink.width > 0 && ink.height > 0 && ink.left >= bounds.left && ink.right <= bounds.right &&
          ink.top >= bounds.top && ink.bottom <= bounds.bottom && title.checkVisibility({ opacityProperty: true }),
      };
    }));
    assert.deepEqual(cells.map(c => c.id), await previews());
    for (const c of cells) assert.ok(c.visible && c.size >= 18, `readable title: ${JSON.stringify(c)}`);
    return cells;
  };
  assert.deepEqual(await previews(), [...await bandIds(page, "cite-sources"), ...await bandIds(page, "navigate")]);
  const cells = await checkTitles();
  assert.equal(await page.locator(".cr-spatial-mat :is(canvas,img,svg)").count(), 0);
  assert.ok(await scene.evaluate(el => el.getAttribute("data-cr-frame") === "steps-before-slides" &&
    el.querySelectorAll('[data-cr-part="visual"]').length === 3 && el.inert));
  const stage = await page.locator(".stage").boundingBox();
  assert.ok(cells.reduce((sum, p) => sum + p.area, 0) > stage.width * stage.height * .78);
  await page.keyboard.press("g");
  const tiles = page.locator(".cr-smp-page > button");
  assert.equal(await tiles.last().locator("svg.cr-smp-art path").count(), 1, "reuse the bibliography preview without a thumbnail");
  const spread = page.locator('.cr-smp-page:has([aria-current="true"])');
  assert.ok(await page.locator(".cr-smp-page").count() > 1);
  assert.equal(await spread.locator("button").count(), cells.length);
  assert.ok(await spread.evaluate(el => new Set([...el.children].map(tile => tile.style.width)).size > 1));
  assert.equal(await tiles.count(), await page.evaluate(() => CracktroDeck.deck().slides.length));
  assert.ok(await tiles.evaluateAll(nodes => nodes.every((el, i) => {
    const box = el.getBoundingClientRect();
    const page = el.parentElement.getBoundingClientRect();
    return el.title.startsWith(`Go to slide ${i + 1}:`) && box.width > 0 && box.top >= page.top &&
      box.bottom <= page.bottom && box.left >= page.left && box.right <= page.right && getComputedStyle(el).animationName === "none";
  })));
  assert.equal(await pending(), cold);
  await page.keyboard.press("d");
  await page.locator(".cr-smp-bx").first().waitFor();
  await page.keyboard.press("Escape");
  await page.locator('.cr-smp-mosaic [aria-current="true"]:focus').waitFor();
  await page.keyboard.press("g");
  await page.keyboard.press("Shift+ArrowRight");
  await current.waitFor({ state: "detached" });
  assert.deepEqual(await previews(), [...await bandIds(page, "present"), "make-it-yours", "bibliography"]);
  assert.equal(await pending(), cold, "turning illustrated pages never visits slides");
  assert.deepEqual(await position(), start);
  await page.getByRole("button", { name: "Previous spread" }).click();
  await current.waitFor();
  await current.click();
  await page.getByRole("button", { name: "Spatial layout", exact: true }).click();
  await mode(page, "grid");
  assert.deepEqual(await position(), start);
  await page.keyboard.press("g");
  await page.locator(".cr-smp-tiles").first().waitFor();
  assert.equal(await tiles.count(), 0);
  await page.keyboard.press("g");
  assert.ok(await scene.evaluate(el => el === document.querySelector(".stage > .slide.active") && !el.inert));
  assert.equal(await page.locator(".cr-spatial-mat, [data-cr-panel], [data-cr-part], [data-cr-reframe]").count(), 0);
  await page.keyboard.press("i");
  await mode(page, "spatial");
  await page.keyboard.press("Escape");
  await page.keyboard.press("g");
  await tiles.last().click();
  await active(page, "bibliography");
  assert.equal(await page.locator("[data-preview]").count(), 0, "a map jump opens the slide, not its spread");

  await t.test("arrows explore visible panels without visiting them; Enter and Space open the cursor", async () => {
    // The spread can appear before the deck's web fonts replace fallback glyphs.
    const fonts = Promise.withResolvers();
    await page.route("**/fonts/*.woff*", async route => {
      await fonts.promise;
      await route.continue();
    });
    try {
      await page.goto(`${url}?layout=spatial#feature-stage`, { waitUntil: "domcontentloaded" });
      await page.locator('[data-preview="feature-stage"][aria-current="true"]').waitFor();
    } finally {
      fonts.resolve();
      await page.unrouteAll({ behavior: "wait" });
    }
    await mode(page, "spatial");
    const wide = page.locator(".stage[data-overview]");
    const panel = page.locator("[data-cr-panel]");
    const cursor = page.locator('[data-preview][aria-current="true"]');
    await wide.waitFor();
    assert.equal(new URL(page.url()).hash, "#feature-stage");
    const features = await bandIds(page, "features");
    const first = await previews(), cold = await pending(), start = await position();
    assert.equal(first.length, 11);
    const workers = page.workers();
    const requestStart = requests.length;
    const read = [];
    while (read.length < features.length) {
      const ids = await previews();
      assert.ok(ids.length > 0 && ids.length <= 12);
      await checkTitles();
      read.push(...ids);
      await page.keyboard.press("Shift+ArrowRight");
      assert.equal(await panel.count(), 0);
    }
    assert.deepEqual(page.workers(), workers);
    assert.deepEqual(requests.slice(requestStart).filter(src => /\/(?:repotown|kinetic|graph|cracktro3d)\.js$/.test(src)), []);
    assert.deepEqual(read, features);
    assert.equal((await previews())[0], "build-with-the-skill");
    assert.deepEqual(await position(), start);
    assert.equal(await pending(), cold);
    await page.keyboard.press("Escape");
    assert.equal(await panel.count(), 0, "Escape never zooms in");
    for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowLeft");
    assert.deepEqual(await previews(), first);
    for (const [width, height] of [[640, 360], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => [...document.querySelectorAll("[data-preview]")].every(b => {
        const { x, y, width, height } = b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }));
    }
    assert.equal(await page.locator(".stage > [data-cr-pending]:not([data-cr-frame]) > :not(h2)").count(), 0,
      "off-spread, unvisited modules keep only their routing shells on stage");
    await page.keyboard.press("Space");
    assert.equal(await panel.getAttribute("data-cr-panel"), "feature-stage");
    assert.equal(await page.locator("[data-cr-frame]").count(), 1, "focused cuts omit offscreen panels");
    assert.deepEqual(await position(), start, "zoom in on the selected deep link without navigating");
    await page.keyboard.press("ArrowRight");
    assert.equal(await cursor.getAttribute("data-preview"), "feature-sound-and-skins");
    assert.ok(await cursor.evaluate(el => el === document.activeElement));
    assert.deepEqual(await previews(), first);
    assert.deepEqual(await position(), start);
    await page.keyboard.press("Enter");
    const entry = await position();
    assert.equal(entry[0], "feature-sound-and-skins");
    assert.deepEqual(entry[1], [0, 4]);
    assert.equal(await panel.getAttribute("data-cr-panel"), entry[0]);
    await page.keyboard.press("Space");
    assert.deepEqual((await position())[1], [1, 4]);
    await page.keyboard.press("ArrowLeft");
    await wide.waitFor();
    assert.equal(await cursor.getAttribute("data-preview"), "feature-stage");
    assert.deepEqual((await position())[1], [1, 4], "Left does not rewind a build");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    assert.equal(await panel.getAttribute("data-cr-panel"), entry[0]);
    assert.deepEqual((await position())[1], [1, 4], "reopening preserves the current build");
    await page.keyboard.press("Escape");
    await page.locator(`[data-preview="${first.at(-1)}"]`).click();
    const last = await position();
    await page.keyboard.press("ArrowRight");
    assert.equal(await cursor.getAttribute("data-preview"), features[first.length]);
    assert.deepEqual(await position(), last);
    await page.keyboard.press("Enter");
    const next = await position();
    assert.equal(next[0], features[first.length]);
    assert.equal(await panel.getAttribute("data-cr-panel"), next[0]);
    const unbuilt = await pending();
    await page.keyboard.press("ArrowLeft");
    await wide.waitFor();
    assert.deepEqual(await previews(), first);
    assert.equal(await cursor.getAttribute("data-preview"), first.at(-1));
    assert.deepEqual(await position(), next);
    assert.equal(await pending(), unbuilt);
    await page.keyboard.press("Enter");
    assert.equal(await panel.getAttribute("data-cr-panel"), first.at(-1), "open the exact panel, not the spread's first");
    await page.keyboard.press("Escape");
    const target = first.at(-1);
    await page.locator(`[data-preview="${target}"]`).click();
    assert.equal(await panel.getAttribute("data-cr-panel"), target);
    assert.equal(new URL(page.url()).hash, `#${target}`);
  });

  await t.test("the cursor respects filtered views, deck edges, Tab focus and horizontal swipes", async t => {
    const tab = await browser.newPage({ reducedMotion: "reduce", hasTouch: true });
    t.after(() => tab.close());
    const ids = ["features", "feature-sound-and-skins", "feature-data-story"];
    const view = Buffer.from(JSON.stringify({ s: ids })).toString("base64url");
    await tab.goto(`${url}?layout=spatial#features&view=${view}`);
    const cursor = tab.locator('[data-preview][aria-current="true"]');
    await cursor.waitFor();
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("ArrowLeft");
    assert.equal(await cursor.getAttribute("data-preview"), ids[0], "even the first slide zooms out");
    await tab.keyboard.press("Tab");
    assert.equal(await cursor.getAttribute("data-preview"), ids[1]);
    await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("ArrowRight");
    assert.equal(await cursor.getAttribute("data-preview"), ids[2], "no wrap or hidden slides");
    await tab.keyboard.press("Enter");
    await tab.locator("[data-cr-panel]").evaluate(el => {
      for (const [type, clientX] of [["touchstart", 100], ["touchend", 300]]) {
        const point = new Touch({ identifier: 1, target: el, clientX, clientY: 100 });
        el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true,
          touches: type === "touchstart" ? [point] : [], changedTouches: [point] }));
      }
    });
    assert.equal(await cursor.getAttribute("data-preview"), ids[1]);
    await active(tab, ids[2]);
    await tab.keyboard.press("Space");
    await active(tab, ids[1]);
    assert.deepEqual(await tab.evaluate(() => CracktroDeck.deck().state().steps), [0, 4]);
  });

  await t.test("the spread export prints two facing pages per selected scene without visiting slides", async () => {
    const before = await pending();
    await page.keyboard.press("s");
    const share = page.locator("dialog.cr-shr");
    await share.locator("input[value=pdf]").check();
    await share.locator("#shr-format").selectOption("spreads");
    await share.locator("summary").filter({ hasText: "Slides" }).click();
    await share.getByRole("button", { name: "None", exact: true }).click();
    await share.getByRole("checkbox", { name: /Every slide in Read, skip or jump/ }).check();
    await share.getByRole("checkbox", { name: /Every slide in Slides can answer back/ }).check();
    const [pdf] = await Promise.all([page.waitForEvent("download", { timeout: 45000 }), share.getByRole("button", { name: "Download PDF" }).click()]);
    assert.match(readFileSync(await pdf.path(), "latin1"), /\/Type \/Pages .*\/Count 4\b/, "three Features scenes and one Navigate scene");
    assert.equal(await pending(), before);
    await page.keyboard.press("Escape");
  });

  await t.test("spreads capture visible content behind a viewer and unclipped references; reading errors reach the CLI", async t => {
    const tab = await browser.newPage({ reducedMotion: "reduce" });
    t.after(() => tab.close());
    tab.setDefaultTimeout(8000);
    await tab.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?layout=spatial#first")).href);
    await tab.locator('[data-preview="first"]').click();
    await tab.evaluate(() => {
      const viewer = document.createElement("div");
      viewer.className = "cg-screen";
      document.querySelector(".stage").before(viewer);
      window.captures = [];
      const picture = CracktroPdf.picture;
      CracktroPdf.picture = (el, opts) => {
        if (el.matches(".cr-bib-page")) captures.push(["references", getComputedStyle(el).clipPath]);
        if (el.matches("[data-cr-frame]:not([data-cr-panel])"))
          captures.push(["neighbor", getComputedStyle(el.querySelector("h1")).visibility]);
        return picture(el, opts);
      };
    });
    await tab.keyboard.press("s");
    const share = tab.locator("dialog.cr-shr");
    await share.locator("input[value=pdf]").check();
    await share.locator("#shr-format").selectOption("spreads");
    await Promise.all([tab.waitForEvent("download"), share.getByRole("button", { name: "Download PDF" }).click()]);
    assert.deepEqual(await tab.evaluate(() => captures), [["neighbor", "visible"], ["references", "none"]]);
    assert.equal(await tab.locator("[data-cr-capture]").count(), 0);
    await share.locator("#shr-format").selectOption("reading");
    await tab.evaluate(() => { deck.slides[1].reading = { blocks: [{ type: "invalid" }] }; });
    const [message] = await Promise.all([
      tab.waitForEvent("console", msg => msg.text().includes("CracktroDeck: PDF export failed")),
      share.getByRole("button", { name: "Download HTML" }).click(),
    ]);
    assert.match(message.text(), /unknown reading block/);
    assert.match(await share.locator(".cr-shr-pdf-s").innerText(), /unknown reading block/);
  });

  await t.test("window-sized viewers replace the spatial paper only while focused", async t => {
    for (const [id, selector] of [["feature-city", ".ccity[role=region]"], ["feature-graph", ".cg-screen .cg"]]) {
      const tab = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 455, height: 853 } });
      t.after(() => tab.close());
      tab.setDefaultTimeout(8000);
      tab.on("pageerror", error => errors.push(error.message));
      await tab.goto(`${url}?layout=spatial#${id}`);
      const preview = tab.locator(`[data-preview="${id}"]`);
      await preview.waitFor();
      assert.ok(!await tab.locator(selector).isVisible(), `${id} must not leak into the spread`);
      await preview.click();
      await tab.locator(`[data-cr-panel="${id}"] .cr-head`).waitFor();
      const viewer = await tab.locator(selector).elementHandle({ timeout: 30000 });
      assert.equal((await viewer.boundingBox()).width, 455, "the camera still measures the full viewport");
      assert.equal(await tab.locator(".cr-spatial-mat:visible").count(), 0, `${id} should have no opaque paper`);
      assert.ok(await viewer.evaluate(el => el.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2))),
        `${id} must receive pointer input through the slide`);
      await tab.getByRole("button", { name: "Whole spread" }).click();
      await preview.waitFor();
      assert.ok(!await viewer.isVisible());
      if (id === "feature-graph") {
        assert.ok(await viewer.evaluate(el => !el.isConnected), "overview releases the WebGL viewer");
        await tab.keyboard.press("ArrowRight");
        assert.equal(await tab.locator(selector).count(), 0);
        await tab.keyboard.press("ArrowLeft");
      }
      await preview.click();
      await tab.locator(selector).waitFor({ timeout: 30000 });
      if (id === "feature-city") assert.ok(await viewer.isVisible(), "reopening uses the same city");
      else {
        await tab.getByRole("button", { name: "Whole spread" }).click();
        await tab.keyboard.press("i");
        await mode(tab, "grid");
        await tab.locator(selector).waitFor({ timeout: 30000 });
      }
    }
  });

  await t.test("RepoTown switches between Zen and play inside and outside full screen without restarting the story", async t => {
    const tab = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 455, height: 853 } });
    t.after(() => tab.close());
    tab.setDefaultTimeout(8000);
    tab.on("pageerror", error => errors.push(error.message));
    await tab.goto(`${url}?layout=spatial#feature-city`);
    await tab.locator('[data-preview="feature-city"]').click();
    const canvas = await tab.locator(".ccity-gl").elementHandle();
    const hud = tab.locator(".ccity-stats"), full = tab.locator(".ccity-full"), dialog = tab.locator(".ccity-fs");
    const title = tab.locator(".ct-city .cr-head"), zen = tab.locator(".cr-repotown-zen-button");
    if (await tab.locator(".ccity-nogl").count()) {
      assert.ok(await tab.locator(".ccity-sr").isVisible(), "the building list stays available without WebGL");
      assert.equal(await zen.count(), 0);
      return;
    }
    await zen.waitFor();
    assert.equal(await zen.getAttribute("aria-pressed"), "true");
    assert.ok(!await hud.isVisible() && await title.isVisible());
    await tab.keyboard.press("Space");
    assert.deepEqual(await tab.evaluate(() => CracktroDeck.deck().state().steps), [1, 4]);
    const issue = tab.locator('.ccity-sr [data-id="issue-34"]');
    assert.equal(await issue.getAttribute("aria-pressed"), "true");
    await issue.focus();
    assert.ok(await issue.evaluate(el => el === document.activeElement), "Zen keeps building buttons focusable");
    assert.ok(await tab.getByRole("group", { name: "Buildings" }).isVisible());
    await zen.focus();
    await tab.keyboard.press("z");
    assert.ok(await hud.isVisible() && !await title.isVisible());
    assert.ok(await canvas.evaluate(el => document.elementFromPoint(innerWidth / 2, innerHeight / 2) === el));
    await full.click();
    assert.deepEqual(await dialog.boundingBox(), { x: 0, y: 0, width: 455, height: 853 });
    await tab.keyboard.press("z");
    assert.equal(await zen.getAttribute("aria-pressed"), "true");
    assert.ok(!await hud.isVisible() && await dialog.isVisible());
    await dialog.click();
    await tab.keyboard.press("Escape");
    assert.equal(await dialog.count(), 0);
    assert.ok(await title.isVisible() && await canvas.evaluate(el => !!el.closest(".cr-repotown-backdrop")));
    assert.deepEqual(await tab.evaluate(() => CracktroDeck.deck().state().steps), [1, 4]);
    await tab.keyboard.press("f");
    await dialog.waitFor();
    await zen.click();
    assert.ok(await hud.isVisible());
    await full.click();
    assert.equal(await dialog.count(), 0);
    await tab.getByRole("button", { name: "Whole spread" }).click();
    await tab.locator('[data-preview="feature-city"]').click();
    await zen.click();
    assert.ok(await title.isVisible() && !await hud.isVisible());
    await tab.keyboard.press("i");
    await mode(tab, "grid");
    await tab.keyboard.press("i");
    await mode(tab, "spatial");
    await tab.keyboard.press("Escape");
    const selected = tab.locator('[data-preview="feature-city"][aria-current="true"]');
    assert.ok(await selected.evaluate(button => button === document.activeElement), "Escape hands focus to the selected panel");
    await tab.keyboard.press("ArrowRight");
    assert.ok(await tab.locator('[data-preview][aria-current="true"]:focus').count(), "focus follows the browsed spread");
    await tab.keyboard.press("ArrowLeft");
    assert.ok(await selected.evaluate(button => button === document.activeElement));
    await tab.keyboard.press("Enter");
    assert.equal(await tab.locator('[data-cr-panel="feature-city"]').count(), 1);
    assert.equal(await zen.getAttribute("aria-pressed"), "true", "Enter reopens the panel rather than activating the hidden Zen control");
    assert.ok(await canvas.evaluate(el => el === document.querySelector(".ccity-gl")));
    assert.deepEqual(await tab.evaluate(() => CracktroDeck.deck().state().steps), [1, 4]);
    for (const [key, steps] of [["Space", [2, 3, 4]], ["Backspace", [3, 2, 1, 0]]]) {
      for (const step of steps) {
        await tab.keyboard.press(key);
        assert.deepEqual(await tab.evaluate(() => CracktroDeck.deck().state().steps), [step, 4]);
      }
    }
    assert.equal(await issue.count(), 0, "rewinding removes the scripted issue");
    await full.click();
    await tab.evaluate(() => CracktroDeck.deck().go("feature-stage"));
    await active(tab, "feature-stage");
    assert.equal(await tab.locator(".ccity-fs, .cr-repotown-backdrop, .cr-repotown-hidden").count(), 0);
    assert.equal(await tab.locator(".cr-spatial-mat:visible").count(), 0, "the stage slide also drops its panel frame");
    for (const modifier of ["Alt", "Meta"]) {
      await tab.evaluate(() => CracktroDeck.deck().go("feature-city"));
      await zen.focus();
      await tab.keyboard.press(`${modifier}+ArrowRight`);
      assert.equal(await tab.evaluate(() => CracktroDeck.deck().state().id), "feature-simulators",
        `${modifier}+Right skips the remaining city steps exactly once`);
    }
  });

  await t.test("every panel slides through zoom, reversal and selection on a different page", async () => {
    const tab = await browser.newPage({ reducedMotion: "no-preference" });
    tab.on("pageerror", error => errors.push(error.message));
    await tab.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await tab.clock.pauseAt(new Date("2026-01-01T00:00:02Z"));
    await tab.goto(`${url}?layout=spatial#features`);
    await mode(tab, "spatial");
    await tab.clock.runFor(1000);
    const boxes = () => tab.locator(".cr-spatial-mat").evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height];
    }));
    const between = (start, mid, end) => {
      assert.equal(start.length, mid.length);
      assert.equal(start.length, end.length);
      for (const [i, rect] of start.entries()) {
        assert.ok(rect.slice(0, 2).some((v, j) => Math.abs(v - end[i][j]) > 1), `panel ${i} should slide`);
        for (const [j, v] of rect.entries()) {
          const delta = end[i][j] - v;
          if (Math.abs(delta) > 1) assert.ok((mid[i][j] - v) / delta > 0 && (mid[i][j] - v) / delta < 1,
            `panel ${i} jumped instead of interpolating its bounds`);
        }
      }
    };
    const opening = await boxes();
    assert.equal(opening.length, 11);
    await tab.keyboard.press("Enter");
    assert.deepEqual(await boxes(), opening);
    await tab.clock.runFor(400);
    const approach = await boxes();
    await tab.clock.runFor(600);
    const fullStage = async id => {
      assert.deepEqual(await tab.locator(`[data-cr-panel="${id}"]`).boundingBox(), await tab.locator(".stage").boundingBox());
      assert.equal(await tab.locator(".cr-spatial-mat:visible").count(), 0);
      assert.equal(await tab.locator("[data-cr-frame]").count(), 1);
      assert.equal(await tab.locator(".stage > [data-cr-pending] > :not(h2)").count(), 0);
    };
    await fullStage("features");
    await tab.keyboard.press("Alt+ArrowRight");
    const pair = await boxes();
    assert.equal(pair.length, 2, "tracking starts with only the two relevant panels");
    await tab.clock.runFor(300);
    const out = await boxes();
    await tab.clock.runFor(300);
    const twoShot = await boxes();
    await tab.clock.runFor(600);
    const into = await boxes();
    await tab.clock.runFor(1300);
    assert.equal(await tab.locator("[data-cr-panel]").getAttribute("data-cr-panel"), "feature-stage");
    await fullStage("feature-stage");
    await tab.keyboard.press("Alt+ArrowRight");
    const departure = await boxes();
    await tab.clock.runFor(1200);
    const across = (await tab.locator('[data-cr-frame="feature-stage"]').boundingBox()).width / departure[0][2];
    assert.ok(across > .5 && across < .8, "crossing a row should not zoom all the way back to the spread");
    await tab.clock.runFor(1300);
    await tab.keyboard.press("Alt+ArrowLeft");
    await tab.clock.runFor(2500);
    await fullStage("feature-stage");
    await tab.keyboard.press("Alt+ArrowLeft");
    const destination = await boxes();
    const stage = await tab.locator(".stage").boundingBox();
    for (const [i, rect] of twoShot.slice(0, 2).entries()) {
      assert.ok(out[i][2] < pair[i][2] && rect[2] < out[i][2], `panel ${i} pulls back before the pan`);
      assert.ok(rect[2] < into[i][2] && into[i][2] < destination[i][2], `panel ${i} pushes in on arrival`);
      const pullback = rect[2] / Math.min(pair[i][2], destination[i][2]);
      assert.ok(pullback > .8 && pullback < .95, `neighboring panels only need a gentle pullback, got ${pullback}`);
      assert.ok(Math.abs(rect[2] / pair[i][2] - twoShot[0][2] / pair[0][2]) < .001, "one camera for every panel");
    }
    for (const [x, y, w, h] of twoShot.slice(0, 2)) {
      assert.ok(x + w / 2 >= stage.x && x + w / 2 <= stage.x + stage.width &&
        y + h / 2 >= stage.y && y + h / 2 <= stage.y + stage.height, "both subjects stay in sight at the handoff");
    }
    await tab.clock.runFor(320);
    const interrupted = await boxes();
    await tab.keyboard.press("Alt+ArrowRight");
    assert.deepEqual(await boxes(), interrupted, "retargeting does not snap back to a keyframe");
    await tab.clock.runFor(2500);
    await fullStage("feature-stage");
    await tab.keyboard.press("Alt+ArrowLeft");
    assert.deepEqual(await boxes(), destination);
    await tab.clock.runFor(2500);
    await fullStage("features");
    const hero = await tab.locator('[data-cr-panel="features"] [data-cr-part="visual"]').elementHandle();
    const title = await tab.locator('[data-cr-panel="features"] [data-cr-part="title"]').elementHandle();
    const scale = el => el.evaluate(node => getComputedStyle(node).scale);
    assert.equal(await scale(hero), "none");
    await tab.keyboard.press("Escape");
    const close = await boxes();
    assert.deepEqual(close.slice(0, 2), pair);
    between(opening, approach, close);
    const neighbor = await tab.locator('[data-cr-frame="feature-stage"] [data-cr-part="visual"]').first().elementHandle();
    await tab.clock.runFor(240);
    const mid = await boxes();
    const framing = await tab.locator(".cr-spatial-mat").first().evaluate(el => Number(getComputedStyle(el).opacity));
    assert.ok(framing > 0 && framing < 1, "the frame fades in while zooming back to the spread");
    assert.ok(await neighbor.evaluate(el => el.isConnected), "the neighboring illustration stays mounted");
    const midHero = await scale(hero), midTitle = await scale(title);
    assert.notEqual(midHero, "none");
    assert.notEqual(midTitle, "none");
    const selected = tab.locator('.cr-spatial-preview[aria-current="true"]');
    assert.ok(await hero.evaluate(el => el.checkVisibility({ opacityProperty: true })), "the selected subject stays visible");
    await tab.keyboard.press("Space");
    assert.deepEqual(await boxes(), mid, "reverse from the painted frame");
    assert.equal(await tab.locator(".cr-spatial-mat").first().evaluate(el => Number(getComputedStyle(el).opacity)), framing);
    assert.equal(await scale(hero), midHero);
    assert.equal(await scale(title), midTitle);
    await tab.clock.runFor(240);
    const reverse = await boxes();
    await tab.clock.runFor(760);
    await fullStage("features");
    between(mid, reverse, close);
    await tab.keyboard.press("ArrowRight");
    assert.deepEqual(await boxes(), close);
    await tab.clock.runFor(1000);
    between(close, mid, await boxes());
    assert.equal(await selected.getAttribute("data-preview"), "feature-stage");
    assert.deepEqual(await boxes(), opening, "Right settles on the full spread, not a two-panel pan");
    assert.notEqual(await scale(hero), midHero);
    assert.notEqual(await scale(title), midTitle);
    assert.ok(await hero.evaluate(el => el.isConnected && el.checkVisibility({ opacityProperty: true })));
    assert.equal(await tab.locator("[data-cr-frame]").count(), opening.length);
    assert.equal(await tab.locator("[data-cr-panel]").count(), 0);
    const cold = await tab.locator("[data-cr-pending][data-cr-frame]").first().elementHandle();
    const coldId = await cold.getAttribute("data-cr-pending");
    await tab.keyboard.press("Shift+ArrowRight");
    await tab.clock.runFor(150);
    assert.equal(await selected.count(), 1, "only the incoming spread has a cursor");
    assert.ok(await cold.evaluate(el => el.isConnected), "outgoing artwork participates in the turn");
    await tab.keyboard.press("Shift+ArrowRight");
    assert.ok(await cold.evaluate(el => !el.isConnected), "interrupting a turn drops the older spread");
    await tab.keyboard.press("Shift+ArrowLeft");
    await tab.keyboard.press("Shift+ArrowLeft");
    await tab.clock.runFor(1100);
    assert.ok(await cold.evaluate((el, id) => {
      const next = document.querySelector(`[data-cr-pending="${id}"][data-cr-frame]`);
      return next && next !== el;
    }, coldId), "the abandoned spread's cold draft was evicted");
    await tab.keyboard.press("Shift+ArrowRight");
    await tab.clock.runFor(1100);
    const spread = await boxes();
    assert.equal(await tab.locator("[data-preview]").first().getAttribute("data-preview"),
      (await bandIds(tab, "features"))[opening.length]);
    const other = tab.locator(".cr-spatial-preview").last();
    const id = await other.getAttribute("data-preview");
    await other.evaluate(button => button.click());
    assert.equal(await tab.evaluate(() => CracktroDeck.deck().state().id), id);
    assert.deepEqual(await boxes(), spread, "selecting a panel starts at the browsed spread");
    await tab.clock.runFor(240);
    const zoom = await boxes();
    await tab.clock.runFor(760);
    await fullStage(id);
    await tab.keyboard.press("Escape");
    between(spread, zoom, await boxes());
    await tab.close();
  });

  await t.test("a reading deep link waits for the visible stage to measure its spread", async () => {
    await page.goto(`${url}?view=reading&layout=spatial#feature-stage`);
    await page.waitForFunction(() => window.CracktroDeck?.deck()?.layout() === "spatial");
    assert.equal(await page.locator("[data-cr-frame]").count(), 0);
    await page.evaluate(() => CracktroDeck.deck().setView("stage"));
    await page.keyboard.press("Escape");
    await page.locator('[data-preview="feature-stage"][aria-current="true"]').waitFor();
    await checkTitles();
  });

  await page.goto(`${url}?slide=features&layout=spatial`);
  await mode(page, "spatial");
  assert.equal(await page.getByRole("button", { name: "Whole spread" }).getAttribute("aria-pressed"), "true");
  const target = await page.evaluate(() => [...document.querySelectorAll("[data-preview]")]
    .find(b => document.querySelector(`[data-cr-pending="${b.dataset.preview}"]`))?.dataset.preview);
  assert.ok(target);
  const before = await pending();
  await page.locator(`[data-preview="${target}"]`).press("Enter");
  await active(page, target);
  assert.equal(await pending(), before - 1);
  await page.keyboard.press("i");
  await mode(page, "grid");
  assert.equal(new URL(page.url()).hash, `#${target}`);
  assert.equal(new URL(page.url()).searchParams.get("layout"), "grid");
  assert.equal(await page.locator(".stage > .slide.active[data-cr-pending]").count(), 0);
  const presenter = await pair();
  await presenter.keyboard.press("i");
  await mode(presenter, "spatial");
  await presenter.evaluate(() => CracktroDeck.deck().go("steps-before-slides"));
  await active(page, "steps-before-slides");
  await mode(page, "grid");
  await presenter.close();

  const config = join(dir, "deck.js");
  writeFileSync(config, readFileSync(config, "utf8").replace("CracktroDeck.create({",
    "CracktroDeck.create({ presentation: { syncLayout: true, bands: { features: { defaultLayout: 'spatial' } } },"));
  appendFileSync(join(dir, "slides/features.md"), '\n#### Preview\n\n{"headline":"Explore the engines","motif":"split"}\n');
  scaffold("talk", "--reading");
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${url}#features`);
  await mode(page, "spatial");
  await page.getByRole("button", { name: /Explore the engines/ }).waitFor();
  const linked = await pair();
  await mode(linked, "spatial");
  await page.locator('[data-preview="features"][aria-current="true"]').waitFor();
  await linked.keyboard.press("Enter");
  await page.locator('[data-cr-panel="features"]').waitFor();
  await linked.locator(".cr-layout").click();
  await mode(page, "grid");
  assert.equal(new URL(page.url()).hash, "#features");

  await t.test("search, presenter, embeds and default graphs handle unvisited modules", async t => {
    scaffold("registry", "--minimal", "--skin", "github");
    const dir = join(root, "registry"), config = join(dir, "deck.js"), source = join(dir, "deck/first-idea.js");
    writeFileSync(source, readFileSync(source, "utf8")
      .replace("build: ({ h }) => ({", "build: ({ h }) => { window.ideaBuilds = (window.ideaBuilds || 0) + 1; return {")
      .replace("  }),", "  }; },")
      .replace("What: Your first idea.", "What: noteneedle.")
      .replace("Replace this with the first point", "bodyneedle")
      .replace("group: \"story\",", 'group: "story", enter() { window.entered = true; },'));
    scaffold("registry", "--reading");
    const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
    t.after(() => server.close());
    const tab = await browser.newPage({ reducedMotion: "reduce" });
    t.after(() => tab.close());
    tab.setDefaultTimeout(5000);
    tab.on("pageerror", error => errors.push(error.message));
    await tab.goto(`${url}#your-story`);
    await active(tab, "your-story");
    const shell = tab.locator('.stage > [data-cr-pending="first-idea"]');
    assert.equal(await shell.count(), 1);
    await tab.keyboard.press("/");
    for (const term of ["bodyneedle", "noteneedle"]) {
      await tab.getByRole("combobox", { name: "Search slides" }).fill(term);
      assert.match(await tab.getByRole("listbox", { name: "Matching slides" }).innerText(), /One clear idea/i);
    }
    assert.equal(await shell.locator("p").count(), 0);
    assert.equal(await tab.evaluate(() => window.ideaBuilds || 0), 0, "search uses the precomputed body and notes");
    assert.equal(await tab.evaluate(() => !!window.entered), false);
    await tab.keyboard.press("Enter");
    await active(tab, "first-idea");
    assert.equal(await tab.evaluate(() => window.entered), true);
    await tab.goto(`${url}?presenter=peer#your-story`);
    await active(tab, "your-story");
    assert.match(await tab.locator(".cr-prv-ns").textContent(), /bodyneedle/);

    writeFileSync(source, readFileSync(source, "utf8").replace('"bodyneedle ', 'window.dynamicText || "bodyneedle '));
    scaffold("registry", "--reading");
    await tab.goto(`${url}?layout=grid#your-story`);
    await active(tab, "your-story");
    await tab.evaluate(() => { window.dynamicText = "computedneedle"; });
    await tab.keyboard.press("/");
    const search = tab.getByRole("combobox", { name: "Search slides" });
    await search.fill("#2");
    assert.equal(await tab.evaluate(() => window.ideaBuilds || 0), 0, "numeric jumps need no fallback DOM");
    await search.fill("computedneedle");
    assert.match(await tab.getByRole("listbox", { name: "Matching slides" }).innerText(), /One clear idea/i);
    assert.equal(await tab.evaluate(() => window.ideaBuilds), 1);
    await tab.keyboard.press("Enter");
    await active(tab, "first-idea");
    assert.equal(await tab.evaluate(() => window.ideaBuilds), 2, "the search-only draft was discarded");

    const original = readFileSync(config, "utf8");
    writeFileSync(config, original.replace("CracktroDeck.create({", `CracktroDeck.create({
      presentation: { preview: true, defaultLayout: "spatial" },
      sound: false,
      graphFor: s => s.id === "first-idea" ? { soundtrack: { bed: { instrument: "pad", notes: [50] } } } : undefined,`));
    await tab.goto(`${url}?layout=grid#your-story`);
    await active(tab, "your-story");
    assert.equal(await shell.count(), 0);
    await tab.evaluate(() => CracktroDeck.deck().go("first-idea"));
    await active(tab, "first-idea");
    await tab.evaluate(() => CracktroDeck.deck().setLayout("spatial"));
    await mode(tab, "spatial");
    await tab.goto(`${url}?embed=1&slide=first-idea`);
    await active(tab, "first-idea");
    assert.equal(await tab.evaluate(() => !!window.CracktroSpatial), false);
    await mode(tab, "grid");
  });

  await t.test("approaching a cold city in grid loads its engine without entering it", async t => {
    const tab = await browser.newPage({ reducedMotion: "reduce" });
    t.after(() => tab.close());
    tab.setDefaultTimeout(8000);
    await tab.goto(`${url}#feature-graph-flow`);
    await active(tab, "feature-graph-flow");
    const city = tab.locator('[data-cr-pending="feature-city"]');
    assert.equal(await city.count(), 1);
    assert.equal(await tab.evaluate(() => !!window.CracktroRepotown), false);
    await Promise.all([
      tab.waitForRequest(r => r.url().endsWith("/repotown.js")),
      tab.evaluate(() => CracktroDeck.deck().go("feature-tooltips")),
    ]);
    await active(tab, "feature-tooltips");
    assert.equal(await city.count(), 1);
    assert.equal(await tab.locator(".cr-repotown-backdrop").count(), 0);
  });

  await t.test("focus and placement enlarge the real subject; browsing and promotion reuse its DOM", async t => {
    scaffold("art", "--minimal", "--skin", "github");
    const deck = join(root, "art/deck.js");
    writeFileSync(deck, readFileSync(deck, "utf8").replace("CracktroDeck.create({",
      'CracktroDeck.create({ spatial: { panels: { "next-step": { breakBefore: true } } },'));
    const source = join(root, "art/deck/first-idea.js");
    const idea = readFileSync(source, "utf8");
    writeFileSync(source, idea.replace("build: ({ h })", "build: ({ h, s, preview })")
      .replace('h("h2", {}, "One clear idea"),', `
        preview(h("h2", {}, "A long heading that wraps on the page"), "title", [.05, .04, .9, .30]),
        preview(h("div", { style: { width: "1200px", height: "240px" } },
          h("div", { id: "subject", style: { width: "240px", height: "240px", background: "#ed20b0" } },
            h("img", { src: "favicon.svg?art", width: 120, height: 120, alt: "" }),
            s("svg", { width: 120, height: 120 }, s("image", { href: "favicon.svg?vector", width: 120, height: 120 })))),
          "visual", [.08, .38, .84, .58], [0, 0, .2, 1]),
        h("img", { src: "favicon.svg?cold", alt: "" }),`));
    scaffold("art", "--stage", "out", "--offline");
    const dir = join(root, "out/art");
    const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
    t.after(() => server.close());
    const tab = await browser.newPage({ reducedMotion: "reduce" });
    t.after(() => tab.close());
    tab.setDefaultTimeout(5000);
    tab.on("pageerror", error => errors.push(error.message));
    const images = [];
    tab.on("request", request => { if (request.url().endsWith("?cold")) images.push(request.url()); });
    await tab.goto(`${url}?layout=grid#your-story`);
    await mode(tab, "grid");
    assert.equal(await tab.locator("#subject").count(), 0);
    await tab.evaluate(() => {
      document.addEventListener("cracktro:preview-capture", event => {
        const subject = event.target.querySelector("#subject");
        if (!subject) return;
        event.detail.waitUntil(new Promise(resolve => requestAnimationFrame(() => {
          subject.dataset.ready = "yes";
          resolve();
        })));
      });
      document.addEventListener("cracktro:preview-capture", () => {
        const picture = CracktroPdf.picture;
        CracktroPdf.picture = async (el, options) => {
          const subject = el.querySelector("#subject");
          if (subject) {
            await Promise.resolve();
            window.capturedArt = [subject.dataset.ready, el.isConnected, el.hasAttribute("data-cr-frame")];
          }
          return picture(el, options);
        };
      }, { once: true });
    });
    await tab.keyboard.press("s");
    const share = tab.locator("dialog.cr-shr");
    await share.locator("input[value=pdf]").check();
    await share.locator("#shr-format").selectOption("spreads");
    await Promise.all([
      tab.waitForRequest(r => r.resourceType() === "fetch" && r.url().endsWith("?art")),
      tab.waitForRequest(r => r.resourceType() === "fetch" && r.url().endsWith("?vector")),
      tab.waitForEvent("download", { timeout: 30000 }),
      share.getByRole("button", { name: "Download PDF" }).click(),
    ]);
    await tab.keyboard.press("Escape");
    assert.deepEqual(await tab.evaluate(() => window.capturedArt), ["yes", true, true]);
    assert.equal(await tab.locator("#subject").count(), 0, "export restores the cold panel's routing shell");
    assert.deepEqual(await tab.evaluate(() => {
      const node = document.createElement("h2");
      const invalid = [
        () => CracktroDeck.preview(node, "title", undefined, [0, 0, 1, 1]),
        () => CracktroDeck.preview(node, "visual", [0, 0, 1, 0]),
        () => CracktroDeck.preview(node, "visual", undefined, [.9, 0, .2, 1]),
      ];
      return invalid.map(call => { try { call(); } catch (error) { return error.name; } });
    }), ["TypeError", "RangeError", "RangeError"]);
    await tab.keyboard.press("i");
    await mode(tab, "spatial");
    await tab.keyboard.press("Shift+i");
    const subject = await tab.locator("#subject").elementHandle();
    const tile = await tab.locator('[data-preview="first-idea"]').boundingBox();
    const box = await subject.boundingBox();
    assert.ok(box.width > tile.width * .55 && Math.abs(box.width - box.height) < 1);
    assert.ok(Math.abs(box.x + box.width / 2 - tile.x - tile.width / 2) < 1);
    assert.ok(Math.abs(box.y + box.height / 2 - tile.y - tile.height * .67) < 1);
    assert.equal(await tab.locator('[data-cr-pending="first-idea"] h2[data-cr-wrap]').count(), 1);
    await tab.locator("#subject img").evaluate(img => img.decode());
    assert.deepEqual(await tab.locator("#subject :is(img,image)").evaluateAll(nodes =>
      nodes.map(node => [node.getAttribute("src") ?? node.getAttribute("href"), getComputedStyle(node).opacity])),
      [["favicon.svg?art", "1"], ["favicon.svg?vector", "1"]]);
    await tab.keyboard.press("Shift+ArrowRight");
    assert.ok(await subject.evaluate(el => !el.isConnected));
    await tab.keyboard.press("Shift+ArrowLeft");
    assert.ok(await subject.evaluate(el => el !== document.querySelector("#subject")), "a dropped cold draft is rebuilt");
    const restored = await tab.locator("#subject").elementHandle();
    assert.deepEqual(images, [], "a cold preview must not load unselected images");
    await Promise.all([tab.waitForRequest(r => r.url().endsWith("?cold")), tab.locator('[data-preview="first-idea"]').click()]);
    await active(tab, "first-idea");
    assert.equal(images.length, 1);
    assert.ok(await restored.evaluate(el => el === document.querySelector(".slide.active #subject")));
    await tab.keyboard.press("i");
    await mode(tab, "grid");
    assert.ok(await restored.evaluate(el => el === document.querySelector(".slide.active #subject") &&
      !el.closest("[data-cr-pending],[data-cr-part],[inert]") && getComputedStyle(el.parentElement).scale === "none"));

    await tab.route("**/thumbnails/*.png", route => route.fulfill({ path: join(dir, "favicon.svg") }));
    await tab.goto(`${url}?layout=grid&thumbs=1#your-story`);
    await mode(tab, "grid");
    await tab.evaluate(() => {
      const meta = (window.CracktroCaptions?.reading ?? window.CracktroReading)["first-idea"];
      meta.preview = { ...meta.preview, headline: "A clear idea",
        thumbnail: [320, 640].map(width => ({ src: `./thumbnails/2-${width}.png`, width })) };
    });
    await tab.keyboard.press("i");
    await mode(tab, "spatial");
    await tab.keyboard.press("g");
    const mapImage = tab.locator(".cr-smp-mosaic picture img");
    await mapImage.waitFor();
    assert.equal(await tab.getByRole("button", { name: /Go to slide .*: A clear idea/ }).count(), 1);
    await mapImage.evaluate(img => img.decode());
    const checkMapAspect = () => mapImage.evaluate(img => {
      const tile = img.closest("button").getBoundingClientRect();
      const stage = document.querySelector(".stage").getBoundingClientRect();
      return Math.abs(tile.width - tile.height * stage.width / stage.height) < 1;
    });
    assert.ok(await checkMapAspect(), "the map tile fits the slide rather than keeping a tall spread slot");
    const viewport = tab.viewportSize();
    const beforeResize = (await mapImage.boundingBox()).width;
    await tab.setViewportSize({ width: 700, height: 900 });
    await tab.waitForFunction(width =>
      Math.abs(document.querySelector(".cr-smp-mosaic picture img").getBoundingClientRect().width - width) > 1, beforeResize);
    assert.ok(await checkMapAspect(), "the tile keeps the slide aspect after resizing the map");
    await tab.setViewportSize(viewport);
    const cached = await mapImage.elementHandle();
    assert.equal(await tab.locator("#subject").count(), 0);
    await tab.keyboard.press("g");
    assert.equal(await tab.locator(".cr-smp[open]").count(), 0);
    await tab.keyboard.press("g");
    await mapImage.waitFor();
    assert.ok(await cached.evaluate(img => img.isConnected && img.checkVisibility()));
    await tab.keyboard.press("g");
    await tab.keyboard.press("Shift+i");
    const picture = tab.locator('[data-cr-pending="first-idea"] picture');
    await picture.waitFor();
    assert.equal(await tab.locator("#subject").count(), 0, "thumbnail does not build the slide");
    assert.equal(await picture.locator("source").getAttribute("srcset"), "./thumbnails/2-320.png 320w, ./thumbnails/2-640.png 640w");
    assert.equal(await picture.locator("img").getAttribute("loading"), "lazy");
    const button = tab.getByRole("button", { name: /Open slide .*: A clear idea/ });
    const sizes = `${Math.ceil((await button.boundingBox()).width)}px`;
    assert.equal(await picture.locator("source").getAttribute("sizes"), sizes);
    assert.equal(await picture.locator("img").getAttribute("sizes"), sizes);
    await tab.setViewportSize({ width: 800, height: 600 });
    await tab.waitForFunction(before => {
      const image = document.querySelector('[data-cr-pending="first-idea"] picture img');
      return image.sizes !== before && image.naturalWidth && image.checkVisibility({ opacityProperty: true }) &&
        Math.abs(parseFloat(image.sizes) - image.getBoundingClientRect().width) < 1;
    }, sizes);
    assert.equal(await picture.locator("source").getAttribute("sizes"), await picture.locator("img").getAttribute("sizes"));
    const decoded = await picture.locator("img").elementHandle();
    await tab.emulateMedia({ reducedMotion: "no-preference" });
    await tab.evaluate(() => CracktroDeck.deck().motion(true));
    await tab.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await tab.clock.pauseAt(new Date("2026-01-01T00:00:02Z"));
    await button.evaluate(el => el.click());
    await tab.clock.runFor(400);
    assert.ok(await decoded.evaluate(img => {
      const cover = img.closest(".cr-spatial-handoff");
      const live = document.querySelector('[data-cr-panel="first-idea"]');
      return cover && live && +cover.style.opacity > 0 && +cover.style.opacity < 1 &&
        Math.abs(cover.getBoundingClientRect().width - live.getBoundingClientRect().width) < 1;
    }), "the decoded thumbnail fades over the live panel at the same zoom");
    await tab.clock.runFor(1200);
    await active(tab, "first-idea");
    assert.equal(await picture.count(), 0);
    assert.equal(await tab.locator(".cr-spatial-handoff").count(), 0);
    assert.equal(await tab.locator('[data-cr-panel="first-idea"].active:not([inert]) #subject').count(), 1);
    assert.equal(await tab.locator(".cr-spatial-mat").count(), 1);
    await tab.keyboard.press("Escape");
    await tab.clock.runFor(400);
    const cover = tab.locator(".cr-spatial-handoff");
    const opacity = await cover.evaluate(el => +el.style.opacity);
    assert.ok(opacity > 0 && opacity < 1, "zooming out fades the thumbnail back in");
    await tab.clock.runFor(1200);
    assert.equal(await cover.evaluate(el => el.style.opacity), "1");
  });
  await t.test("the flow diagram follows the same build between the window and its spatial frame", async t => {
    const tab = await browser.newPage({ reducedMotion: "reduce" });
    t.after(() => tab.close());
    tab.setDefaultTimeout(8000);
    tab.on("pageerror", error => errors.push(error.message));
    await tab.goto(`${url}?layout=spatial#feature-graph-flow`);
    const preview = tab.locator('[data-preview="feature-graph-flow"]');
    await preview.waitFor();
    const figure = await tab.locator('.ct-gflow svg[data-cr-part="visual"]').elementHandle();
    await preview.click();
    await tab.keyboard.press("Space");
    assert.ok(await figure.evaluate(el => el.closest('[data-cr-panel="feature-graph-flow"][data-step="1"]') &&
      el.checkVisibility({ opacityProperty: true })));
    await tab.keyboard.press("i");
    await mode(tab, "grid");
    assert.ok(await figure.evaluate(el => !!el.closest('.ct-gflow-screen[data-step="1"]')));
    await tab.keyboard.press("i");
    await mode(tab, "spatial");
    await tab.keyboard.press("Escape");
    await preview.waitFor();
    assert.ok(await figure.evaluate(el => el.matches('[data-cr-reframe] [data-cr-part="visual"]') &&
      getComputedStyle(el).scale !== "none" && el.checkVisibility({ opacityProperty: true })));
    await tab.keyboard.press("Shift+ArrowRight");
    await preview.waitFor({ state: "detached" });
    assert.ok(!await figure.isVisible(), "the active flow must not leak behind another spread");
    await tab.keyboard.press("Shift+ArrowLeft");
    await preview.waitFor();
    assert.ok(await figure.evaluate(el => el.matches('[data-cr-reframe] [data-cr-part="visual"]')));
  });
  await t.test("a rejected nested preview leaves grid cleanup and navigation usable", async t => {
    const tab = await browser.newPage({ reducedMotion: "reduce" });
    t.after(() => tab.close());
    tab.setDefaultTimeout(8000);
    tab.on("pageerror", error => errors.push(error.message));
    await tab.goto(`${url}?layout=grid#steps-before-slides`);
    await active(tab, "steps-before-slides");
    await assert.rejects(tab.evaluate(() => {
      const visual = document.querySelector('.slide.active [data-cr-preview="visual"]');
      CracktroDeck.preview(visual.appendChild(document.createElement("span")), "visual");
      return CracktroDeck.deck().setLayout("spatial");
    }), /preview parts must not contain each other/);
    assert.equal(await tab.locator('.slide.active[data-cr-frame]').count(), 0);
    await tab.evaluate(() => CracktroDeck.deck().setLayout("grid"));
    assert.equal(await tab.locator(".cr-spatial-mat, [data-cr-frame]").count(), 0);
    await tab.keyboard.press("ArrowRight");
    assert.deepEqual(await tab.evaluate(() => CracktroDeck.deck().state().steps), [1, 4]);
  });
  assert.deepEqual(errors, []);
});
