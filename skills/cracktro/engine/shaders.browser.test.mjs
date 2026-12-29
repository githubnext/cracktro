import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { findChrome, launch } from "../perf/perf.mjs";
import { starterDeck, starterSlideFiles } from "../scaffold.mjs";
import { renderImages } from "../build/images.js";

const chrome = findChrome();
const fragmentPath = "/deck/assets/shaders/factory-burst.frag";
const slides = starterSlideFiles();
const files = new Map([
  ["/deck/", ["text/html", `<!doctype html><meta charset="utf-8"><div id="result"></div>
    <div id="host" style="position:relative;width:2048px;height:128px"><p>Queue full</p></div>
    <script type="module" src="./fixture.js"></script>`]],
  ["/deck/shaders.js", ["text/javascript", readFileSync(new URL("./shaders.js", import.meta.url))]],
  ["/deck/shader-program.js", ["text/javascript", readFileSync(new URL("./shader-program.js", import.meta.url))]],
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
  ["/deck/lifecycle.html", ["text/html", `<!doctype html><meta charset="utf-8">
    <script type="module" src="./runtime.js"></script>
    <script type="module" src="./plot.js"></script>
    <script type="module" src="./measurements.js"></script>
    <script type="module" src="./images.js"></script>
    ${slides.map(([id]) => `<script type="module" src="./deck/${id}.js"></script>`).join("\n")}
    <script type="module" src="./starter.js"></script>`]],
  ["/deck/runtime.js", ["text/javascript", readFileSync(new URL("./runtime.js", import.meta.url))]],
  ["/deck/plot.js", ["text/javascript", readFileSync(new URL("./plot.js", import.meta.url))]],
  ["/deck/measurements.js", ["text/javascript", readFileSync(new URL("./measurements.js", import.meta.url))]],
  ["/deck/images.js", ["text/javascript", renderImages(JSON.parse(readFileSync(new URL("../images/examples/images.json", import.meta.url), "utf8")))]],
  ...slides.map(([id, source]) => [`/deck/deck/${id}.js`, ["text/javascript", source]]),
  ["/deck/starter.js", ["text/javascript", starterDeck("Shader lifecycle", false, "dark")]],
  [fragmentPath, ["text/plain", readFileSync(new URL("./assets/shaders/factory-burst.frag", import.meta.url))]],
]);

async function withShaderBrowser(run, intercept = () => false) {
  const server = createServer((req, res) => {
    if (intercept(req, res)) return;
    const file = files.get(req.url.split("?")[0]);
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": file[0], "Cache-Control": "no-store" }).end(file[1]);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const browser = launch(chrome, ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"], 10000);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    await send("DOM.enable");
    const select = async selector => {
      const { root } = await send("DOM.getDocument", { depth: 0 });
      try {
        const { nodeIds } = await send("DOM.querySelectorAll", { nodeId: root.nodeId, selector });
        return nodeIds;
      } catch (error) {
        if (!error.message.includes("Could not find node with given id")) throw error;
        // Navigation can replace the document between these two CDP calls.
        return [];
      }
    };
    await run(send, select, `http://127.0.0.1:${server.address().port}/deck/`);
  } finally {
    try { await browser.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
}

async function until(probe, message) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const result = await probe();
    if (result) return result;
    await delay(25);
  }
  assert.fail(message);
}

const browserOptions = {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 30000,
};

test("shader frames are capturable and failure and teardown preserve the fallback", browserOptions, async () => {
  await withShaderBrowser(async (send, select, url) => {
    await send("Page.navigate", { url });
    const nodeId = await until(async () => (await select("#result[data-result]"))[0], "shader fixture did not finish");
    const { attributes } = await send("DOM.getAttributes", { nodeId });
    const result = JSON.parse(attributes[attributes.indexOf("data-result") + 1]);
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
  });
});

test("changing slides aborts a pending shader and disposes a mounted layer before re-entry", browserOptions, async () => {
  let requests = 0, pageLoads = 0, aborted = false;
  await withShaderBrowser(async (send, select, base) => {
    const go = id => send("Page.navigate", { url: `${base}lifecycle.html?motion=off#${id}` });
    const canvases = () => select(".ct-sh-lanes canvas");
    const active = selector => until(async () => (await select(selector)).length, `not active: ${selector}`);
    const mounted = () => until(async () => (await canvases()).length, "shader did not mount");

    await go("feature-shaders");
    await until(() => requests === 1, "initial shader request never started");
    await go("build-with-the-skill");
    await until(() => aborted, "leaving did not abort the pending fragment response");
    assert.deepEqual(await canvases(), []);

    await go("feature-shaders");
    assert.equal(await mounted(), 1);
    await go("build-with-the-skill");
    await active(".slide.active:not(:has(.ct-sh-lanes))");
    assert.deepEqual(await canvases(), []);
    assert.equal((await select(".ct-sh-lanes svg")).length, 1, "fallback stays mounted");

    await go("feature-shaders");
    assert.equal(await mounted(), 1);
    assert.equal(requests, 3);
    assert.equal(pageLoads, 1, "navigation must stay in the same deck document");
  }, (req, res) => {
    if (req.url.startsWith("/deck/lifecycle.html")) pageLoads++;
    if (req.url !== fragmentPath || ++requests !== 1) return false;
    // Keep the first response pending until leaving the slide closes it.
    res.once("close", () => { aborted = !res.writableEnded; });
    return true;
  });
});
