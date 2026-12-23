import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { findChrome, launch, serve } from "../perf/perf.mjs";
import { engineFiles } from "../scaffold.mjs";

const chrome = findChrome();
function fixture(t) {
  // Serve only the engine files a voxel deck would receive.
  const root = mkdtempSync(join(tmpdir(), "cracktro-voxels-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of [...engineFiles("", ["voxels"]), "voxels.browser.fixture.html", "voxels.browser.fixture.js",
    "voxels.browser.fixture.glsl"]) cpSync(new URL(file, import.meta.url), join(root, "engine", file));
  cpSync(new URL("../voxels/examples/", import.meta.url), join(root, "voxels/examples"), { recursive: true });
  cpSync(new URL("../starter/favicon.svg", import.meta.url), join(root, "starter/favicon.svg"));
  const model = Buffer.alloc(64);
  model.write("VOX "); model.writeUInt32LE(150, 4); model.write("MAIN", 8); model.writeUInt32LE(44, 16);
  model.write("SIZE", 20); model.writeUInt32LE(12, 24);
  model.writeUInt32LE(5, 32); model.writeUInt32LE(6, 36); model.writeUInt32LE(7, 40);
  model.write("XYZI", 44); model.writeUInt32LE(8, 48); model.writeUInt32LE(1, 56);
  model.set([2,1,3,1], 60);
  writeFileSync(join(root, "joint.vox"), model);
  return root;
}

for (const forced of [false,true]) test(forced ? "voxel fallback survives forced colors" :
  "WebGL2 rays, depth, workers, patches, graph replay, still capture and resource cleanup",
  { skip: !chrome && "Chrome/Chromium not found", timeout: 60000 }, async t => {
    const server = await serve(fixture(t));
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
      if (attributes?.includes("data-input")) {
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 60, y: 120 });
        for (const type of ["mousePressed", "mouseReleased"])
          await send("Input.dispatchMouseEvent", { type, x: 60, y: 120, button: "left", clickCount: 1 });
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y: 120 });
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      }
      if (!attributes?.includes("data-status")) continue;
      assert.equal(attributes[attributes.indexOf("data-status")+1], "ok");
      return;
    }
    assert.fail("voxel fixture did not finish");
  });
