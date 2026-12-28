import assert from "node:assert/strict";
import { test } from "node:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAxePath } from "../a11y/axe-path.mjs";
import { serve } from "../perf/perf.mjs";
import { loadPlaywright, launchBrowser } from "../verify/shoot.mjs";
import studies from "./examples/studies.mjs";

async function open(t) {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { t.skip(error.message); return; }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, { ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: "no-preference" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  t.after(() => { if (errors.length) t.diagnostic(errors.join("\n")); });
  return { page, errors, root: `http://127.0.0.1:${server.address().port}` };
}

test("laboratory: real layout workers, sampled motion, accessible stills and pixel replay", { timeout: 120000 }, async t => {
  const session = await open(t);
  if (!session) return;
  const { page, errors, root } = session;
  let jobs = 0;
  page.on("worker", worker => { if (worker.url().endsWith("/viz-worker.js")) jobs++; });
  async function holdNextLayout() {
    const { promise, resolve } = Promise.withResolvers();
    await page.route("**/engine/viz-worker.js", async route => {
      await promise;
      await route.continue();
    }, { times: 1 });
    return resolve;
  }
  const releaseFirst = await holdNextLayout();
  await page.goto(`${root}/visualizations/examples/index.html`);
  const slide = page.locator(".active.lab"), viewport = slide.locator(".lab-view");
  const chart = slide.locator(".lab-chart svg[role=img]");
  const settle = () => page.evaluate(() => CracktroDeck.deck().whenSettled());
  const step = async direction => {
    assert.ok(await page.evaluate(dir => CracktroDeck.deck().step(dir), direction));
    await settle();
  };
  const status = slide.getByText("Computing layout", { exact: true });
  try {
    await slide.locator('.lab-chart[aria-busy="true"] svg').waitFor();
    assert.ok(await status.isVisible(), "a pending first worker shows a status over its empty SVG");
  } finally {
    releaseFirst();
  }
  await chart.locator("[data-viz-id]").first().waitFor();
  await settle();
  assert.ok(!await status.isVisible());
  assert.ok(await page.evaluate(() => !window.CracktroFlow && CracktroDeck.deck().inspectGraph().outputs.includes("viz")));
  const initial = await chart.locator("polygon").first().elementHandle();
  await page.evaluate(() => {
    const d = CracktroDeck.deck();
    d.controlGraph("pause");
    d.controlGraph("seek", 0);
    d.step(1);
  });
  await page.waitForFunction(() => CracktroDeck.deck().inspectGraph().clocks.step === 1);
  await page.evaluate(() => CracktroDeck.deck().controlGraph("seek", 240));
  await page.waitForFunction(() => CracktroDeck.deck().inspectGraph().signals["--reveal-1"] === .5);
  assert.ok(await initial.evaluate(node => node.isConnected), "shared ribbons keep the same DOM node");
  assert.equal(await chart.locator("polygon").first().getAttribute("opacity"), "0.24", "entering ribbon at half opacity");
  await page.evaluate(() => CracktroDeck.deck().controlGraph("resume"));
  await settle();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const title of ["Split", "Chord", "Split"]) {
    await slide.getByRole("button", { name: title, exact: true }).click();
    await settle();
    assert.equal(await slide.locator("[aria-pressed=true]").innerText(), title);
  }
  await assert.rejects(page.evaluate(() => CracktroViz.compute("plot", { data: [] })), /plot: .*rows/);
  const axe = resolveAxePath();
  if (axe) await page.addScriptTag({ path: axe });
  else t.diagnostic("axe-core unavailable; checking names, keyboard and geometry only");

  for (const study of studies) {
    const { engine, control: [,min,,,initialValue] } = study;
    await page.evaluate(id => CracktroDeck.deck().go(id, { restart: true }), engine);
    await settle();
    const views = study.views(initialValue);
    let before;
    for (const [i, view] of views.entries()) {
      if (i) await step(1);
      assert.equal(await slide.locator("h2").innerText(), view.result);
      assert.equal(await slide.locator("[aria-pressed=true]").innerText(), view.title);
      assert.ok((await chart.getAttribute("aria-label"))?.trim(), engine);
      if (engine === "multivariate") {
        const trace = slide.getByRole("checkbox", { name: "Trace pool C" });
        const points = chart.locator('circle[data-viz-group="C"]');
        assert.equal(await points.count(), i === 2 ? 6 : 3);
        const outlined = () => points.evaluateAll(nodes => nodes.every(n => getComputedStyle(n).stroke !== "none"));
        assert.ok(await outlined(), "the same pool is outlined after reordering or changing projection");
        if (i === 0) {
          await trace.press("Space");
          assert.ok(!await outlined());
          await trace.press("Space");
          assert.ok(await outlined());
        }
      }
      const issues = await viewport.evaluate(el => {
        const rect = el.getBoundingClientRect(), problems = [];
        const labels = [...el.querySelectorAll("svg text")].map(n => [n.textContent, n.getBoundingClientRect()]);
        for (const [index, [text, r]] of labels.entries()) {
          if (r.left < rect.left - 1 || r.top < rect.top - 1 || r.right > rect.right + 1 || r.bottom > rect.bottom + 1)
            problems.push(`clipped: ${text}`);
          for (const [other, q] of labels.slice(0, index))
            if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2)
              problems.push(`overlap: ${text} / ${other}`);
        }
        return problems;
      });
      assert.deepEqual(issues, [], `${engine}: ${view.title}`);
      if (axe) assert.deepEqual(await slide.evaluate(async el => {
        const report = await window.axe.run(el, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
        return report.violations.map(v => [v.id, v.nodes[0].failureSummary]);
      }), [], `${engine}: ${view.title}`);
      if (i === 2 && (engine === "field" || engine === "math")) {
        const spatial = slide.locator(".lab-spatial[data-rendered] canvas");
        await spatial.waitFor();
        assert.ok(await spatial.evaluate(canvas => {
          const gl = canvas.getContext("webgl2"), pixels = new Uint8Array(canvas.width * canvas.height * 4);
          gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          return pixels.some((v, i) => i % 4 === 3 && v > 0);
        }), `${engine}: nonempty 3D surface`);
      }
      if (process.env.VIZ_SHOTS) await page.screenshot({ path: join(process.env.VIZ_SHOTS, `${engine}-${i}.png`) });
      const image = await viewport.screenshot();
      if (before) assert.ok(!image.equals(before), `${engine}: distinct ${view.title} pixels`);
      before = image;
    }
    await step(-1);
    await step(1);
    assert.ok((await viewport.screenshot()).equals(before), `${engine}: same pixels after reverse and replay`);
    const slider = slide.getByRole("slider");
    if (engine === "dynamics") {
      const prior = await chart.getAttribute("aria-label");
      const release = await holdNextLayout();
      try {
        await slider.press("End");
        await slide.locator('.lab-chart[aria-busy="true"] svg').waitFor();
        assert.equal(await chart.getAttribute("aria-label"), prior);
        assert.ok(!await status.isVisible(), "a refresh keeps the previous chart visible");
        assert.equal(await slide.locator("h2").innerText(), `Sweep to ${await slider.inputValue()}`,
          "announce the requested parameter, not new equilibria before the worker responds");
      } finally {
        release();
      }
      await settle();
      assert.notEqual(await chart.getAttribute("aria-label"), prior);
    }
    await step(-1);
    const prior = jobs;
    await slider.press("End");
    await slider.press("Home");
    await settle();
    assert.ok(jobs > prior, `${engine}: slider change ran in a Web Worker`);
    assert.equal(await slider.inputValue(), String(min));
    assert.equal(await slide.locator("h2").innerText(), study.views(min)[1].result);
    const api = (await import(`../engine/viz-${engine}.js`)).default;
    const expected = api.layout(study.views(min)[1].config);
    assert.equal(await chart.getAttribute("aria-label"), expected.summary, `${engine}: newest worker result`);
    assert.deepEqual(await chart.locator("[data-viz-id]").evaluateAll(nodes => nodes.map(n => n.dataset.vizId)), expected.marks.map(m => m.id));
    const capture = await page.evaluate(async id => {
      const { text, final, image } = await CracktroDeck.deck().capture(id, id === "field" ?
        { width: 960, height: 540 } : { image: false });
      if (!image) return { text, final };
      const raster = new Image();
      raster.src = image;
      await raster.decode();
      const canvas = document.createElement("canvas");
      canvas.width = raster.width;
      canvas.height = raster.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(raster, 0, 0);
      // Count colored pixels in the flat chart and the 3D half, away from captions and controls.
      const areas = [72, 350].map(x => {
        const { data } = ctx.getImageData(x, 160, 240, 240);
        return data.reduce((count, v, i) => count + Number(i % 4 === 1 && v - data[i - 1] > 30), 0);
      });
      return { text, final, areas };
    }, engine);
    assert.equal(capture.final, "still", engine);
    assert.ok(capture.text.includes(study.views(min)[2].result), engine);
    if (engine === "field") assert.ok(capture.areas?.every(n => n > 100), `expected both exported views: ${capture.areas}`);
    assert.equal(await page.locator(".lab:not(.active) .lab-chart svg").count(), 0, "leave releases SVGs");
    assert.deepEqual(errors, []);
  }

  await page.evaluate(async () => {
    const c = new AbortController();
    const task = CracktroViz.compute("field", { values: [[1,2],[3,4]] }, { signal: c.signal });
    c.abort();
    try { await task; throw Error("expected abort"); }
    catch (error) { if (error.name !== "AbortError") throw error; }
    const d = CracktroDeck.deck();
    d.go("field", { restart: true });
    d.go("flow");
    await d.whenSettled();
  });
  assert.deepEqual(await page.evaluate(async () => {
    const host = document.createElement("div");
    const scenes = [10, 40, 60].map(x => ({
      width: 80, height: 60, summary: `Point at ${x}`, marks: [{ kind: "circle", id: "a", x, y: 10, r: 5 }],
    }));
    const view = CracktroViz.mount(host, { scenes, progress: "--split" });
    view.enter(1);
    const positions = [];
    for (const progress of [0, .5, 1, .75, .25]) {
      view.tick(0, { values: { "--split": progress } });
      await view.still();
      positions.push(Number(host.querySelector("circle").getAttribute("cx")));
    }
    view.leave();
    return [positions, host.childElementCount];
  }), [[10, 40, 60, 50, 25], 0]);
  assert.equal(await slide.locator("h2").innerText(), "50 shipped", "backward entry restores the final state and latest input");
  assert.match(await chart.getAttribute("aria-label"), /Chord/);
  await page.waitForFunction(() => !document.querySelector(".lab [aria-busy]"));
  assert.deepEqual(await page.evaluate(() => {
    const leaked = CracktroViz.engines.map(id => `Cracktro${id[0].toUpperCase()}${id.slice(1)}`).filter(name => name in window);
    const scripts = performance.getEntriesByType("resource").map(e => new URL(e.name).pathname)
      .filter(p => /\/engine\/(?:phase[^/]*|plot|viz-(?!worker)[^/]+)\.js$/.test(p));
    return { leaked, scripts };
  }), { leaked: [], scripts: [] });
  assert.deepEqual(await page.evaluate(async () => {
    const { transform } = CracktroViz;
    const [log, probe, root, value, shared] = await Promise.all([
      transform("plot", "scale", [{ kind: "log", domain: [1, 100], range: [0, 80], values: [10] }]),
      transform("field", "sample", [{ values: [[1, 2], [3, 4]] }, [.5, .5]]),
      transform("hierarchy", "partition", [{ root: { id: "repo" } }]),
      transform("multivariate", "invert", [{ domain: [0, 10] }, .5]),
      transform("sets", "intersection", [[{ id: "a", members: [1, 2] }, { id: "b", members: [2, 3] }]]),
    ]);
    return [log.positions, probe.value, root.focus, value, shared];
  }), [[40], 2.5, "repo", 5, [2]]);
  for (const method of ["constructor", "layout", "linear"])
    await assert.rejects(page.evaluate(m => CracktroViz.transform("plot", m, []), method), /Unknown visualization transform/);
  for (const name of ["plot", "sim", "phase", "phase-models", "phase-analysis", "phase-render", "phase-playback"])
    await page.addScriptTag({ type: "module", url: `/engine/${name}.js` });
  assert.deepEqual(await page.evaluate(async () => {
    const D = CracktroDynamics;
    D.models.damped.rate = () => { throw new Error("Main-thread model evaluation"); };
    const [trace, scene] = await Promise.all([
      D.compute({ op: "run", model: "damped", options: { steps: 3, dt: .1 } }),
      CracktroViz.compute("dynamics", { model: "oscillator", parameter: .2, steps: 3, dt: .1, seeds: [[1,0]] }),
    ]);
    return [D === CracktroDynamics, typeof D.playback, typeof D.layout, Object.keys(CracktroPlot),
      JSON.stringify(trace.samples.map(s => s.y)) === JSON.stringify(scene.trajectories[0].points)];
  }), [true, "function", "undefined", ["linear"], true]);
  await assert.rejects(page.evaluate(async () => {
    const worker = window.Worker;
    try {
      window.Worker = class { constructor() { throw new Error("Workers disabled"); } };
      await CracktroViz.compute("matrix", { values: [[1]] });
    } finally { window.Worker = worker; }
  }), /Workers disabled/);
  await page.waitForFunction(() => !document.querySelector(".lab [aria-busy]"));
  assert.equal(page.workers().filter(w => w.url().endsWith("/viz-worker.js")).length, 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addScriptTag({ type: "module", url: "/story/rank-extract.js" });
  const [flow] = await page.evaluate(() => CracktroRank.extract({ only: ["flow"] }));
  assert.deepEqual(flow.chartMotion, { total: 1, animated: 1 }, "sampled Viz steps pass the chart motion gate");
  assert.deepEqual(errors, []);
});

test("worker stories resume parked steps and capture all 64 states", { timeout: 45000 }, async t => {
  const session = await open(t);
  if (!session) return;
  const { page, errors, root } = session;
  await page.route(`${root}/steps`, route => route.fulfill({ contentType: "text/html",
    body: '<!doctype html><link rel="icon" href="/starter/favicon.svg"><body><script type="module" src="/engine/runtime.js"></script><script type="module" src="/engine/viz.js"></script>' }));
  await page.goto(`${root}/steps`);
  await page.evaluate(() => {
    const { create, h } = CracktroDeck;
    const story = (id, count) => {
      const host = h("div", { class: "chart", style: { height: "600px" } });
      const label = h("h1");
      const el = h("section", { class: `slide ${id}` }, label, host);
      const states = Array.from({ length: count }, (_, i) => ({ values: [[i === 63 ? -1 : i]] }));
      const hooks = CracktroViz.story("matrix", { el, host, states, onStep(i) { label.textContent = `Frame ${i}`; } });
      return { id, group: "demo", el, ...hooks };
    };
    const d = create({ sound: false, tours: { short: { slides: ["tour"] } },
      slides: [story("tour", 3), story("long", 64), {
        id: "loop", group: "demo", el: h("section", { class: "slide" }, "Loop"), onNext: () => true, still() {},
      }] });
    d.tour("short");
  });
  const settle = () => page.evaluate(() => CracktroDeck.deck().whenSettled());
  await settle();
  await t.test("B restores the last worker input and step without replaying entry", async () => {
    await page.evaluate(async () => {
      const d = CracktroDeck.deck();
      d.step(1);
      await CracktroViz.update(document.querySelector(".tour .chart"), [10, 20, 30].map(n => ({ values: [[n]] })));
    });
    await settle();
    const value = page.locator('.tour .chart [data-viz-group="value"]');
    assert.equal(await value.textContent(), "20");
    await page.evaluate(() => CracktroDeck.deck().go("loop"));
    assert.equal(await page.locator(".tour .chart svg").count(), 0);
    await page.keyboard.press("b");
    await settle();
    assert.equal(await page.locator(".active h1").textContent(), "Frame 1");
    assert.deepEqual(await value.allTextContents(), ["20"]);
    await page.evaluate(() => CracktroDeck.deck().step(1));
    await settle();
    assert.equal(await value.textContent(), "30");
  });
  for (const reducedMotion of ["no-preference", "reduce"]) await t.test(`final image (${reducedMotion})`, async () => {
    await page.emulateMedia({ reducedMotion });
    const result = await page.evaluate(async () => {
      const { final, text, image } = await CracktroDeck.deck().capture("long", { width: 480, height: 270 });
      if (!image) return { final, text };
      const raster = new Image();
      raster.src = image;
      await raster.decode();
      const canvas = document.createElement("canvas");
      canvas.width = raster.width;
      canvas.height = raster.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(raster, 0, 0);
      // Only the final matrix contains a negative (rust) cell.
      const { data } = ctx.getImageData(0, 0, raster.width, raster.height);
      const pixels = data.reduce((n, v, i) => n + Number(i % 4 === 0 && v === 146 && data[i + 1] === 54 && data[i + 2] === 0), 0);
      return { final, text, pixels };
    });
    assert.equal(result.final, "still");
    assert.match(result.text, /Frame 63/);
    assert.ok(result.pixels > 100, `missing last matrix: ${result.pixels} pixels`);
  });
  assert.equal(await page.evaluate(async () => (await CracktroDeck.deck().capture("loop", { image: false })).final),
    "indeterminate", "still() alone cannot certify endless steps");
  assert.deepEqual(errors, []);
});
