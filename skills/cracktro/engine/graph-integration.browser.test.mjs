import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { declaredSoundtrack, launchBrowser, loadPlaywright, soundtrackMeter } from "../verify/shoot.mjs";

test("one graph shares accepted state across the DOM, GPUs, and first-interaction score", { timeout: 45000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  t.after(() => { if (errors.length) t.diagnostic(errors.join("\n")); });
  const root = `http://127.0.0.1:${server.address().port}`;
  await page.goto(`${root}/experience/examples/index.html#gate`);
  const gate = page.locator(".slide.active:has(.station)");
  const meter = await soundtrackMeter(page);
  const send = page.getByRole("button", { name: "Send six parcels" });
  const score = page.getByRole("button", { name: "Toggle sound (M)", exact: true });
  const waiting = n => page.locator(`.active[style*="--load: ${n / 5};"] .controls strong`).filter({ hasText: String(n) }).waitFor();
  await waiting(0);
  await page.locator('.active[style*="--lift: 1;"] .gantry[data-rendered]').waitFor();
  await gate.locator(".belt[data-rendered]").waitFor();
  assert.equal(await score.getAttribute("aria-pressed"), "true");
  assert.equal(await meter.evaluate(level => level()), undefined);
  const declared = await declaredSoundtrack(page);
  assert.equal(declared.slides.gate.motor.bind.gain.source, "--load");
  assert.equal(declared.slides.hold, undefined);
  assert.ok(declared.layers.lead.motif.length > 1);
  await page.evaluate(() => CracktroDeck.deck().capture("hold", { image: false }));
  assert.equal(await meter.evaluate(level => level()), undefined, "capture must not unlock the default tune");
  assert.equal(await score.getAttribute("aria-pressed"), "true");
  await waiting(0);
  await send.click();
  await waiting(5);
  assert.equal(await gate.locator("canvas").count(), 2);
  assert.equal(await score.getAttribute("aria-pressed"), "true");
  await page.waitForFunction(level => level(110) > -80, meter);
  await page.waitForFunction(level => level(294) > -42, meter);
  await score.click();
  await page.waitForFunction(level => level() < -100, meter);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gate.locator('.lamp[style*="--ambient-opacity: 1;"]').waitFor();
  await page.keyboard.press("Alt+ArrowRight");
  await page.locator('.active[style*="--rise: 1;"]').waitFor();
  assert.equal(await page.locator(".station canvas").count(), 0);
  assert.equal(await page.locator('.slide[style*="--load:"]').count(), 0);
  await page.keyboard.press("Alt+ArrowLeft");
  await waiting(0);
  await send.click();
  await waiting(5);
  const capture = await page.evaluate(() => window.CracktroDeck.deck().capture("gate", { image: false }));
  assert.equal(capture.final, "still");
  assert.match(capture.text, /0 waiting at the gate/);
  assert.deepEqual(errors, []);

  await page.route(`${root}/study`, route => route.fulfill({ contentType: "text/html",
    body: '<!doctype html><link rel="icon" href="/starter/favicon.svg"><body><script type="module" src="/engine/runtime.js"></script><script type="module" src="/engine/sim.js"></script>' }));
  await t.test("a native snapshot sees the timeline pose on the same tick and the final still pose", async () => {
    await page.goto(`${root}/study`);
    await page.evaluate(() => {
      const { create, h } = window.CracktroDeck;
      const el = h("section", { class: "slide" }, h("h1", {}, "Timeline"));
      let pose = "initial";
      create({ slides: [{
        id: "timeline", group: "dark", el,
        graph: { scene3D: { objects: [], options: {
          snapshot() { return pose; },
          update(_, frame, snapshot) { el.dataset.pose = snapshot; },
        } } },
        tick() { pose = el.dataset.stop ?? "start"; },
        still() { pose = "final"; },
      }] });
    });
    await page.locator(".active[data-rendered]").waitFor();
    const poses = await page.evaluate(async () => {
      const slide = CracktroDeck.deck().slides[0];
      slide.el.dataset.stop = "next";
      slide.tick(performance.now());
      const next = slide.el.dataset.pose;
      await slide.still();
      return [next, slide.el.dataset.pose];
    });
    assert.deepEqual(poses, ["next", "final"]);
  });
  await t.test("a single deck gate disables local layers and mutes without disabling the graph", async () => {
    await page.goto(`${root}/study`);
    const state = await page.evaluate(() => {
      const { create, h } = window.CracktroDeck;
      const slide = (id, soundtrack) => ({
        id, group: "dark", el: h("section", { class: "slide" }, h("h1", {}, id)),
        graph: { signals: { lift: 100 }, soundtrack },
      });
      return create({ sound: false, slides: [
        slide("entry", { motor: { instrument: "drone", notes: [45] } }), slide("quiet", false),
      ] }).soundState();
    });
    assert.deepEqual(state, { available: false, on: false });
    await page.locator('.active[style*="--lift: 1;"]').waitFor();
    assert.equal(await page.locator(".cr-score-button").count(), 0);
    const speaker = page.getByRole("button", { name: "Sound", exact: true });
    await speaker.locator("svg").waitFor({ state: "visible" });
    assert.equal(await speaker.isDisabled(), true);
    assert.equal(await speaker.getAttribute("title"), "scoring not available");
    assert.deepEqual(errors, []);
  });
  await t.test("band transitions fill unscored visits, not local layers or explicit rests", async t => {
    await page.goto(`${root}/study`);
    await page.evaluate(() => {
      const { create, h, synth } = window.CracktroDeck;
      window.transitions = [];
      const sound = synth({ soundtrack: { layers: {}, bands: { dark: {} } }, musicFallback: true, whoosh: false,
        music: { theme: () => transitions.push("theme") } });
      const slide = (id, soundtrack) => ({ id, group: "dark", el: h("section", { class: "slide" }, h("h1", {}, id)),
        graph: { soundtrack } });
      create({ sound, skins: { normal: { sound: { music: "theme" } } }, slides: [
        slide("entry"), slide("motor", { hum: { instrument: "drone", notes: [45] } }), slide("rest", false), slide("exit"),
      ] });
    });
    const warn = t.mock.method(console, "warn", () => {});
    await declaredSoundtrack(page);
    assert.match(warn.mock.calls[0].arguments[0], /omits fallback band music/);
    await page.keyboard.press("Tab");
    for (const id of ["motor", "rest", "exit"]) {
      await page.evaluate(id => CracktroDeck.deck().go(id), id);
      await page.waitForFunction(id => location.hash === `#${id}` && CracktroDeck.deck().state().settled, id);
      assert.deepEqual(await page.evaluate(() => transitions), id === "exit" ? ["theme"] : []);
    }
    assert.deepEqual(errors, []);
  });
  await t.test("ambiguous declarations fail at creation with the slide ID", async () => {
    await page.goto(`${root}/study`);
    for (const key of ["experience", "loop", "ambient", "ambientInputs"]) {
      await assert.rejects(page.evaluate(key => {
        const el = document.createElement("section");
        window.CracktroDeck.create({ slides: [{ id: "removed", el, group: "dark", [key]: {} }] });
      }, key), new RegExp(`#removed ${key} was removed; run engine/upgrade-graph`));
    }
    for (const [graph, reason] of [
      [{ signals: { load: 100 }, loop: 200 }, /unknown field loop/],
      [{ signals: { load: { from: "missing.n" } } }, /unknown simulator missing/],
      [{ shader: "flow", scene3D: { objects: [] } }, /distinct host/],
      [{ signals: { "--load": 200 } }, /omit the -- prefix/],
      [{ singals: {} }, /unknown field singals/],
      [{ soundtrack: "unknown" }, /expected soundtrack layers/],
    ]) {
      await assert.rejects(page.evaluate(graph => {
        const el = document.createElement("section");
        window.CracktroDeck.create({ slides: [{ id: "invalid", el, group: "dark", graph }] });
      }, graph), error => error.message.includes("#invalid") && reason.test(error.message));
    }
  });
  await t.test("a deck mute cannot silently override a migrated slide score", async () => {
    await page.goto(`${root}/study`);
    await assert.rejects(page.evaluate(() => {
      const { create, h, slide, synth } = window.CracktroDeck;
      slide({
        id: "walk", graph: { soundtrack: { carrier: { instrument: "drone", notes: [48] } } },
        build: () => ({ group: "dark", el: h("section", { class: "slide" }, h("h1", {}, "Walk")) }),
      });
      create({ sound: synth({ soundtrack: { slides: { walk: false } } }) });
    }), /duplicate soundtrack for #walk/);
  });
  await t.test("a native graph shares reduced model frames, including after a tour detour", async () => {
    await page.goto(`${root}/study`);
    await page.evaluate(() => {
      const { create, h } = window.CracktroDeck;
      const inject = h("button", {}, "Inject");
      const el = h("section", { class: "slide" }, h("h1", {}, "Queue"), inject);
      create({ tours: { short: { slides: ["queue"] } }, slides: [{
        id: "queue", group: "dark", el,
        graph: {
          operators: { gate: { op: "Host", params: { host: true }, context: { "--time": "expr:t" } } }, stillMs: 250,
          signals: { load: { from: "q.stages.0.queued", input: [0, 4] } },
          sim: {
            sims: { q: window.CracktroSim.pipeline({ stages: [{ name: "Pack", serviceTime: 1 }] }) },
            autostart: false,
            ready({ q }) { inject.onclick = () => q.commands.Inject({ count: 3 }); },
          },
        },
        enter() { el.dataset.entries = String(Number(el.dataset.entries ?? 0) + 1); },
        tick(_, frame) { el.dataset.load = frame.values["--load"]; },
        leave() { inject.onclick = null; },
      }, { id: "aside", group: "dark", el: h("section", { class: "slide" }, h("h1", {}, "Aside")) }] });
    });
    await page.locator('.active[data-load="0"][style*="--time: 0.25;"]').waitFor();
    const initial = await page.evaluate(() => CracktroDeck.deck().inspectGraph());
    await page.getByRole("button", { name: "Inject" }).click();
    await page.locator('.active[data-load="0.5"][style*="--load: 0.5;"]').waitFor();
    const updated = await page.evaluate(() => CracktroDeck.deck().inspectGraph());
    assert.equal(updated.time, initial.time);
    assert.ok(updated.observationRevision > initial.observationRevision && updated.revision > initial.revision);
    assert.deepEqual(updated.pendingObservations, []);
    await page.evaluate(() => {
      const deck = window.CracktroDeck.deck();
      deck.tour("short");
      deck.go("aside");
    });
    await page.locator(".active h1").filter({ hasText: "Aside" }).waitFor();
    await page.keyboard.press("b");
    await page.locator('.active[data-entries="1"][data-load="0"][style*="--load: 0;"]').waitFor();
    await page.getByRole("button", { name: "Inject" }).click();
    await page.locator('.active[data-load="0.5"][style*="--load: 0.5;"]').waitFor();
    assert.deepEqual(errors, []);
  });
});
