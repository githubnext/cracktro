import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { examples } from "./examples.mjs";
import { bundle, emit } from "./export.mjs";

const chrome = findChrome();
test("standalone operator cut renders its evidence offline with keyboard and reduced motion", {
  skip: !chrome && "Chrome/Chromium not installed", timeout: 30000,
}, async t => {
  const root = mkdtempSync(join(tmpdir(), "year-playback-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const { report, plan, deck } = examples().find(e => e.name === "operator");
  emit(join(root, "deck"), bundle(report, plan));
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  await send("Page.enable");
  await send("DOM.enable");
  await send("CSS.enable");
  await send("Network.enable");
  await send("Performance.enable");
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const remote = [];
  const loaded = new Promise(resolve => browser.on(e => {
    if (e.sessionId !== sessionId) return;
    if (e.method === "Page.loadEventFired") resolve();
    if (e.method === "Network.requestWillBeSent" && /^https?:/.test(e.params.request.url)) remote.push(e.params.request.url);
  }));
  await send("Page.navigate", { url: pathToFileURL(join(root, "deck/index.html")).href });
  await loaded;
  const { root: doc } = await send("DOM.getDocument");
  const nodes = async selector => (await send("DOM.querySelectorAll", { nodeId: doc.nodeId, selector })).nodeIds;
  assert.equal((await nodes(".yr-card")).length, deck.stories.length);
  for (const [i, card] of deck.stories.entries()) {
    if (i) for (const type of ["keyDown", "keyUp"])
      await send("Input.dispatchKeyEvent", { type, key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
    const [nodeId] = await nodes(".yr-card.active h1");
    const { node } = await send("DOM.describeNode", { nodeId, depth: 1 });
    assert.equal(node.children[0].nodeValue, card.headline);
    const values = await nodes(".yr-card.active li strong");
    assert.equal(values.length, card.points.length);
    if (values.length) {
      const [fill] = await nodes(".yr-card.active :is(.yr-fill,.yr-stop)");
      const { computedStyle } = await send("CSS.getComputedStyleForNode", { nodeId: fill });
      assert.equal(computedStyle.find(p => p.name === "animation-name").value, "none");
    }
    for (const [j, id] of values.entries()) {
      const { node } = await send("DOM.describeNode", { nodeId: id, depth: 1 });
      assert.equal(node.children[0].nodeValue, String(card.points[j].value));
    }
  }
  const { metrics } = await send("Performance.getMetrics");
  const seconds = metrics.find(m => m.name === "ScriptDuration").value;
  assert.ok(seconds < 2, `short cut used ${seconds}s of scripting`);
  assert.deepEqual(remote, []);
});
