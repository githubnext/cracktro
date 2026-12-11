import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { Graph, msagl } from "./layout.mjs";

const chrome = findChrome();
const layout = Graph.layoutSync(msagl(), { nodes: ["a", "b", "c"], edges: [["a", "b"], ["b", "c"]] });
test("growth reuses SVG and WebGL viewers, replays entry, cancels leave, and settles backward/reduced entry", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 30000,
}, async () => {
  const files = new Map(["runtime", "graph"].map(n => [`/${n}.js`, readFileSync(new URL(`../engine/${n}.js`, import.meta.url))]));
  const server = createServer((req, res) => {
    const file = files.get(req.url);
    res.setHeader("Content-Type", file ? "text/javascript" : "text/html");
    res.end(file || '<div id="mount" style="width:800px;height:500px"></div><script src="/runtime.js"></script><script src="/graph.js"></script>');
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const browser = launch(chrome, ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    await send("Page.enable");
    const loaded = new Promise(resolve => browser.on(e => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") resolve(); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
    await loaded;
    const result = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const G = CracktroGraph, layout = ${JSON.stringify(layout)}, before = JSON.stringify(layout);
      const grow = { order: ["a", "b", "c"], parents: { b: "a", c: "b" }, initial: 1, caption: n => n + " repositories" };
      const out = [];
      for (const renderer of ["svg", "webgl"]) {
        const slide = G.slide({ id: "growth-" + renderer, embed: true, layout, renderer, grow });
        document.querySelector("#mount").append(slide.el);
        slide.enter(1); await slide.ready(); await new Promise(requestAnimationFrame);
        const v = slide.viewer, element = v.el;
        const start = v.growth();
        for (let i = 0; i < 80 && v.growth().count < 2; i++) await new Promise(r => setTimeout(r, 50));
        const live = v.growth(), caption = v.describe(), same = v.el === element;
        slide.leave(); const stopped = v.growth().count;
        await new Promise(r => setTimeout(r, 850));
        const paused = stopped === v.growth().count;
        slide.enter(-1); await new Promise(requestAnimationFrame);
        const backward = v.growth(), finalPath = renderer !== "svg" || v.el.querySelector(".cg-e").getAttribute("d") === layout.edges[0].d;
        slide.leave(); slide.enter(1); await new Promise(requestAnimationFrame);
        const replay = v.growth();
        slide.leave(); slide.release(); slide.el.remove();
        out.push({ renderer: v.renderer, start, live, caption, same, paused, backward, finalPath, replay });
      }
      const real = window.matchMedia;
      window.matchMedia = () => ({ matches: true });
      const v = G.view(document.querySelector("#mount"), layout, { renderer: "svg", grow });
      v.grow(); const reduced = v.growth(); v.destroy(); window.matchMedia = real;
      return { out, reduced, immutable: JSON.stringify(layout) === before };
    })()` });
    assert.equal(result.exceptionDetails, undefined, JSON.stringify(result.exceptionDetails));
    const value = result.result.value;
    assert.equal(value.immutable, true);
    for (const out of value.out) {
      assert.equal(out.start.count, 1);
      assert.equal(out.live.count, 2, JSON.stringify(out));
      assert.equal(out.caption, "2 repositories");
      assert.equal(out.same && out.paused && out.finalPath, true);
      assert.equal(out.backward.done, true);
      assert.equal(out.backward.count, 3);
      assert.equal(out.replay.count, 1);
    }
    assert.equal(value.out[1].renderer, "webgl");
    assert.equal(value.reduced.done, true);
  } finally { browser.close(); await new Promise(resolve => server.close(resolve)); }
});
