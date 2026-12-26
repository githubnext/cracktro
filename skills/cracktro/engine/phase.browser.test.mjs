import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("phase lab: keyboard placement, synchronized scrubbing, worker cancellation, GPU lifecycle and export", {
  timeout: 90000,
}, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const errors = [];
  let jobs = 0;
  page.on("worker", worker => { if (worker.url().endsWith("/phase-worker.js")) jobs++; });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  t.after(() => { if (errors.length) t.diagnostic(errors.join("\n")); });
  page.setDefaultTimeout(15000);
  // Leave model metadata available but make even a startup solve on the UI thread fail.
  await page.route("**/dynamics/examples/deck.js", async route => {
    await page.waitForFunction(() => window.CracktroDynamics?.playback !== undefined);
    await page.evaluate(() => {
      for (const model of Object.values(CracktroDynamics.models)) {
        model[model.kind === "continuous" ? "rate" : "next"] = () => { throw new Error("Main-thread simulation"); };
      }
    });
    await route.continue();
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/dynamics/examples/index.html`);
  const lab = page.locator(".active .lab");
  const wait = text => lab.locator("footer span").filter({ hasText: new RegExp(`^t = ${text}$`) }).waitFor();
  await wait(11);
  assert.ok(jobs > 0, "first chapter loads its simulation in a Web Worker");
  const chart = lab.locator(".plot");
  const original = await chart.screenshot();
  await lab.getByRole("button", { name: "Start" }).click();
  await wait(0);
  await lab.getByRole("button", { name: "End" }).click();
  await wait(11);
  await chart.press("ArrowLeft");
  await page.waitForFunction(() => CracktroDeck.deck().inspectGraph()?.signals?.["--initial-theta"] === 1.75);
  await lab.getByRole("button", { name: "Reset" }).click();
  await wait(0);
  await lab.getByRole("slider", { name: "Inspect" }).press("End");
  await wait(11);
  assert.deepEqual(await chart.screenshot(), original, "reset and returning to the same instant reproduce the canvas");
  await lab.getByRole("slider", { name: "Inspect" }).press("Home");
  await wait(0);
  const capture = await page.evaluate(() => CracktroDeck.deck().capture("state", { image: false }));
  assert.equal(capture.final, "still");
  assert.match(capture.text, /t = 11\b/);
  const result = await page.evaluate(async () => {
    const D = CracktroDynamics;
    const controller = new AbortController();
    const progress = [];
    const job = { op: "sweep", model: "logisticMap", options: { parameter: "r", values: D.axis([2.9, 3.8], 900), steps: 1000 } };
    const status = await D.compute(job, { signal: controller.signal, progress: p => {
      progress.push(p);
      controller.abort();
    } }).then(() => "completed", error => error.name);
    const previews = [];
    const portrait = await D.compute({ op: "portrait", model: "damped", options: { bounds: [[-2, 2], [-2, 2]], size: 16 } },
      { progress: (_, preview) => previews.push(preview.glyphs.length) });
    const run = await D.compute({ op: "run", model: "harmonic", options: { steps: 700 } });
    const replay = await D.compute({ op: "branch", model: "harmonic", options: { trace: run, step: 300 } });
    const section = await D.compute({ op: "observations", model: "section", args: [run] });
    const bad = await D.compute({ op: "run", model: "../deck.js" }).then(() => "", e => e.message);
    const sim = CracktroSim.create(D.simulator("review", { seed: 22 }));
    try {
      await sim.ready;
      await sim.step(40);
      const state = await sim.commands.SetParameter({ name: "capacity", value: 14 });
      return { status, progress, previews, size: portrait.glyphs.length, crossings: section.crossings.length,
        original: run.samples.at(-1), replay: replay.samples.at(-1), bad, state };
    } finally { sim.close(); }
  });
  assert.equal(result.status, "AbortError");
  assert.equal(result.progress.length, 1);
  assert.ok(result.progress[0] > 0 && result.progress[0] < 1);
  assert.deepEqual(result.previews, [64]);
  assert.equal(result.size, 256);
  assert.equal(result.crossings, 1);
  assert.deepEqual(result.replay, result.original);
  assert.match(result.bad, /Unknown/);
  assert.equal(result.state.time, 2);
  assert.equal(result.state.parameters.find(p => p.name === "capacity").value, 14);
  const cold = await page.evaluate(() => CracktroDeck.deck().capture("chaos", { image: false }));
  assert.equal(cold.final, "still");
  assert.match(cold.text, /t = 26\b/);
  assert.equal(await page.locator(".spatial canvas").count(), 0);
  await lab.getByRole("button", { name: "Reset" }).focus();
  for (const [i, time] of [12, 20, 20, 16, 20, 24, 90, 16, 26, 60, 60].entries()) {
    await page.keyboard.press("Alt+ArrowRight");
    await lab.locator("header").filter({ hasText: `${String(i + 2).padStart(2, "0")} / 12` }).waitFor();
    await wait(time);
    assert.ok(await lab.evaluate(el => {
      const bottom = el.querySelector("footer").getBoundingClientRect().top;
      return [...el.querySelector("main").children].every(node => node.getBoundingClientRect().bottom <= bottom);
    }), `no overlay on chapter ${i + 2}`);
    assert.equal(await lab.getByRole("slider").count(), 2);
    if (time === 26) {
      const surface = lab.locator(".spatial[data-rendered] canvas");
      await surface.waitFor();
      const count = jobs;
      const oblique = await surface.screenshot();
      assert.ok(await page.evaluate(() => CracktroDeck.deck().inspectGraph().outputs.includes("scene3D")));
      const camera = lab.getByRole("slider", { name: "Camera depth" });
      await camera.press("Home");
      await page.waitForFunction(() => CracktroDeck.deck().inspectGraph().signals["--cameraProjection"] === 0);
      assert.notDeepEqual(await surface.screenshot(), oblique, "Cracktro3D projects the worker paths onto the plane");
      await camera.press("End");
      await page.waitForFunction(() => CracktroDeck.deck().inspectGraph().signals["--cameraProjection"] === 1);
      assert.deepEqual(await surface.screenshot(), oblique);
      const scrub = lab.getByRole("slider", { name: "Inspect" });
      await scrub.press("Home");
      await wait(0);
      assert.notDeepEqual(await surface.screenshot(), oblique);
      await scrub.press("End");
      await wait(26);
      assert.deepEqual(await surface.screenshot(), oblique);
      assert.equal(jobs, count, "camera changes and scrubbing reuse the computed orbits");
      await lab.getByRole("button", { name: "Reset" }).focus();
    }
    if (i === 9) assert.match(await lab.locator(".read").innerText(), /n = 24/);
  }
  assert.equal(await page.locator(".spatial canvas").count(), 0);
  assert.match(await lab.locator(".read").innerText(), /11\.57/);
  await lab.getByRole("slider", { name: "New capacity" }).press("Home");
  await lab.locator(".read strong").filter({ hasText: "88.52" }).waitFor();
  await lab.getByRole("button", { name: "Reset" }).focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await lab.locator(".read strong").filter({ hasText: "n = 24" }).waitFor();
  await page.waitForFunction(() => {
    const v = CracktroDeck.deck().inspectGraph()?.signals;
    return v?.["--sampleIndex"] === 300 && v["--analysisProgress"] === 1;
  });
  const still = await page.evaluate(() => CracktroDeck.deck().capture("uncertainty", { image: false }));
  assert.match(still.text, /n = 24[^]*t = 60/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`http://127.0.0.1:${server.address().port}/dynamics/examples/index.html?motion=1#state`);
  await page.waitForFunction(() => CracktroDeck.deck().inspectGraph()?.signals?.["--progress"] > 0);
  await lab.getByRole("button", { name: "Pause" }).click();
  await page.waitForFunction(() => {
    const g = CracktroDeck.deck().inspectGraph();
    return g.paused && !g.pending;
  });
  const paused = await page.evaluate(() => CracktroDeck.deck().inspectGraph().signals["--sampleIndex"]);
  await lab.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(i => CracktroDeck.deck().inspectGraph().signals["--sampleIndex"] > i, paused);
  assert.deepEqual(errors, []);
  await page.close();
});
