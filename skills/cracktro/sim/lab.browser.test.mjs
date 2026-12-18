import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const chrome = findChrome();
for (const lab of ["engineering lab", "starter column", "statistics lab"]) test(`${lab}: keyboard advances, rewind, matched comparisons and worker teardown`, {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 45000,
}, async t => {
  const skill = fileURLToPath(new URL("../", import.meta.url));
  const starter = lab === "starter column", statistics = lab === "statistics lab";
  const cwd = starter ? mkdtempSync(join(tmpdir(), "cracktro-lab-")) : skill;
  if (starter) {
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    execFileSync("git", ["init", "--quiet"], { cwd });
    execFileSync(process.execPath, [join(skill, "scaffold.mjs"), "--dir", "deck"], { cwd });
  }
  const { server, url } = await startPreview({ cwd, dir: starter ? "deck" : statistics ? "sim/statistics" : "sim/lab", serve: ".", port: 0 });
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
  await send("DOM.enable");
  await send("CSS.enable");
  const loaded = new Promise(resolve => browser.on(e => {
    if (e.sessionId === sessionId && e.method === "Page.loadEventFired") resolve();
  }));
  await send("Page.navigate", { url: starter ? `${url}?motion=off#feature-simulation` : url });
  await loaded;
  const { root } = await send("DOM.getDocument");
  const nodes = async selector => (await send("DOM.querySelectorAll", {
    nodeId: root.nodeId, selector: `.stage > .ct-lab.active ${selector}`,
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
      [status] = await text("footer [role=status]");
      if (status === expected && old.every(id => !workers.has(id)) &&
          (await nodes("footer button:last-of-type[aria-disabled=false]")).length) return;
      await new Promise(resolve => setTimeout(resolve, 30));
    } while (Date.now() < end);
    assert.fail(`Expected ${expected} with fresh workers, saw ${status}`);
  };
  const controls = async () => {
    const end = Date.now() + 6000;
    do {
      const buttons = await nodes("footer button");
      if (buttons.length === 2) {
        const styles = await Promise.all(buttons.map(nodeId => send("CSS.getComputedStyleForNode", { nodeId })));
        if (styles.every(({ computedStyle }) => computedStyle.some(
          ({ name, value }) => name === "visibility" && value === "visible",
        ))) return buttons;
      }
      await new Promise(resolve => setTimeout(resolve, 30));
    } while (Date.now() < end);
    assert.fail("Expected visible lab controls on the active slide");
  };
  let old = starter ? [...workers] : [];
  const lessons = statistics ? [[3, 20], [2, 10], [2, 1, 6], [2, 1], [1, 10]] : [[1, 20], [2, 10], [2, 10], [1, 10]];
  for (const [count, steps, maxSteps] of lessons) {
    if (starter) await key("ArrowDown", 40);
    else if (old.length) await key("ArrowRight", 39);
    await waitFor("Step 0", old);
    assert.equal(workers.size, count);
    old = [...workers];
    const initial = await text("dd");
    const [advance, rewind] = await controls();
    const activate = async nodeId => {
      await send("DOM.focus", { nodeId });
      await key("Enter", 13);
    };
    await activate(advance);
    await waitFor(`Step ${steps}`);
    const after = await text("dd");
    assert.notDeepEqual(after, initial);
    assert.doesNotMatch(after.join(" "), /undefined|NaN|Infinity/);
    if (statistics) assert.ok((await nodes("dt svg[role=img][aria-label]")).length);
    if (count === 2) assert.notDeepEqual(await text("article:first-child dd"), await text("article:last-child dd"));
    const { model } = await send("DOM.getBoxModel", { nodeId: rewind });
    assert.ok(Math.max(...model.border.filter((_, i) => i % 2)) <= (starter ? 775 : 900), "controls must fit above the dock");
    await activate(rewind);
    await waitFor("Step 0");
    assert.deepEqual(await text("dd"), initial);
    await activate(advance);
    await waitFor(`Step ${steps}`);
    assert.deepEqual(await text("dd"), after);
    if (maxSteps) {
      for (let step = steps + 1; step <= maxSteps; step++) {
        await activate(advance);
        await waitFor(`Step ${step}`);
      }
      assert.deepEqual(await nodes("button[aria-disabled=true]"), [advance]);
      await activate(rewind);
      await waitFor("Step 0");
      assert.deepEqual(await text("dd"), initial);
    }
  }
});
