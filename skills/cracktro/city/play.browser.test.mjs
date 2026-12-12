import assert from "node:assert/strict";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const chrome = findChrome();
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
