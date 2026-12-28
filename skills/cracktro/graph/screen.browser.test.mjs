// Real-browser check of a graph slide's window-sized screen layer: `screen: n` moves the viewer to the layer only
// from step n, moves in and out keep the graph where it is on screen, `screen: true` still opens fitted to the window, a
// `screen: n` viewer first built in the layer opens on the in-slide framing (its home), and a viewer resting on its home or fit re-fits on resize. Needs Chrome or Chromium.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";
import { msagl, Graph } from "./layout.mjs";

const file = (/** @type {string} */ p) => readFileSync(new URL(p, import.meta.url), "utf8");
const SMALL = { nodes: [{ id: "api" }, { id: "db" }, { id: "cache" }, { id: "queue" }], edges: [["api", "db"], ["api", "cache"], ["cache", "db"], ["api", "queue"]] };
const PRE = Graph.layoutSync(msagl(), SMALL, { direction: "LR" });
const FILES = new Map([["/runtime.js", file("../engine/runtime.js")], ["/graph.js", file("../engine/graph.js")]]);
const HTML = `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style>
<div id="r" style="position:absolute;left:0;top:0;width:300px;height:200px"></div>
<script type="module" src="/runtime.js"></script><script type="module" src="/graph.js"></script>`;

test("the tutorial graph owns full-screen navigation and returns to the same tour stop", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = mkdtempSync(join(tmpdir(), "cracktro-graph-")), dir = join(root, "talk");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync(process.execPath, [join(import.meta.dirname, "../scaffold.mjs"), "--root", root,
    "--dir", "talk", "--title", "Graph navigation"], { stdio: "pipe" });
  const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  for (const layout of ["grid", "spatial"]) await t.test(layout, async t => {
    const page = await browser.newPage({ viewport: { width: 886, height: 974 }, reducedMotion: "reduce", hasTouch: true });
    t.after(() => page.close());
    page.setDefaultTimeout(8000);
    const viewer = page.locator(".cg-screen .cg");
    const camera = page.locator(".cg-trace > g");
    const moved = old => camera.and(page.locator(`:not([transform="${old}"])`)).waitFor({ state: "attached" });
    const position = () => page.evaluate(() => [location.hash, CracktroDeck.deck().state().steps]);
    await page.goto(`${url}?layout=${layout}#feature-graph`);
    if (layout === "spatial") await page.locator('[data-preview="feature-graph"]').click();
    await viewer.waitFor();
    await page.keyboard.press("ArrowRight");
    const stop = await position();
    assert.deepEqual(stop, ["#feature-graph", [1, 5]]);
    await viewer.click();
    await page.keyboard.press("f");
    await page.locator(".cg-fs .cg").waitFor();
    await page.keyboard.press("Tab");
    await page.locator(".cg-find input:focus").waitFor();
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(".cg-fs .cg:focus").count(), 1, "Tab wraps back from search to the graph");
    const before = await camera.getAttribute("transform");
    await page.keyboard.press("ArrowRight");
    await moved(before);
    const panned = await camera.getAttribute("transform");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 500, y: 490 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 360, y: 490 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    assert.deepEqual(await position(), stop, "a touch pan is not a slide swipe");
    await moved(panned);
    const end = await camera.getAttribute("transform");
    await page.keyboard.press("Escape");
    await viewer.waitFor();
    assert.equal(await camera.getAttribute("transform"), end);
    assert.deepEqual(await position(), stop);
    await page.keyboard.press("Alt+ArrowRight");
    await page.waitForURL("**#feature-graph-flow");
    assert.equal(await page.locator(".cg-screen").count(), 0);
  });
});

const chrome = findChrome();
test("a screen slide moves to the window-sized layer from its step, keeps the camera continuous and opens on the in-slide framing", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 60000,
}, async () => {
  const server = createServer((req, res) => {
    const body = FILES.get(String(req.url));
    res.setHeader("Content-Type", body ? "text/javascript" : "text/html");
    res.end(body ?? HTML);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", () => done(undefined)));
  const browser = launch(/** @type {string} */ (chrome), ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1000, height: 700, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/` });
    await loaded;
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        const G = CracktroGraph, L = ${JSON.stringify(PRE)}, out = {};
        const frames = (n = 2) => new Promise(r => { const f = () => --n ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); });
        // Client px of every node center, from the viewer's camera and its host's client rect.
        const spots = v => { const c = v.camera(), r = v.el.getBoundingClientRect();
          return L.nodes.map(n => [r.left + r.width / 2 + (n.x - c.x) * c.k, r.top + r.height / 2 + (n.y - c.y) * c.k]); };
        const near = (a, b) => a.every((p, i) => Math.abs(p[0] - b[i][0]) < 0.5 && Math.abs(p[1] - b[i][1]) < 0.5);
        const deck = () => {
          const stage = document.createElement("div");
          stage.className = "stage";
          stage.style.cssText = "position:absolute;left:100px;top:100px;width:400px;height:225px";
          const ss = document.createElement("section");
          ss.className = "slide active";
          ss.style.cssText = "position:absolute;inset:0";
          stage.appendChild(ss);
          document.body.appendChild(stage);
          return { stage, ss };
        };

        // screen: 1 keeps step 0 in the slide, moves to the layer on step 1 and back on step 0.
        const a = deck();
        const s = G.slide({ id: "s", layout: L, embed: true, screen: 1, release: true, story: [{}, { focus: "api" }, {}] });
        a.ss.appendChild(s.el);
        s.enter(1); await s.ready(); await frames(30);
        const inSlide = spots(s.viewer);
        out.before = { layers: document.querySelectorAll(".cg-screen").length, inSlide: s.el.contains(s.viewer.el) };
        s.onNext();
        out.into = { layer: !!s.viewer.el.closest(".cg-screen[data-graph=s]"), placeholder: !!s.el.querySelector("[data-cracktro-graph-screen]"),
          fills: s.viewer.el.getBoundingClientRect().width === innerWidth, kept: near(spots(s.viewer), inSlide) };
        await frames(240);
        const inLayer = spots(s.viewer);
        s.onPrev();
        out.back = { layers: document.querySelectorAll(".cg-screen").length, inSlide: s.el.contains(s.viewer.el), kept: near(spots(s.viewer), inLayer),
          placeholder: !!s.el.querySelector("[data-cracktro-graph-screen]") };
        s.onNext(); s.leave();
        out.left = { layers: document.querySelectorAll(".cg-screen").length, inSlide: s.el.contains(s.viewer.el), pe: a.stage.style.pointerEvents + a.ss.style.pointerEvents };
        a.stage.prepend(CracktroDeck.h("div", { class: "cr-spatial-mat" }), CracktroDeck.h("section", { class: "slide" }), CracktroDeck.h("section", { class: "slide" }));
        const navigate = index => dispatchEvent(new CustomEvent("cracktro:slide", { detail: { index } }));
        navigate(1);
        out.near = !!s.viewer;
        navigate(0);
        out.far = !!s.viewer;
        a.stage.dataset.layout = "spatial";
        s.enter(1); await s.ready(); s.onNext();
        s.viewer.select("api"); s.viewer.zoom(1.4);
        const old = s.viewer, gl = old.el.querySelector("canvas").getContext("webgl");
        const camera = old.camera(), selected = old.describe();
        s.leave();
        out.disposed = !s.viewer && gl.isContextLost() && !a.ss.querySelector("canvas");
        a.ss.dispatchEvent(new Event("cracktro:resume-graphics"));
        await frames();
        out.resumed = s.viewer !== old && s.steps()[0] === 1 && !!s.viewer.el.closest(".cg-screen") &&
          s.viewer.describe() === selected && JSON.stringify(s.viewer.camera()) === JSON.stringify(camera);
        s.leave();
        s.enter(-1); await s.ready();
        out.backward = s.steps()[0] === 2 && s.viewer.renderer === "webgl";
        s.leave();
        s.enter(1); s.leave(); await frames();
        out.cancelled = !s.viewer && !a.ss.querySelector("canvas");
        const draft = G.slide({ id: "draft", layout: L });
        a.stage.append(draft.el);
        let calls = 0;
        const closest = draft.el.closest.bind(draft.el);
        draft.el.closest = selector => { calls++; return closest(selector); };
        draft.el.dispatchEvent(new Event("cracktro:discard-preview"));
        navigate(1);
        out.discarded = calls === 0;
        a.stage.remove();

        // screen: true keeps its opening: a viewer built in the layer is fitted to the whole window.
        const b = deck();
        const t = G.slide({ id: "t", layout: L, embed: true, screen: true });
        b.ss.appendChild(t.el);
        t.enter(1); await t.ready();
        const wf = G.fitCamera(L.bbox, innerWidth, innerHeight, 24, 2, 0, 0), tc = t.viewer.camera();
        out.whole = { layer: !!t.viewer.el.closest(".cg-screen"), fits: Math.abs(tc.k - wf.k) < 1e-9 && Math.abs(tc.x - wf.x) < 1e-9 && Math.abs(tc.y - wf.y) < 1e-9 };
        t.leave(); b.stage.remove();

        // screen: n builds a viewer that starts in the layer on its home view: the graph lands where the in-slide fit would.
        const c0 = deck();
        const u = G.slide({ id: "u", layout: L, embed: true, screen: 0 });
        c0.ss.appendChild(u.el);
        u.enter(1); await u.ready();
        const slot = u.el.querySelector("[data-cracktro-graph-screen]").getBoundingClientRect();
        const fit = G.fitCamera(L.bbox, slot.width, slot.height, 24, 2, 0, 0);
        const want = L.nodes.map(n => [slot.left + slot.width / 2 + (n.x - fit.x) * fit.k, slot.top + slot.height / 2 + (n.y - fit.y) * fit.k]);
        out.home = { layer: !!u.viewer.el.closest(".cg-screen"), matches: near(spots(u.viewer), want) };
        u.leave(); c0.stage.remove();

        // A viewer with a home that rests on it re-fits when it resizes; after a pan it keeps its camera.
        const host = document.getElementById("r");
        const v = G.view(host, L, { home: () => host.getBoundingClientRect(), controls: false });
        host.style.width = "600px"; host.style.height = "400px";
        await frames(3);
        const f = G.fitCamera(L.bbox, 600, 400, 24, 2, 0, 0), c = v.camera();
        out.refit = Math.abs(c.k - f.k) < 1e-9 && Math.abs(c.x - f.x) < 1e-9 && Math.abs(c.y - f.y) < 1e-9;
        v.el.focus(); v.el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        const panned = v.camera();
        host.style.width = "300px"; host.style.height = "200px";
        await frames(3);
        out.panned = v.camera().x === panned.x && v.camera().k !== panned.k;
        v.destroy();
        return out;
      })()`,
    });
    assert.equal(exceptionDetails, undefined, JSON.stringify(exceptionDetails?.exception?.description || exceptionDetails));
    const r = result.value;
    assert.deepEqual(r.before, { layers: 0, inSlide: true }, "before step n the viewer stays in its slide");
    assert.deepEqual(r.into, { layer: true, placeholder: true, fills: true, kept: true }, "step n moves the viewer to the window-sized layer without moving the graph on screen");
    assert.deepEqual(r.back, { layers: 0, inSlide: true, kept: true, placeholder: false }, "stepping back before n returns the viewer to its slide where it was on screen");
    assert.deepEqual(r.left, { layers: 0, inSlide: true, pe: "" }, "leaving puts the viewer back and restores the stage");
    assert.equal(r.near, true, "a spatial mat does not push a neighboring graph out of range");
    assert.equal(r.far, false, "two slides away the viewer is released");
    assert.equal(r.disposed, true, "spatial leave releases the embedded WebGL viewer immediately");
    assert.equal(r.discarded, true, "discarded drafts no longer observe deck navigation");
    assert.equal(r.resumed, true, "parked graph restores its step, selection, camera and screen layer");
    assert.equal(r.backward, true, "a normal backward visit still starts on the last step");
    assert.equal(r.cancelled, true, "a late graph load cannot allocate canvases after leave");
    assert.deepEqual(r.whole, { layer: true, fits: true }, "screen: true still opens fitted to the whole window");
    assert.deepEqual(r.home, { layer: true, matches: true }, "a screen: n viewer built in the layer opens on the in-slide framing");
    assert.equal(r.refit, true, "a viewer resting on its home re-fits on resize");
    assert.equal(r.panned, true, "after a pan a resize keeps the same part of the graph in view");
  } finally {
    await browser.close();
    server.close();
  }
});
