import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const chrome = findChrome();
test("engineering lab: keyboard advances, rewind, matched comparisons and worker teardown", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 45000,
}, async t => {
  const { server, url } = await startPreview({
    cwd: fileURLToPath(new URL("../", import.meta.url)), dir: "sim/lab", serve: ".", port: 0,
  });
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const workers = new Set();
  browser.on(({ method, params }) => {
    if (method === "Target.attachedToTarget" && params.targetInfo.type === "worker") workers.add(params.sessionId);
    if (method === "Target.detachedFromTarget") workers.delete(params.sessionId);
  });
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.enable");
  const loaded = new Promise(resolve => browser.on(e => {
    if (e.sessionId === sessionId && e.method === "Page.loadEventFired") resolve();
  }));
  await send("Page.navigate", { url });
  await loaded;
  const { root } = await send("DOM.getDocument");
  const nodes = async selector => (await send("DOM.querySelectorAll", {
    nodeId: root.nodeId, selector: `.engineering.active ${selector}`,
  })).nodeIds;
  const text = async selector => Promise.all((await nodes(selector)).map(async nodeId =>
    (await send("DOM.describeNode", { nodeId, depth: 1 })).node.children[0]?.nodeValue));
  const key = async (key, code) => {
    for (const type of ["keyDown", "keyUp"])
      await send("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: code,
        text: key === "Enter" && type === "keyDown" ? "\r" : "" });
  };
  const waitFor = async (expected, old = []) => {
    const end = Date.now() + 6000;
    let status;
    do {
      [status] = await text("[role=status]");
      if (status === expected && old.every(id => !workers.has(id))) return;
      await new Promise(resolve => setTimeout(resolve, 30));
    } while (Date.now() < end);
    assert.fail(`Expected ${expected} with fresh workers, saw ${status}`);
  };
  let old = [];
  for (const [count, steps] of [[1, 20], [2, 10], [2, 10], [1, 10]]) {
    if (old.length) await key("ArrowRight", 39);
    await waitFor("Step 0", old);
    assert.equal(workers.size, count);
    old = [...workers];
    const initial = await text("dd");
    const [advance, rewind] = await nodes("button");
    const activate = async nodeId => {
      await send("DOM.focus", { nodeId });
      await key("Enter", 13);
    };
    await activate(advance);
    await waitFor(`Step ${steps}`);
    const after = await text("dd");
    assert.notDeepEqual(after, initial);
    assert.doesNotMatch(after.join(" "), /undefined|NaN|Infinity/);
    if (count === 2) assert.notDeepEqual(await text("article:first-child dd"), await text("article:last-child dd"));
    const { model } = await send("DOM.getBoxModel", { nodeId: rewind });
    assert.ok(Math.max(...model.border.filter((_, i) => i % 2)) <= 900, "controls must fit the slide");
    await activate(rewind);
    await waitFor("Step 0");
    assert.deepEqual(await text("dd"), initial);
    await activate(advance);
    await waitFor(`Step ${steps}`);
    assert.deepEqual(await text("dd"), after);
  }
});
