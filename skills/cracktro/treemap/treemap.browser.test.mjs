import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { findChrome, launch, serve } from "../perf/perf.mjs";

const chrome = findChrome();
test("large treemap navigates, searches, pans, zooms, resizes and restores full-screen/slide lifecycle", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 60000,
}, async () => {
  const server = await serve(fileURLToPath(new URL("..", import.meta.url)));
  const browser = launch(chrome, []);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    const evaluate = async expression => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      assert.equal(exceptionDetails, undefined, exceptionDetails?.exception?.description || exceptionDetails?.text);
      return result.value;
    };
    await send("Page.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.errors=[];addEventListener("error",e=>errors.push(e.message));addEventListener("unhandledrejection",e=>errors.push(String(e.reason)));` });
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
    const loaded = new Promise(done => browser.on(e => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/treemap/examples/index.html` });
    await loaded;
    await evaluate(`window.framesDone = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); framesDone()`);
    const initial = await evaluate(`({
      count: viewer.stats().nodes, drawn: viewer.stats().drawn,
      dom: viewer.el.querySelectorAll("*").length,
      pixels: viewer.el.querySelector("canvas").width,
      css: viewer.el.querySelector("canvas").getBoundingClientRect().width
    })`);
    assert.equal(initial.count, 25928);
    assert.ok(initial.drawn > 8 && initial.drawn <= 4000);
    assert.ok(initial.dom < 200, "no DOM node per tile");
    assert.equal(initial.pixels, initial.css * 2);

    // Click the first tree's header using actual browser pointer input.
    const spot = await evaluate(`(() => { const r = viewer.el.querySelector("canvas").getBoundingClientRect();return {x:r.x+10,y:r.y+25}; })()`);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...spot, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...spot, button: "left", clickCount: 1 });
    assert.equal(await evaluate(`viewer.current()`), "tree-0");
    await evaluate(`viewer.el.querySelector('[aria-label="Parent branch (Backspace)"]').click()`);
    assert.equal(await evaluate(`viewer.current()`), null);
    await evaluate(`viewer.back()`);
    assert.equal(await evaluate(`viewer.current()`), "tree-0");
    await evaluate(`viewer.forward()`);
    assert.equal(await evaluate(`viewer.current()`), null);
    await evaluate(`viewer.focus("tree-3/branch-12");viewer.back();viewer.focus("tree-2");viewer.forward()`);
    assert.equal(await evaluate(`viewer.current()`), "tree-2", "new navigation discards the forward stack");

    const search = await evaluate(`(() => {
      const input=viewer.el.querySelector("input");
      input.value="tree-4/branch-30/leaf-79";input.dispatchEvent(new Event("input",{bubbles:true}));
      const results=viewer.el.querySelector(".ctm-results"), count=results.querySelectorAll("button").length;
      results.querySelector("button").click();
      return {count, current:viewer.current(), hidden:results.hidden, focused:document.activeElement.tagName};
    })()`);
    assert.deepEqual(search, { count: 1, current: "tree-4/branch-30/leaf-79", hidden: true, focused: "CANVAS" });
    assert.ok(await evaluate(`viewer.el.querySelector(".ctm-info").textContent.includes("Leaf 80")`));
    await evaluate(`viewer.up();viewer.el.querySelector(".ctm-crumbs button").click()`);
    assert.equal(await evaluate(`viewer.current()`), null, "Forest breadcrumb returns home");

    const cameraBefore = await evaluate(`viewer.camera()`);
    await send("Input.dispatchMouseEvent", { type: "mouseWheel", ...spot, deltaY: -400, deltaX: 0 });
    await evaluate(`framesDone()`);
    assert.ok(await evaluate(`viewer.camera().k > ${cameraBefore.k}`), "wheel zooms");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...spot, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: spot.x + 80, y: spot.y + 40, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: spot.x + 80, y: spot.y + 40, button: "left", clickCount: 1 });
    assert.equal(await evaluate(`viewer.current()`), null, "drag does not drill");
    const panned = await evaluate(`viewer.camera()`);
    assert.notEqual(panned.x, cameraBefore.x);
    await evaluate(`viewer.el.querySelector("canvas").dispatchEvent(new KeyboardEvent("keydown",{key:"0",bubbles:true}))`);
    assert.deepEqual(await evaluate(`viewer.camera()`), { x: 0, y: 0, k: 1 });

    const full = await evaluate(`(async () => {
      const button=viewer.el.querySelector('[aria-label="Toggle full screen (F)"]');button.focus();
      viewer.fullscreen(true);await framesDone();
      const r=viewer.el.getBoundingClientRect();
      const out={width:r.width,height:r.height,body:viewer.el.parentElement.parentElement===document.body};
      const buttons=[...viewer.el.querySelectorAll("button:not(:disabled),input,canvas")].filter(e=>!e.closest("[hidden]"));
      buttons.at(-1).focus();buttons.at(-1).dispatchEvent(new KeyboardEvent("keydown",{key:"Tab",bubbles:true,cancelable:true}));
      out.trapped=document.activeElement===buttons[0];
      viewer.el.querySelector("canvas").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
      out.restored=viewer.el.parentElement.id==="map"&&document.activeElement===button;
      return out;
    })()`);
    assert.deepEqual(full, { width: 1200, height: 800, body: true, trapped: true, restored: true });
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    await evaluate(`framesDone()`);
    assert.ok(await evaluate(`viewer.el.querySelector("canvas").getBoundingClientRect().height > 100`));
    assert.ok(await evaluate(`viewer.el.scrollWidth <= 390 && viewer.el.querySelector(".ctm-bar").scrollWidth <= 390`), "toolbar fits narrow viewport");
    await evaluate(`viewer.fullscreen(true)`);
    assert.equal(await evaluate(`viewer.el.getBoundingClientRect().width`), 390);
    await evaluate(`viewer.destroy();viewer.destroy()`);
    assert.equal(await evaluate(`document.querySelectorAll(".ctm,.ctm-fs").length`), 0);

    const lifecycle = await evaluate(`(async () => {
      const host=document.getElementById("map");
      const slide=CracktroTreemap.slide({id:"test",data:[{id:"a",children:[{id:"leaf",value:2}]}],screen:true});
      host.appendChild(slide.el);
      const lazy=slide.viewer===null;
      slide.enter();slide.viewer.focus("a");slide.viewer.zoom(2);slide.leave();
      const left=!slide.viewer.isFullscreen()&&slide.el.contains(slide.viewer.el);
      slide.enter();const restored=slide.viewer.current()==="a"&&slide.viewer.camera().k===2;
      slide.destroy();
      const empty=CracktroTreemap.view(host,[]);
      const announced=empty.el.querySelector(".ctm-info").textContent.includes("No positive values");
      empty.destroy();
      return {lazy,left,restored,announced,remaining:document.querySelectorAll(".ctm,.ctm-fs").length};
    })()`);
    assert.deepEqual(lifecycle, { lazy: true, left: true, restored: true, announced: true, remaining: 0 });
    assert.deepEqual(await evaluate(`errors`), []);
  } finally {
    await browser.close(); server.close();
  }
});
