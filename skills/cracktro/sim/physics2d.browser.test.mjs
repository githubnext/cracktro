import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";
import physics from "../engine/physics2d.js";

const chrome = findChrome();
test("motion lab compares falls, collisions, joints and pulleys in one worker per visit", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 45000,
}, async t => {
  const { server, url } = await startPreview({
    cwd: fileURLToPath(new URL("../", import.meta.url)), dir: "sim/examples", serve: ".", port: 0,
  });
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  await send("Page.enable");
  const workers = new Set();
  browser.on(({ method, params }) => {
    if (method === "Target.attachedToTarget" && params.targetInfo.type === "worker") workers.add(params.sessionId);
    if (method === "Target.detachedFromTarget") workers.delete(params.sessionId);
  });
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  const loaded = new Promise(resolve => browser.on(e => {
    if (e.sessionId === sessionId && e.method === "Page.loadEventFired") resolve();
  }));
  await send("Page.navigate", { url });
  await loaded;
  const { root } = await send("DOM.getDocument");
  const nodes = async selector => (await send("DOM.querySelectorAll", {
    nodeId: root.nodeId, selector: `.lab.active ${selector}`,
  })).nodeIds;
  const text = async selector => Promise.all((await nodes(selector)).map(async nodeId =>
    (await send("DOM.describeNode", { nodeId, depth: 1 })).node.children[0]?.nodeValue));
  const click = async selector => {
    const [nodeId] = await nodes(selector);
    const { model: { content: box } } = await send("DOM.getBoxModel", { nodeId });
    const point = { x: (box[0] + box[4]) / 2, y: (box[1] + box[5]) / 2, button: "left", clickCount: 1 };
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { ...point, type });
  };
  const key = async (name, code) => {
    for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code });
  };
  const until = async (predicate, message) => {
    const end = Date.now() + 7000;
    do {
      if (await predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 50));
    } while (Date.now() < end);
    assert.fail(message);
  };
  const finish = phrase => until(async () => (await text("[role=status]"))[0]?.includes(phrase), `Expected ${phrase}`);
  const checkMath = async law => {
    await click("button[aria-haspopup=dialog]");
    const selector = `dialog[open] math[alttext="${law.math}"]`;
    const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
    assert.ok(nodeId, `missing MathML for ${law.lean}`);
    await key("Escape", 27);
    await until(async () => !(await send("DOM.querySelector", { nodeId: root.nodeId, selector: "dialog[open]" })).nodeId,
      "The math panel did not close");
  };
  await finish("land together");
  const [first] = workers;
  assert.equal(workers.size, 1);
  const x = async () => (await send("DOM.getBoxModel", { nodeId: (await nodes("circle"))[1] })).model.content[0];
  const slow = await x();
  await click("input");
  await finish("land together");
  assert.ok(await x() > slow + 150);
  assert.deepEqual(await text(".reading b"), ["177 px", "177 px"]);
  await checkMath(physics.laws.position);

  await key("ArrowRight", 39);
  await finish("equal mass");
  assert.equal(workers.size, 1);
  assert.ok(!workers.has(first));
  assert.deepEqual(await text(".reading b"), ["0 px/s", "330 px/s"]);
  await click("input");
  await finish("rebounds");
  assert.deepEqual(await text(".reading b"), ["-330 px/s", "0 px/s"]);
  await checkMath(physics.laws.impulse);

  const [second] = workers;
  await key("ArrowRight", 39);
  await finish("follows A down");
  assert.equal(workers.size, 1);
  assert.ok(!workers.has(second));
  assert.deepEqual(await text(".reading b"), ["60 px/s", "60 px/s"]);
  const link = async () => (await send("DOM.getAttributes", { nodeId: (await nodes("main svg path"))[0] })).attributes;
  assert.ok((await link()).includes("M500 230 L500 370"));
  await checkMath(physics.laws.project);
  await click("input");
  await finish("B rises");
  assert.deepEqual(await text(".reading b"), ["60 px/s", "-60 px/s"]);
  assert.ok((await link()).some(value => /^M300 230 .*V230$/.test(value)));
  await checkMath(physics.laws.rope);
});
