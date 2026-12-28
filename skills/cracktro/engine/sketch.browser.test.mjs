import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("sketch output follows graph visits, not a second clock", { timeout: 45000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.setDefaultTimeout(6000);
  const root = `http://127.0.0.1:${server.address().port}`;
  await page.route(`${root}/study`, route => route.fulfill({ contentType: "text/html",
    body: '<!doctype html><link rel="icon" href="/starter/favicon.svg"><body><script type="module" src="/engine/runtime.js"></script><script type="module" src="/engine/sketch.js"></script>' }));
  await page.goto(`${root}/study`);
  await page.evaluate(() => {
    const { h, s, create } = CracktroDeck;
    const host = s("svg", { viewBox: "0 0 300 200", width: 900, height: 600, style: "background:white" });
    const el = h("section", { class: "slide" }, host);
    create({ slides: [
      { id: "study", group: "light", el, graph: {
        signals: { draw: 1000 }, sketch: { host, seed: 17, scaffolding: f => 1 - f.values["--draw"],
          tokens: { colors: { subject: "#166048" } },
          shapes: [
            { id: "frame", kind: "rect", x: 20, y: 20, width: 260, height: 160, role: "subject",
              fill: "crosshatch", shade: "--draw", construction: true },
            { id: "trace", kind: "polyline", points: [[20, 160], [90, 30], [280, 120]],
              progress: "--draw", roughness: 2, weight: 5, color: "navy",
              morph: { to: { points: [[20, 150], [100, 50], [280, 130]], roughness: 0 }, progress: "--draw" } },
          ],
          annotations: [{ id: "ring", kind: "circle", target: "trace", progress: "--draw", color: "maroon" }],
        },
      } },
      { id: "rest", group: "light", el: h("section", { class: "slide" }, "Rest") },
    ] });
  });
  const svg = page.locator(".active svg").first();
  const trace = page.locator('[data-sketch="trace"] [data-canonical][d]');
  await trace.waitFor({ state: "attached" });
  assert.ok(await page.evaluate(() => CracktroDeck.deck().inspectGraph().outputs.includes("sketch")));
  const identity = await trace.elementHandle();
  await page.evaluate(() => CracktroDeck.deck().controlGraph("pause"));
  async function seek(ms) {
    await page.evaluate(ms => CracktroDeck.deck().controlGraph("seek", ms), ms);
    await page.waitForFunction(ms => CracktroDeck.deck().inspectGraph().time === ms / 1000, ms);
    return svg.screenshot();
  }
  const mid = await seek(500);
  assert.equal(await trace.getAttribute("d"), "M20 155L95 40L280 125");
  assert.equal(await page.locator('[data-sketch="frame"] [data-ink]').first().getAttribute("stroke"), "#166048");
  const end = await seek(1000);
  assert.ok(!end.equals(mid));
  assert.equal(await trace.getAttribute("d"), "M20 150L100 50L280 130");
  assert.equal(await page.locator('[data-sketch="trace"] [data-ink]').getAttribute("d"), await trace.getAttribute("d"));
  assert.ok((await seek(500)).equals(mid), "the same cue must render pixel-identically in reverse");
  assert.ok(await trace.evaluate((el, original) => el === original, identity));
  await seek(0);
  assert.ok((await seek(500)).equals(mid), "rewind and replay");
  await page.keyboard.press("Alt+ArrowRight");
  await page.locator(".active").filter({ hasText: "Rest" }).waitFor();
  assert.equal(await trace.count(), 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Alt+ArrowLeft");
  await page.locator('[data-sketch="trace"] [data-ink][d="M20 150L100 50L280 130"]').waitFor();
  assert.equal(await trace.count(), 1);
  const capture = await page.evaluate(() => CracktroDeck.deck().capture("study", { image: false }));
  assert.equal(capture.final, "still");
  assert.ok((await svg.screenshot()).equals(end));

  const audit = await page.evaluate(() => {
    const { scene, check, illustration } = CracktroSketch;
    const svg = document.querySelector(".active svg");
    const drawing = scene(svg, illustration("tank", { id: "ink", level: "--level", transform: "translate(40 30)" }));
    const frame = { values: { "--level": .5 } };
    drawing.render(frame);
    const { x, y } = drawing.anchor("ink.liquid", "surface");
    drawing.destroy();
    const label = CracktroDeck.s("text", { x: 50, y: 50, "font-size": 1 }, "too small");
    svg.append(label);
    const note = svg.querySelector("[data-annotation]").cloneNode(true);
    note.dataset.annotation = "other";
    svg.append(note);
    const warnings = check(svg, [{ id: "bad", seed: "--level", roughness: 3, ambient: true,
      role: "evidence", uncertainty: true }], frame);
    return { x, y, warnings };
  });
  assert.ok(Math.abs(audit.x - 90) < .01 && Math.abs(audit.y - 81) < .01);
  for (const flag of ["jitter", "roughness", "motion", "uncertainty", "screen pixels", "overlapping"])
    assert.ok(audit.warnings.some(w => w.includes(flag)), flag);
  const held = await page.evaluate(() => {
    const svg = document.querySelector(".active svg");
    const arrow = CracktroSketch.scene(svg, [{ id: "velocity", kind: "arrow", points: [[0, 0], [180, 0]],
      progress: .5, roughness: 0, morph: { progress: .5, to: { points: [[0, 0], [220, 0]] } } }]);
    arrow.render({});
    const [shaft, head] = svg.querySelectorAll('[data-sketch="velocity"] [data-ink]');
    const drawn = parseFloat(shaft.getAttribute("stroke-dasharray"));
    const headOpacity = head.getAttribute("opacity");
    const shapes = Array.from({ length: 1000 }, (_, i) => ({ id: `h${i}`, kind: "line",
      points: [[i % 100, i / 10], [i % 100 + 40, i / 10]] }));
    const batch = CracktroSketch.scene(svg, shapes);
    batch.render({});
    const count = svg.querySelectorAll("[data-sketch^=h] [data-ink]").length;
    const observer = new MutationObserver(() => {});
    observer.observe(svg, { subtree: true, attributes: true, childList: true });
    for (let revision = 1; revision <= 20; revision++) {
      batch.render({ revision });
      arrow.render({ revision });
    }
    const changes = observer.takeRecords().length;
    observer.disconnect();
    batch.destroy();
    arrow.destroy();
    return { count, changes, drawn, headOpacity };
  });
  assert.ok(held.drawn > 100 && held.drawn < 120 && held.headOpacity === "0", "draw the shaft before the arrowhead");
  assert.equal(held.count, 2000);
  assert.equal(held.changes, 0, "no repaint or geometry churn on unrelated revisions");
  assert.deepEqual(errors, []);
});

test("the sketch studies execute a revision, scrub model state and reverse a precision handoff", { timeout: 60000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.setDefaultTimeout(12000);
  await page.goto(`http://127.0.0.1:${server.address().port}/sketch/examples/index.html#architect`);
  const active = page.locator(".slide.active");
  await active.getByText("6 waiting", { exact: true }).waitFor();
  await active.getByRole("button", { name: "Try 3 workers" }).click();
  await active.getByText(/6 → 0 waiting · 2 → 6 resized/).waitFor();
  await page.keyboard.press("Alt+ArrowRight");
  const dial = active.getByRole("slider", { name: "Observation day" });
  await active.getByText("Day 11", { exact: true }).waitFor();
  await dial.press("Home");
  await active.getByText("Day 1", { exact: true }).waitFor();
  await dial.press("End");
  await active.getByText("Day 11", { exact: true }).waitFor();
  const specimen = active.locator(".specimen");
  await specimen.locator('[data-ink="fill"][clip-path]').first().waitFor();
  const clip = await specimen.boundingBox();
  const hatched = await page.screenshot({ clip });
  const bare = await page.screenshot({ clip, style: '.specimen [data-ink="fill"][clip-path] { visibility: hidden }' });
  assert.ok(!hatched.equals(bare), "translated petal hatching must be visible");
  await dial.blur();
  await page.keyboard.press("Alt+ArrowRight");
  const arch = active.locator('[data-sketch="arch"] [data-canonical][d]');
  await arch.waitFor({ state: "attached" });
  const rough = await arch.getAttribute("d");
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await active.getByText("h(2) = 3 m", { exact: true }).waitFor();
  await active.locator('[data-sketch="arch"] [data-ink][stroke-width="7"]').waitFor();
  assert.notEqual(await arch.getAttribute("d"), rough);
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await active.locator('[data-sketch="arch"] [data-ink][stroke-width="9"]').waitFor();
  assert.equal(await arch.getAttribute("d"), rough);
  await page.keyboard.press("Alt+ArrowRight");
  await active.locator(".machine[data-rendered]").waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await active.locator('.construction[d][opacity="0.56"]').waitFor();
  await active.locator('[data-annotation="shaft"] text').waitFor();
  assert.equal((await active.locator(".construction").getAttribute("d")).match(/M/g).length, 5);
  assert.deepEqual(errors, []);
});
