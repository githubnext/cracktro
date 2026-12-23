import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { findChrome, launch, serve } from "../perf/perf.mjs";

const chrome = findChrome();
for (const forced of [false,true]) test(forced ? "voxel fallback survives forced colors" :
  "WebGL2 rays, depth, workers, patches, graph replay, still capture and resource cleanup",
  { skip: !chrome && "Chrome/Chromium not found", timeout: 60000 }, async t => {
    const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
    t.after(() => server.close());
    const browser = launch(chrome, ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
    t.after(() => browser.close());
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    const errors = [];
    browser.on(m => {
      if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description);
    });
    await send("Runtime.enable");
    await send("Emulation.setEmulatedMedia", { features: [
      { name: "prefers-reduced-motion", value: "reduce" }, { name: "forced-colors", value: forced ? "active" : "none" },
    ] });
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/engine/voxels.browser.fixture.html${forced ? "?forced" : ""}` });
    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
      await delay(100);
      assert.deepEqual(errors, []);
      const { root } = await send("DOM.getDocument", { depth: 3 });
      const body = root.children.find(n => n.nodeName === "HTML")?.children.find(n => n.nodeName === "BODY");
      const attributes = body?.children.find(n => n.nodeName === "OUTPUT")?.attributes;
      if (!attributes?.includes("data-status")) continue;
      assert.equal(attributes[attributes.indexOf("data-status")+1], "ok");
      return;
    }
    assert.fail("voxel fixture did not finish");
  });
