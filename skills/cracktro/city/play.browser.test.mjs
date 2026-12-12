import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const chrome = findChrome();
test("the presenter can build R&D and reopen its cloud conversation without running an agent locally", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 30000,
}, async t => {
  const run = async (args, input) => {
    if (args[0] === "repo") return '{"nameWithOwner":"octo/city"}';
    if (args[1] === "user") return "octocat";
    if (args[0] === "agent-task") return "Cloud output <b>literal</b>";
    if (input) return '{"id":"sample","state":"queued"}';
    if (args[0] === "api") return '{"id":"sample","state":"idle","sessions":[{"id":"one","head_ref":"copilot/test","base_ref":"main"}]}';
    return "[]";
  };
  const { server, presenter } = await startPreview({ port: 0, cwd: fileURLToPath(new URL("..", import.meta.url)), dir: "city/examples", serve: ".",
    room: { host: "127.0.0.1", port: 0 }, city: { mode: "read", tasks: true, repo: "octo/city", run } });
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  await send("Page.enable");
  const loaded = new Promise(done => browser.on(e => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(); }));
  await send("Page.navigate", { url: presenter });
  await loaded;
  const { root } = await send("DOM.getDocument");
  async function find(selector) {
    for (let i = 0; i < 100; i++) {
      const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
      if (nodeId) return nodeId;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.fail(`Missing ${selector}`);
  }
  async function key(selector, key) {
    await send("DOM.focus", { nodeId: await find(selector) });
    const code = key === "Enter" ? "Enter" : "KeyB", windowsVirtualKeyCode = key === "Enter" ? 13 : 66;
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode, text: key === "Enter" ? "\r" : key });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode });
  }
  await key("canvas.ccity-gl", "b");
  await key(".ccity-build:not([hidden]) [data-kind=task]", "Enter");
  await find(".ccity-chat[open] textarea");
  await send("Input.insertText", { text: "Check the parser" });
  await key(".ccity-chat button[type=submit]", "Enter");
  const output = ".ccity-chat[open] .ccity-chat-log > div:nth-child(2) > div";
  const { node } = await send("DOM.describeNode", { nodeId: await find(output), depth: 1 });
  assert.equal(node.children[0].nodeValue, "Cloud output <b>literal</b>");
  await key(".ccity-chat button[aria-label]", "Enter");
  await key(".ccity button[data-id=lab-sample]", "Enter");
  await find(output);
  await find(".ccity-chat button[type=button]:not([hidden]):not(:disabled):not([aria-label])");
});

test("deckless City traces the configured game and reports invalid games", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 30000,
}, async t => {
  const { server, url } = await startPreview({ standaloneCity: true, port: 0 });
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  await send("Page.enable");
  async function play(config) {
    const loaded = new Promise(done => browser.on(e => {
      if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done();
    }));
    await send("Page.navigate", { url: config ? `${url}?config=${encodeURIComponent(JSON.stringify(config))}` : url });
    await loaded;
    const { root } = await send("DOM.getDocument", { depth: -1 });
    const select = async selector => (await send("DOM.querySelector", { nodeId: root.nodeId, selector })).nodeId;
    if (!await select("footer button:disabled")) {
      const { model: { content } } = await send("DOM.getBoxModel", { nodeId: await select("footer button") });
      for (const type of ["mousePressed", "mouseReleased"]) {
        await send("Input.dispatchMouseEvent", { type, x: content[0] + 3, y: content[1] + 3, button: "left", clickCount: 1 });
      }
    }
    const { node } = await send("DOM.describeNode", { nodeId: await select("footer pre"), depth: 1 });
    return node.children[0]?.nodeValue;
  }
  const sample = JSON.parse(await play());
  assert.equal(sample.state.live, false);
  assert.ok(sample.state.npcs > 0);
  const trace = JSON.parse(await play({ game: { game: "stroll", seed: "custom" }, data: { name: "example/custom" } }));
  assert.equal(trace.state.repo, "example/custom");
  assert.equal(trace.state.game, "stroll");
  assert.equal(trace.state.seed, "custom");
  assert.match(await play({ game: { game: "missing" } }), /not a defined game/);
});
