import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const chrome = findChrome();
test("review lab: randomizing changes association, not the paired worlds; replay closes workers", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 30000,
}, async t => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const { server, url } = await startPreview({ cwd, dir: "sim/review", serve: ".", port: 0 });
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const workers = new Set();
  const loaded = new Promise(resolve => browser.on(({ method, params, sessionId: id }) => {
    if (id !== sessionId) return;
    if (method === "Page.loadEventFired") resolve();
    if (method === "Target.attachedToTarget" && params.targetInfo.type === "worker") workers.add(params.sessionId);
    if (method === "Target.detachedFromTarget") workers.delete(params.sessionId);
  }));
  await send("Page.enable");
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  await send("Page.navigate", { url });
  await loaded;
  const { root } = await send("DOM.getDocument");
  const node = selector => send("DOM.querySelector", { nodeId: root.nodeId, selector });
  const text = async selector =>
    (await send("DOM.describeNode", { ...await node(selector), depth: 1 })).node.children[0]?.nodeValue;
  async function activate(selector, key, code) {
    await send("DOM.focus", await node(selector));
    for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", {
      type, key, windowsVirtualKeyCode: code, text: type === "keyDown" ? key === "Enter" ? "\r" : " " : "",
    });
  }
  async function results(toggle) {
    if (toggle) {
      await activate(toggle, " ", 32);
      assert.ok((await node("#results[hidden]")).nodeId);
      await activate("button", "Enter", 13);
    }
    const end = Date.now() + 6000;
    do {
      const status = await text("[role=status]");
      assert.doesNotMatch(status, /failed/);
      if (status === "Study complete" && !workers.size) {
        const readings = {};
        for (const id of ["frame", "sample", "slope", "effect", "interval", "pvalue", "early", "late", "predictive", "heldout"]) {
          readings[id] = await text(`#${id}`);
          assert.match(readings[id], /\d\.\d+/);
        }
        return readings;
      }
      await new Promise(resolve => setTimeout(resolve, 25));
    } while (Date.now() < end);
    assert.fail(`study did not finish; ${workers.size} live workers`);
  }
  const baseline = await results();
  assert.ok(+baseline.sample > +baseline.frame);
  assert.ok(+baseline.slope < 0 && +baseline.effect > 0);
  assert.notEqual(baseline.early, baseline.late);
  assert.equal(baseline.predictive, baseline.late.split(" ")[0]);
  assert.ok(+baseline.heldout > 0 && +baseline.heldout < 1);
  const randomized = await results("#random");
  assert.ok(+randomized.slope > 0);
  assert.deepEqual({ ...randomized, slope: baseline.slope, heldout: baseline.heldout }, baseline);
  assert.deepEqual(await results("#random"), baseline);
  assert.ok(+(await results("#biased")).sample < +baseline.sample);
});
