// Real-browser check of the graph loading contract (graph.md Loading) on the starter deck: opening the deck requests no
// graph file (graph.js, msagl.js, layouts, tours, splits or avatars), starts no worker and creates no WebGL context;
// reaching a neighbour of #feature-graph prefetches graph.js, its layout and its tour but builds no viewer; entering
// builds the WebGL viewer and loads its avatars; moving two slides away releases the WebGL context, and returning
// rebuilds it without fetching the layout again. The precomputed demos never load MSAGL. Needs Chrome or Chromium.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { starterDeck, starterSlideFiles } from "../scaffold.mjs";
import { renderImages } from "../build/images.js";

const engine = (/** @type {string} */ p) => readFileSync(new URL(`../engine/${p}`, import.meta.url));
const FILES = new Map([
  ["/runtime.js", Buffer.from(engine("runtime.js"))],
  ["/plot.js", engine("plot.js")],
  ["/starter.js", Buffer.from(starterDeck("Lazy graphs", false, "dark"))],
  ["/starter/images.js", Buffer.from(renderImages(JSON.parse(readFileSync(new URL("../images/examples/images.json", import.meta.url), "utf8"))))],
  ...starterSlideFiles().map(([id, source]) => /** @type {[string, Buffer]} */ ([`/starter/${id}.js`, Buffer.from(source)])),
  ...["graph.js", "msagl.js", "assets/avatars/mona.jpg", "assets/avatars/ducky.jpg",
    ...["gh-aw-go.layout.cgl", "gh-aw-go.tour.json"].map(f => `assets/graph/${f}`)]
    .map(p => /** @type {[string, Buffer]} */ ([`/${p}`, engine(p)])),
]);
const TYPES = { js: "text/javascript", json: "application/json", jpg: "image/jpeg", cgl: "application/octet-stream" };
// Every graph-only request: the engine, the vendored layout core, layouts, tours and splits. (Node pictures such as the
// mascot avatars are shared with other slides, so the atlas is checked through the viewer instead.)
const GRAPHISH = /^\/(graph\.js|msagl\.js|assets\/graph\/)/;
const HTML = `<!doctype html><meta charset="utf-8">
<div id="cracktro-loader">Loading</div>
<script type="module">
window.errors = []; addEventListener("error", e => errors.push(e.message));
// Count WebGL contexts and workers from the first script on.
window.__gl = [];
const getContext = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
  const c = getContext.call(this, kind, ...rest);
  if (c && /webgl/.test(kind) && !__gl.includes(c)) __gl.push(c);
  return c;
};
// Pictures the WebGL texture atlas loads (it requests them with crossOrigin).
window.__atlas = 0;
const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
Object.defineProperty(HTMLImageElement.prototype, "src", { ...src, set(v) { if (this.crossOrigin) __atlas++; src.set.call(this, v); } });
window.__workers = 0;
const W = window.Worker;
window.Worker = function (...a) { __workers++; return new W(...a); };
</script>
<script type="module" src="/runtime.js"></script>
<script type="module" src="/plot.js"></script>
${[...FILES.keys()].filter(p => p.startsWith("/starter/")).map(p => `<script type="module" src="${p}"></script>`).join("\n")}
<script type="module" src="/starter.js"></script>`;

const chrome = findChrome();
test("graph slides load nothing with the deck, prefetch from a neighbour, build WebGL on entry and release it far away", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 90000,
}, async () => {
  /** @type {string[]} */
  const requests = [];
  const server = createServer((req, res) => {
    const u = String(req.url).split("?")[0];
    requests.push(u);
    const body = FILES.get(u);
    if (!body && u !== "/") { res.statusCode = 404; res.end(); return; }
    res.setHeader("Content-Type", body ? TYPES[/** @type {keyof TYPES} */ (u.split(".").pop())] || "text/plain" : "text/html");
    res.end(body ?? HTML);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", () => done(undefined)));
  const browser = launch(/** @type {string} */ (chrome), ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/?motion=off` });
    await loaded;
    const evaluate = async (/** @type {string} */ expression) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    // Settles the deck, then waits until no graph request has arrived for a while (prefetches are fire-and-forget).
    const quiet = async () => {
      let n = -1;
      while (n !== requests.length) { n = requests.length; await new Promise(r => setTimeout(r, 400)); }
    };
    const go = async (/** @type {string} */ id, offset = 0) => {
      await evaluate(`(async () => {
        const deck = CracktroDeck.deck();
        deck.go(deck.list().find(s => s.id === ${JSON.stringify(id)}).index + ${offset}, { restart: true });
        await deck.whenSettled();
      })()`);
      await quiet();
    };
    const state = () => evaluate(`({ gl: __gl.length, live: __gl.filter(c => !c.isContextLost()).length, atlas: __atlas, workers: __workers, errors: errors.slice() })`);
    const graphish = () => requests.filter(u => GRAPHISH.test(u));

    await evaluate(`(async () => { if (!window.CracktroDeck?.deck()) throw new Error("deck did not start: " + errors.join("; ")); await CracktroDeck.deck().whenSettled(); })()`);
    await quiet();
    assert.ok(requests.includes("/starter/feature-graph.js"), "the slide's own small script loads with the deck");
    assert.deepEqual(graphish(), [], "opening the deck requests no graph file");
    assert.deepEqual(await state(), { gl: 0, live: 0, atlas: 0, workers: 0, errors: [] }, "opening the deck creates no WebGL context, atlas or worker");

    await go("feature-graph", -1);
    assert.deepEqual(graphish().sort(), ["/assets/graph/gh-aw-go.layout.cgl", "/assets/graph/gh-aw-go.tour.json", "/graph.js"],
      "the neighbour before #feature-graph prefetches graph.js, the layout and the tour, and nothing else");
    assert.deepEqual(await state(), { gl: 0, live: 0, atlas: 0, workers: 0, errors: [] }, "prefetching builds no viewer");

    await go("feature-graph");
    const entered = await state();
    assert.equal(entered.live, 1, "entering builds one WebGL viewer");
    assert.equal(entered.atlas, 0, "the gh-aw graph has no node images, so entry loads no texture atlas pictures");
    assert.equal(await evaluate(`[".cg", ".ct-graph-board"].map(q => getComputedStyle(document.querySelector(q))).every(s => [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].every(w => w === "0px"))`), true,
      "the graph and its in-slide board draw no card border");
    assert.ok(!graphish().some(u => /flow/.test(u)), "the static #feature-graph-flow next door requests no graph file");
    assert.equal(times(graphish(), "/assets/graph/gh-aw-go.layout.cgl"), 1, "entry reuses the prefetched layout");

    await go("feature-graph", 2);
    assert.equal((await state()).live, 0, "two slides away, the WebGL context is released");

    await go("feature-graph");
    const back = await state();
    assert.equal(back.live, 1, "returning rebuilds the viewer");
    assert.equal(times(graphish(), "/assets/graph/gh-aw-go.layout.cgl"), 1, "returning does not fetch the layout again");
    assert.ok(!graphish().includes("/msagl.js"), "precomputed demos never load MSAGL");
    assert.equal(back.workers, 0, "precomputed demos start no worker");
    assert.deepEqual(back.errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});

/** How many times `url` was requested. */
function times(/** @type {string[]} */ list, /** @type {string} */ url) {
  return list.filter(u => u === url).length;
}
