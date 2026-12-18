import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { findChrome, launch } from "../perf/perf.mjs";

const chrome = findChrome();
const files = new Map([
  ["/deck/", ["text/html", `<!doctype html><meta charset="utf-8"><div id="result"></div>
    <div id="host" style="position:relative;width:2048px;height:128px"><p>Queue full</p></div>
    <script type="module" src="./fixture.js"></script>`]],
  ["/deck/shaders.js", ["text/javascript", readFileSync(new URL("./shaders.js", import.meta.url))]],
  ["/deck/fixture.js", ["text/javascript", readFileSync(new URL("./shaders.browser.fixture.js", import.meta.url))]],
  ["/deck/test.frag", ["text/plain", `
    precision mediump float;
    uniform vec2 u_resolution, u_tint;
    uniform float u_time;
    void main() {
      if (u_time > 0.75) discard;
      gl_FragColor = vec4(u_tint.x, u_time, u_resolution.x / 1024.0, u_tint.y);
    }`]],
  ["/deck/bad.frag", ["text/plain", "not a shader"]],
]);

test("shader frames are capturable and failure and teardown preserve the fallback", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 30000,
}, async () => {
  const server = createServer((req, res) => {
    const file = files.get(req.url);
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": file[0] }).end(file[1]);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const browser = launch(chrome, ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"], 10000);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    await send("DOM.enable");
    const url = `http://127.0.0.1:${server.address().port}/deck/`;
    await send("Page.navigate", { url });
    let result;
    const deadline = Date.now() + 10000;
    while (!result && Date.now() < deadline) {
      const { root } = await send("DOM.getDocument", { depth: 0 });
      const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: "#result[data-result]" });
      if (nodeId) {
        const { attributes } = await send("DOM.getAttributes", { nodeId });
        result = JSON.parse(attributes[attributes.indexOf("data-result") + 1]);
      } else {
        await delay(25);
      }
    }
    assert.ok(result, "shader fixture did not finish");
    assert.equal(result.error, undefined);
    assert.deepEqual(result.color, [64, 128, 255, 255]);
    assert.deepEqual(result.cleared, [0, 0, 0, 0]);
    assert.deepEqual(result.size, [1024, 64]);
    assert.match(result.compileError, /Slide shader \/deck\/bad\.frag/);
    assert.match(result.originError, /deck's HTTP\(S\) origin/);
    assert.match(result.abortError, /^AbortError:/);
    assert.equal(result.unavailable, true);
    assert.equal(result.ariaHidden, "true");
    assert.deepEqual(result.children, ["Queue full"]);
  } finally {
    try { await browser.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
});
