// Real-browser checks for micro-simulators: Web Workers spawned from sim.js, slide lifecycle integration, rapid
// navigation, cleanup after leaving a slide, and main-thread responsiveness while heavy simulators run.
// Needs Chrome or Chromium (CHROME_PATH or a standard install); skipped otherwise.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";

const file = (/** @type {string} */ p) => readFileSync(new URL(p, import.meta.url), "utf8");
const FILES = new Map([
  ["/runtime.js", file("./runtime.js")],
  ["/spatial.js", file("./spatial.js")],
  ["/sim.js", file("./sim.js")],
  ["/pipeline.js", file("./pipeline.js")],
  ["/knobs.js", file("./knobs.js")],
  ["/deck/feature-simulation.js", file("../starter/deck/feature-simulation.js")],
  ["/sim/example.js", file("../sim/example.js")],
  ["/sim/handshake.js", file("../sim/handshake.js")],
  ["/sim/monte-carlo.js", file("../sim/monte-carlo.js")],
  ["/sim/capacity.js", file("../sim/capacity.js")],
  ["/sim/sky.js", file("../sim/sky.js")],
]);
const HTML = `<!doctype html><meta charset="utf-8"><div id="cracktro-loader">Loading</div>
<script type="module">
window.errors = []; addEventListener("error", e => errors.push(e.message));
window.slideEvents = []; addEventListener("cracktro:slide", e => slideEvents.push(e.detail));
// Count real workers: every one created must be terminated once its slide is left.
window.workers = { created: 0, terminated: 0 };
const W = Worker, terminate = W.prototype.terminate;
window.Worker = class extends W { constructor(...a) { super(...a); workers.created++; } };
W.prototype.terminate = function () { workers.terminated++; return terminate.call(this); };
</script>
<script type="module" src="/runtime.js"></script><script type="module" src="/sim.js"></script><script type="module" src="/sim/example.js"></script>
<script type="module">
CracktroDeck.slide({ id: "simulator-parent", build: ({ h }) => ({
  group: "features", key: "simulators", el: h("section", { class: "slide" }, h("h1", {}, "Simulators")),
}) });
</script>
<script type="module" src="/deck/feature-simulation.js"></script>
<script type="module">
CracktroDeck.slide({ id: "start", build: ({ h }) => ({ group: "dark", el: h("section", { class: "slide" }, h("h1", {}, "Start")) }) });
CracktroDeck.create({ width: 1600, height: 900,
  kit: ({ h, reveal }) => ({ em: text => h("em", {}, text), steps: reveal, entryGraph: () => undefined }),
  sound: { muted: true, cut() {}, techno() {}, slide() {}, touch() {}, step() {}, toggle: () => true, ui() {} } });
</script>`;

const chrome = findChrome();
test("simulators run in workers, follow the slide lifecycle and leave nothing running", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 120000,
}, async t => {
  const server = createServer((req, res) => {
    const body = FILES.get(new URL(req.url, "http://localhost").pathname);
    res.setHeader("Content-Type", body ? "text/javascript" : "text/html");
    // Workers start only from same-origin files: a blob:, data: or inline worker would be blocked here.
    if (!body) res.setHeader("Content-Security-Policy", "worker-src 'self'");
    res.end(body ?? HTML);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", () => done(undefined)));
  const browser = launch(/** @type {string} */ (chrome), []);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/` });
    await loaded;
    const evaluate = async (/** @type {Function} */ fn, /** @type {any} */ arg) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", {
        expression: `(${fn})(${JSON.stringify(arg) ?? ""})`, awaitPromise: true, returnByValue: true,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    // Navigate by id and wait until that slide's simulators are all in `status` (or none remain).
    const go = (/** @type {string} */ id) => evaluate(async (/** @type {string} */ id) => {
      const deck = CracktroDeck.deck();
      deck.go(deck.list().find((/** @type {any} */ s) => s.id === id).index);
    }, id);
    const until = async (/** @type {Function} */ fn, /** @type {any} */ arg, ms = 10000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await evaluate(fn, arg)) return;
        await new Promise(r => setTimeout(r, 25));
      }
      throw new Error(`timed out: ${fn}`);
    };
    const instances = (/** @type {string} */ slide) => evaluate((/** @type {string} */ slide) =>
      CracktroSim.diagnostics().instances.filter((/** @type {any} */ i) => i.slide === slide).map((/** @type {any} */ i) => i.status), slide);

    await evaluate(() => { if (!window.CracktroDeck?.deck()) throw new Error(`Runtime did not start: ${errors.join("; ")}`); });

    await t.test("entering a slide starts its simulator in a worker; slide steps call domain RPCs", async () => {
      await go("sim-work-queue");
      await until(() => CracktroSim.diagnostics().instances.some((/** @type {any} */ i) => i.slide === "sim-work-queue" && i.status === "RUNNING"));
      assert.equal(await evaluate(() => workers.created - workers.terminated), 1);
      // Pause periodic arrivals so only the two slide steps can add jobs.
      const before = await evaluate(async () => {
        const queue = CracktroSim.find("sim-work-queue/queue");
        await queue.pause();
        return queue.latest().state;
      });
      assert.deepEqual(before.stages.map(stage => stage.name), ["Build", "Test"]);
      for (const count of [8, 16]) {
        await evaluate(() => CracktroDeck.deck().step(1));
        await until(n => CracktroSim.find("sim-work-queue/queue").latest().state.arrived === n, before.arrived + count);
      }
      const loc = await evaluate(() => CracktroSim.diagnostics().instances[0].locator);
      assert.match(loc, /^sim-work-queue\/queue@step=\d+$/);
    });

    await t.test("starter steps resize preparation while review keeps its own capacity", async () => {
      await go("feature-simulation");
      await until(() => CracktroSim.find("feature-simulation/queue")?.status === "RUNNING");
      await until(() => !!document.querySelector(".ct-sim-knobs .crk-panel"));
      for (const count of [2, 4]) {
        await evaluate(() => CracktroDeck.deck().step(1));
        await until(n => CracktroSim.find("feature-simulation/queue")?.latest()?.state.stages[0].workers === n, count);
      }
      await until(() => Number(document.querySelector(".ct-sim-metric.hot strong").textContent) > 0);
      assert.equal(await evaluate(() => CracktroSim.find("feature-simulation/queue").latest().state.stages[1].workers), 1);
    });

    await t.test("slider-first comparison handles native keys and follows the slide lifecycle", async () => {
      await go("sim-capacity");
      await until(() => CracktroSim.find("sim-capacity/queue")?.status === "READY");
      await until(() => document.querySelector(".sim-capacity-results")?.hidden === false);
      const state = () => evaluate(() => ({
        slide: CracktroDeck.deck().list().find(s => s.index === CracktroDeck.deck().current()).id,
        value: document.querySelector(".sim-capacity-panel .cr-sim-slider-input").value,
        summary: document.querySelector(".sim-capacity-slot + [role=status]").textContent,
        meters: [...document.querySelectorAll(".sim-capacity-results meter")].map(m => m.value),
      }));
      assert.deepEqual(await state(), { slide: "sim-capacity", value: "3", summary: "Both schedules queue.", meters: [5, 1] });
      await evaluate(() => document.querySelector(".sim-capacity-panel .cr-sim-slider-input").focus());
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
      await until(() => document.querySelector(".sim-capacity-slot + [role=status]").textContent === "Only the fixed schedule queues.");
      assert.deepEqual(await state(), { slide: "sim-capacity", value: "4", summary: "Only the fixed schedule queues.", meters: [4, 0] });
      assert.deepEqual(await evaluate(async () => {
        const d = CracktroDeck.deck(), input = document.activeElement;
        const queue = CracktroSim.find("sim-capacity/queue"), snapshot = queue.latest();
        const visits = slideEvents.length, before = { ...workers };
        for (let i = 0; i < 8; i++) {
          await d.setLayout("spatial");
          await d.setLayout("grid");
        }
        return [input === document.activeElement, queue === CracktroSim.find("sim-capacity/queue"),
          JSON.stringify(snapshot) === JSON.stringify(queue.latest()), slideEvents.length - visits,
          workers.created - before.created, workers.terminated - before.terminated];
      }), [true, true, true, 0, 0, 0]);
      assert.equal((await state()).value, "4");
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "End", code: "End", windowsVirtualKeyCode: 35 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "End", code: "End", windowsVirtualKeyCode: 35 });
      await until(() => document.querySelector(".sim-capacity-slot + [role=status]").textContent === "Neither schedule queues.");
      assert.deepEqual(await state(), { slide: "sim-capacity", value: "12", summary: "Neither schedule queues.", meters: [0, 0] });

      for (const motion of ["no-preference", "reduce"]) {
        await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }] });
        await go("sim-capacity");
        await until(() => CracktroSim.find("sim-capacity/queue")?.status === "READY");
        await until(() => document.querySelector(".sim-capacity-results")?.hidden === false);
        await evaluate(() => {
          window.statusMutations = 0;
          const status = document.querySelector(".sim-capacity-slot + [role=status]");
          status.textContent = "Both schedules queue.";
          window.statusObserver = new MutationObserver(() => { window.statusMutations++; });
          window.statusObserver.observe(status, { childList: true, characterData: true, subtree: true });
        });
        const beforeStep = await evaluate(() => CracktroDeck.deck().state().steps);
        await evaluate(() => {
          const input = document.querySelector(".sim-capacity-panel .cr-sim-slider-input");
          input.value = "12";
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.value = "4";
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await until(() => document.querySelector(".sim-capacity-slot + [role=status]").textContent === "Only the fixed schedule queues.");
        await evaluate(() => new Promise(done => setTimeout(done, 300)));
        const observed = await evaluate(() => ({
          summary: document.querySelector(".sim-capacity-slot + [role=status]").textContent,
          mutations: window.statusMutations,
          step: CracktroDeck.deck().state().steps,
        }));
        assert.equal(observed.summary, "Only the fixed schedule queues.", `current result in ${motion} mode`);
        assert.equal(observed.step, beforeStep, `control did not consume a presenter step in ${motion} mode`);
        assert.ok(observed.mutations <= 1, `status changed without per-frame chatter in ${motion} mode: ${observed.mutations}`);
        await evaluate(() => window.statusObserver.disconnect());
      }
      await go("start");
      await until(() => !CracktroSim.find("sim-capacity/queue"));
    });

    await t.test("sky publishes inputs without ticking, resets and drops the panel on exit", async () => {
      await go("sim-sky");
      await until(() => document.querySelector(".sim-sky-view").style.getPropertyValue("--stars") === "0");
      await evaluate(() => document.querySelector('.sim-sky [aria-label="night"]').click());
      await until(() => document.querySelector(".sim-sky-view").style.getPropertyValue("--stars") === "0.4");
      assert.deepEqual(await evaluate(() => {
        const { inputs, state, position } = CracktroSim.find("sim-sky/sky").latest();
        return [inputs.night, state.stars, position.step];
      }), [true, 0.4, 0]);
      await evaluate(() => document.querySelector('.sim-sky [aria-label="reset"]').click());
      await until(() => document.querySelector(".sim-sky-view").style.getPropertyValue("--stars") === "0");
      await go("start");
      await until(() => !CracktroSim.find("sim-sky/sky") && !document.querySelector(".sim-sky .crk-panel") && workers.created === workers.terminated);
    });

    await t.test("an event-driven simulator advances only when the slide steps it", async () => {
      await go("sim-handshake");
      await until(() => CracktroSim.diagnostics().instances.some((/** @type {any} */ i) => i.slide === "sim-handshake"));
      assert.deepEqual(await instances("sim-work-queue"), [], "leaving the queue slide closed its simulator");
      await until(() => CracktroDeck.deck().current() && CracktroSim.find("sim-handshake/tcp")?.status === "READY");
      for (let i = 0; i < 3; i++) await evaluate(() => CracktroDeck.deck().step(1));
      await until(() => CracktroSim.find("sim-handshake/tcp")?.latest()?.state.client !== "CLOSED");
    });

    await t.test("three heavy simulators keep the main thread responsive", async () => {
      await go("sim-monte-carlo");
      // RUNNING is reported before the first batch finishes; measure steady-state activity, not startup.
      await until(() => ["a", "b", "c"].every(n => {
        const sim = CracktroSim.find(`sim-monte-carlo/${n}`);
        return sim?.status === "RUNNING" && sim.latest()?.state.samples > 0;
      }));
      assert.equal(await evaluate(() => workers.created - workers.terminated), 3);
      const bench = await evaluate(async () => {
        const gaps = /** @type {number[]} */ ([]), long = /** @type {number[]} */ ([]);
        const po = new PerformanceObserver(l => { for (const e of l.getEntries()) long.push(e.duration); });
        try { po.observe({ type: "longtask" }); } catch { /* unsupported */ }
        let last = performance.now();
        const end = last + 2000;
        await new Promise(done => {
          const frame = (/** @type {number} */ now) => { gaps.push(now - last); last = now; if (now < end) requestAnimationFrame(frame); else done(undefined); };
          requestAnimationFrame(frame);
        });
        po.disconnect();
        gaps.sort((a, b) => a - b);
        const sims = ["a", "b", "c"].map(n => CracktroSim.find(`sim-monte-carlo/${n}`));
        return {
          frames: gaps.length, p95: gaps[Math.floor(gaps.length * 0.95)], longest: long.length ? Math.max(...long) : 0,
          samples: sims.map(s => s?.latest()?.state.samples || 0),
          running: sims.every(s => s?.status === "RUNNING"),
        };
      });
      t.diagnostic(`responsiveness: ${JSON.stringify(bench)}`);
      assert.ok(bench.frames >= 60, `rAF kept running (${bench.frames} frames in 2s)`);
      assert.ok(bench.p95 < 50, `p95 frame gap ${bench.p95.toFixed(1)}ms`);
      assert.ok(bench.longest < 100, `no long main-thread task (${bench.longest}ms)`);
      assert.ok(bench.running, "all three simulators are still running");
    });

    await t.test("leaving the slide stops every simulator within the bounded cleanup period", async () => {
      await go("start");
      await until(() => workers.created === workers.terminated, undefined, 3000);
      assert.deepEqual(await instances("sim-monte-carlo"), []);
      const events = await evaluate(() => slideEvents.map((/** @type {any} */ e) => e.id));
      assert.deepEqual(events.slice(-1), ["start"]);
    });

    await t.test("rapid navigation never leaks a worker", async () => {
      await evaluate(async () => {
        const deck = CracktroDeck.deck(), idx = (/** @type {string} */ id) => deck.list().find((/** @type {any} */ s) => s.id === id).index;
        for (let i = 0; i < 12; i++) {
          deck.go(idx(i % 2 ? "sim-monte-carlo" : "sim-work-queue"));
          await new Promise(r => setTimeout(r, i * 7));
        }
        deck.go(idx("start"));
      });
      await until(() => workers.created === workers.terminated && CracktroSim.diagnostics().instances.length === 0, undefined, 5000);
      assert.deepEqual(await evaluate(() => errors), []);
    });
  } finally {
    await browser.close();
    server.close();
  }
});
