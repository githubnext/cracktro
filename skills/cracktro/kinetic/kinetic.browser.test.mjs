// Real-browser checks of engine/kinetic.js on the demo deck (kinetic/examples): every scene steps to its last beat without
// errors; rapid presses land on the same frame as a settled seek; backward navigation, replay and cancellation leave
// no running animation or ghost; leaving a slide stops everything; reduced motion runs no animation at all; panels stay
// inside the stage on a narrow portrait viewport; and stepping stays within a small animation and script budget.
// Needs Chrome or Chromium.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { findChrome, launch, serve } from "../perf/perf.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const IDS = ["kinetic-workflow-yaml", "kinetic-markdown-to-lock", "kinetic-compiler-walkthrough", "kinetic-agent-execution", "kinetic-safe-outputs"];
const chrome = findChrome();

async function open(width, height, query = "") {
  const server = await serve(ROOT);
  const browser = launch(/** @type {string} */ (chrome), []);
  const close = async () => { await browser.close(); server.close(); };
  try {
    return await attach(browser, server, width, height, query, close);
  } catch (e) {
    await close();
    throw e;
  }
}

async function attach(browser, server, width, height, query, close) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.errors = []; addEventListener("error", e => errors.push(e.message)); addEventListener("unhandledrejection", e => errors.push(String(e.reason)));` });
  const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
  await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/kinetic/examples/index.html${query}` });
  await loaded;
  const evaluate = async (/** @type {string} */ expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  // Calls a constant function with data passed as CDP arguments, so no code is built from values.
  const { result: { objectId } } = await send("Runtime.evaluate", { expression: "globalThis" });
  const call = async (/** @type {string} */ functionDeclaration, /** @type {any[]} */ ...args) => {
    const { result, exceptionDetails } = await send("Runtime.callFunctionOn", { functionDeclaration, objectId, arguments: args.map(value => ({ value })), awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  await evaluate(`(async () => { await CracktroDeck.deck().whenSettled({ timeout: 20000 }); })()`);
  await evaluate(`window.K = {
    deck: () => CracktroDeck.deck(),
    go: async id => { const d = K.deck(); d.go(d.list().find(s => s.id === id).index, { restart: true }); await d.whenSettled({ timeout: 20000 }); },
    sc: () => { const d = K.deck(); return d.slides[d.current()].kinetic; },
    running: () => document.getAnimations().filter(a => a.playState === "running" && a.effect?.target?.closest?.(".kn")).length,
    leftovers: () => document.querySelectorAll(".kn-ghost, .kn-packet").length,
    // Everything a beat settles to: panel boxes, visible lines with their state, nodes, links and the note.
    frame: () => { const s = K.sc().el; const r = s.getBoundingClientRect(); const box = e => { const b = e.getBoundingClientRect(); return [b.left - r.left, b.top - r.top, b.width, b.height].map(Math.round).join(","); };
      return JSON.stringify({
        panels: [...s.querySelectorAll(".kn-panel:not(.kn-off)")].map(p => [p.dataset.panel, box(p)]),
        lines: [...s.querySelectorAll(".kn-l:not(.kn-hide):not(.kn-ghost)")].map(l => [l.dataset.key, l.className, l.textContent, l.getAnimations().length ? "anim" : "", getComputedStyle(l).opacity, getComputedStyle(l).transform]),
        nodes: [...s.querySelectorAll(".kn-node")].map(n => [n.dataset.node, n.className, getComputedStyle(n).opacity]),
        wires: s.querySelectorAll(".kn-links .kn-wire").length,
        note: s.querySelector(".kn-note").className + "|" + s.querySelector(".kn-note").textContent,
      }); },
  };`);
  return { evaluate, call, close };
}

test("kinetic retains line identity but retokenizes unchanged lines after a multiline edit", { skip: !chrome && "no Chrome/Chromium found" }, async () => {
  const { call, close } = await open(1600, 900);
  try {
    const result = await call(`async () => {
      const scene = CracktroKinetic.scene({
        panels: { source: CracktroKinetic.code({ language: "lean4", src: ["-- header", "def x := 2"] }) },
        beats: [{}, { source: { src: ["/- header", "def x := 2"] } }],
      });
      scene.mount(document.body);
      const types = [], keys = [];
      for (const i of [0, 1, 0]) {
        scene.seek(i);
        await K.deck().whenSettled();
        const line = scene.el.querySelector('[data-line="2"]');
        keys.push(line.dataset.key);
        types.push(line.querySelector("[data-cr-token]").dataset.crToken);
      }
      return { types, keys };
    }`);
    assert.equal(new Set(result.keys).size, 1);
    assert.deepEqual(result.types, ["keyword.lean", "comment.lean", "keyword.lean"]);
  } finally { await close(); }
});

test("kinetic demo scenes step, interrupt, rewind, replay and clean up", { skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 180000 }, async () => {
  const { evaluate, call, close } = await open(1600, 900);
  try {
    for (const id of IDS) {
      await call(`id => K.go(id)`, id);
      const count = await evaluate(`K.sc().count`);
      assert.ok(count >= 3, `${id} has beats`);
      // Step through with settling: every beat ends with no running animation and no ghost or packet left.
      for (let i = 1; i < count; i++) {
        await evaluate(`(async () => { K.deck().step(1); await K.deck().whenSettled({ timeout: 20000 }); })()`);
        assert.equal(await evaluate(`K.sc().beat`), i, `${id} beat ${i}`);
        assert.equal(await evaluate(`K.running()`), 0, `${id} beat ${i} settles`);
        assert.equal(await evaluate(`K.leftovers()`), 0, `${id} beat ${i} leaves no ghost`);
      }
      const settled = await evaluate(`K.frame()`);
      // Interruption: rapid presses through every beat cancel in-flight work and land on the same frame.
      await evaluate(`(async () => { K.sc().seek(0); for (let i = 1; i < K.sc().count; i++) { K.deck().step(1); await new Promise(r => setTimeout(r, 30)); } await K.deck().whenSettled({ timeout: 20000 }); })()`);
      assert.equal(await evaluate(`K.frame()`), settled, `${id}: rapid presses end on the settled frame`);
      // Seeking mid-transition is deterministic: the same t gives the same frame twice.
      const mid = await evaluate(`(() => { K.sc().seek(K.sc().count - 1, 200); const a = K.frame(); K.sc().seek(K.sc().count - 1, 200); const b = K.frame(); K.sc().cancel(); return a === b; })()`);
      assert.ok(mid, `${id}: seek is deterministic`);
      assert.equal(await evaluate(`K.leftovers()`), 0, `${id}: cancel removes ghosts`);
      // Backward: one step back then forward again returns to the settled frame.
      await evaluate(`(async () => { K.sc().seek(K.sc().count - 1); K.deck().step(-1); await K.deck().whenSettled({ timeout: 20000 }); K.deck().step(1); await K.deck().whenSettled({ timeout: 20000 }); })()`);
      assert.equal(await evaluate(`K.frame()`), settled, `${id}: back then forward`);
      // Replay restarts from the first beat.
      await evaluate(`(async () => { K.sc().replay(); await K.deck().whenSettled({ timeout: 20000 }); })()`);
      assert.equal(await evaluate(`K.sc().beat`), 0, `${id}: replay starts at beat 0`);
      assert.equal(await evaluate(`K.running()`), 0);
    }
    // Entering backwards shows the last beat at once.
    await call(`async id => { const d = K.deck(); d.go(d.list().find(s => s.id === id).index); await d.whenSettled({ timeout: 20000 }); d.prev(); await d.whenSettled({ timeout: 20000 }); }`, IDS[1]);
    assert.equal(await evaluate(`K.sc().beat`), await evaluate(`K.sc().count - 1`), "entering backwards lands on the last beat");
    // Leaving mid-animation stops everything on the old slide.
    await evaluate(`(async () => { K.sc().replay(); K.deck().step(1); window.left = K.sc(); K.deck().next(); await K.deck().whenSettled({ timeout: 20000 }); })()`);
    assert.equal(await evaluate(`left.el.getAnimations({ subtree: true }).length`), 0, "no animation leaks past leave");
    assert.equal(await evaluate(`left.el.querySelectorAll(".kn-ghost, .kn-packet").length`), 0);
    // Performance: a beat transition creates a bounded number of animations and little script time.
    await call(`id => K.go(id)`, IDS[2]);
    const perf = await evaluate(`(() => { const sc = K.sc(); let worst = 0, most = 0; for (let i = 1; i < sc.count; i++) { const t = performance.now(); const p = sc.go(i); worst = Math.max(worst, performance.now() - t); most = Math.max(most, p.anims.length); sc.cancel(); } return { worst, most }; })()`);
    assert.ok(perf.most <= 120, `animations per beat ${perf.most}`);
    assert.ok(perf.worst < 60, `beat apply took ${perf.worst.toFixed(1)}ms`);
    assert.deepEqual(await evaluate(`errors`), []);
  } finally {
    await close();
  }
});

test("kinetic scenes run no animation under reduced motion and fit a narrow portrait viewport", { skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 120000 }, async () => {
  const { evaluate, call, close } = await open(390, 844, "?motion=off");
  try {
    for (const id of IDS) {
      await call(`id => K.go(id)`, id);
      const count = await evaluate(`K.sc().count`);
      for (let i = 0; i < count; i++) {
        if (i) await evaluate(`(async () => { K.deck().step(1); await K.deck().whenSettled({ timeout: 20000 }); })()`);
        assert.equal(await evaluate(`K.sc().playback ? K.sc().playback.anims.length : 0`), 0, `${id} beat ${i}: reduced motion animates nothing`);
        const out = await evaluate(`(() => { const s = K.sc().el, r = s.getBoundingClientRect(); return [...s.querySelectorAll(".kn-panel:not(.kn-off)")].filter(p => { const b = p.getBoundingClientRect(); return b.left < r.left - 1 || b.top < r.top - 1 || b.right > r.right + 1 || b.bottom > r.bottom + 1 || b.width < 40 || b.height < 40; }).map(p => p.dataset.panel); })()`);
        assert.deepEqual(out, [], `${id} beat ${i}: panels inside the stage`);
      }
      assert.equal(await evaluate(`K.leftovers()`), 0);
    }
    assert.deepEqual(await evaluate(`errors`), []);
  } finally {
    await close();
  }
});
