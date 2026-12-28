// Real-browser check that the explorer UI paints and responds when requestAnimationFrame never fires, as in a hidden
// document, an embedded panel or a background tab. Needs Chrome or Chromium (CHROME_PATH or a standard install).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";

const file = (/** @type {string} */ p) => readFileSync(new URL(p, import.meta.url), "utf8");
const FILES = new Map([
  ["/sim.js", file("../engine/sim.js")],
  ["/uas.js", file("../engine/uas.js")],
  ["/uas-explorer.js", file("../engine/uas-explorer.js")],
  ["/uas-modules.js", file("../engine/uas-modules.js")],
  ["/fan.jsonl", file("./recordings/synthetic-fan-out.jsonl")],
]);
const HTML = `<!doctype html><meta charset="utf-8"><div id="host" style="width:1400px;height:800px"></div>
<script type="module">window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};</script>
<script type="module" src="/sim.js"></script><script type="module" src="/uas.js"></script><script type="module" src="/uas-explorer.js"></script><script type="module" src="/uas-modules.js"></script>`;

const chrome = findChrome();
test("the explorer paints without animation frames, hides configured controls, opens details on demand, goes full screen, and a slide restores its captured link", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 60000,
}, async () => {
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const body = FILES.get(path);
    res.setHeader("Content-Type", body ? (path.endsWith(".js") ? "text/javascript" : "text/plain") : "text/html");
    res.end(body ?? HTML);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", () => done(undefined)));
  const browser = launch(/** @type {string} */ (chrome), []);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/` });
    await loaded;
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        const X = CracktroUASExplorer, wait = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 30)); return f(); };
        const text = await (await fetch("/fan.jsonl")).text();
        const x = X.create(document.getElementById("host"), { engine: X.localEngine(CracktroUAS, [{ name: "fan", text }], { clock: "manual" }) });
        await x.ready;
        const q = s => document.querySelector(s);
        const painted = await wait(() => q('[data-pane="0"] svg'));
        q('[data-mode="economics"]').click();
        const switched = await wait(() => q('[data-pane="0"]').dataset.mod === "economics");
        const visible = n => n.getClientRects().length > 0, shown = sel => visible(q(sel));
        x.ui.controls({ toolbar: false, modes: true, transport: false, inspector: false, tracks: false });
        const hidden = { modes: shown('[data-group="modes"]'), link: shown('[data-act="link"]'), search: shown('[data-ctl="text"]'), bar: shown(".uasx-bar"), transport: shown(".uasx-transport"), side: shown(".uasx-side"), sep: [...document.querySelectorAll(".uasx-sep")].some(visible) };
        x.ui.controls({ zoom: false, tracks: false, link: false });
        const bar = q(".uasx-bar"), last = [...bar.children].filter(n => visible(n) || [...n.children].some(visible)).pop();
        hidden.trailingSep = !!last && last.classList.contains("uasx-sep");
        x.ui.controls(null);
        const restoredControls = shown('[data-act="link"]') && shown(".uasx-transport") && shown('[data-act="fullscreen"]');
        // The details panel opens on demand, so the graph owns the board until something is selected.
        const side = { idle: shown(".uasx-side") };
        await x.explorer.select(q("[data-ref]").dataset.ref);
        side.selected = await wait(() => shown(".uasx-side"));
        q('[data-act="close-side"]').click();
        side.closed = await wait(() => !shown(".uasx-side")) && !x.explorer.state.sel;
        q('[data-act="fullscreen"]').click();
        const box = r => { const b = r.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round).join(); };
        const fs = { on: x.ui.isFullscreen, covers: box(q(".uasx-fs")) === [0, 0, innerWidth, innerHeight].join(), inside: !!q(".uasx-fs > #host"), pressed: q('[data-act="fullscreen"]').getAttribute("aria-pressed") };
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        fs.off = !x.ui.isFullscreen && !q(".uasx-fs") && q("#host").parentElement === document.body;
        await x.close();
        const cleared = !q("#host").hasChildNodes();
        // The deck strips &uas= from the hash before a lazily loaded explorer enters; \`link\` carries it instead.
        const s = X.slide({ sources: ["/fan.jsonl"], embed: true, link: "st:2", story: [{ mode: "branches" }, { mode: "models" }, { mode: "economics" }] });
        document.body.appendChild(s.el);
        s.enter();
        const restored = await wait(() => s.explorer.index === 2 && s.explorer.state.mode === "economics");
        s.leave(); s.enter();
        const once = s.explorer.index;
        s.leave();
        return { painted: !!painted, switched: !!switched, hidden, restoredControls, side, fs, cleared, restored: !!restored, once };
      })()`,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    assert.deepEqual(result.value, {
      painted: true, switched: true, cleared: true, restored: true, once: 2, restoredControls: true,
      side: { idle: false, selected: true, closed: true },
      fs: { on: true, covers: true, inside: true, pressed: "true", off: true },
      hidden: { modes: true, link: false, search: false, bar: true, transport: false, side: false, sep: false, trailingSep: false },
    });
  } finally {
    await browser.close();
    server.close();
  }
});
