// Real-browser checks of engine/room.js on the demo deck (room/examples) served by serve.mjs --room: the presenter
// token leaves the address bar, the presence pill counts participants live, clicking it opens the join dialog (QR code,
// URL, grouped 6-character join code, recent GitHub handles as text with their avatars), the dialog keeps deck keys while open and closes with
// Esc, a linked window's message opens and closes it, New join code rotates the key and code, the pill stays visible on
// a tour but not in an embed, and a window without the token still shows the count. Needs Chrome or Chromium.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const chrome = findChrome();

const grouped = (/** @type {string} */ code) => `${code.slice(0, 3)} ${code.slice(3)}`;
async function join(base, key, login, field = "key") {
  const res = await fetch(new URL("/api/join", base), {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ [field]: key, login, resolved: true }),
  });
  return { status: res.status, body: await res.json() };
}

test("presence pill opens the join dialog and tracks who joined", { skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)", timeout: 120000 }, async t => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  const browser = launch(/** @type {string} */ (chrome), []);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.errors = []; addEventListener("error", e => errors.push(e.message)); addEventListener("unhandledrejection", e => errors.push(String(e.reason)));` });
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: preview.presenter });
    await loaded;
    const evaluate = async (/** @type {string} */ expression) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    const until = async (/** @type {string} */ expression, label) => {
      for (const end = Date.now() + 10000; Date.now() < end; await new Promise(r => setTimeout(r, 50))) if (await evaluate(expression)) return;
      assert.fail(`timed out waiting for ${label}: ${await evaluate(`document.querySelector(".crr-pill")?.textContent`)}`);
    };
    const key = async (/** @type {string} */ k, code) => {
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: { Escape: 27, ArrowRight: 39 }[k] });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: { Escape: 27, ArrowRight: 39 }[k] });
    };
    await evaluate(`CracktroDeck.deck().whenSettled({ timeout: 20000 })`);

    // the token moves to sessionStorage and out of the address bar
    assert.equal(await evaluate(`location.href.includes("room=")`), false);
    assert.equal(await evaluate(`sessionStorage.getItem("cracktro.room.host")`), preview.room.room.hostToken);
    await until(`document.querySelector(".crr-pill")?.textContent === "0 joined"`, "the pill to go live");
    assert.equal(await evaluate(`CracktroRoom.status()`), "live");

    const base = preview.room.join, firstKey = preview.room.room.joinKey(), firstCode = preview.room.room.joinCode();
    assert.equal((await join(base, firstKey, "Ada")).status, 200);
    assert.equal((await join(base, firstCode.toLowerCase(), "<img src=x onerror=x>", "code")).status, 400, "only GitHub usernames join");
    assert.equal((await join(base, firstCode.toLowerCase(), "grace-h", "code")).status, 200);
    assert.equal((await join(base, firstKey, "ADA")).status, 409, "a username joins once");
    assert.equal((await join(base, firstKey, "ducky")).status, 200);
    assert.equal((await join(base, firstKey, "Ducky")).status, 200, "anonymous names join any number of times");
    await until(`document.querySelector(".crr-pill").textContent === "4 joined"`, "four participants");
    assert.match(await evaluate(`document.querySelector(".crr-pill").getAttribute("aria-label")`), /4 people joined\. Open the join dialog/);

    await evaluate(`document.querySelector(".crr-pill").click()`);
    assert.equal(await evaluate(`document.querySelector("dialog.crr-join").open`), true);
    const dialog = await evaluate(`(() => { const d = document.querySelector("dialog.crr-join"); return {
      title: d.querySelector("h2").textContent, url: d.querySelector(".crr-url").textContent, code: d.querySelector(".crr-code").textContent,
      count: d.querySelector(".crr-count").textContent, nicks: [...d.querySelectorAll(".crr-nicks li")].map(li => li.textContent),
      images: [...d.querySelectorAll(".crr-nicks img")].map(img => img.getAttribute("src")), path: d.querySelector(".crr-qr path").getAttribute("d").length,
      focus: document.activeElement.textContent }; })()`);
    assert.deepEqual(dialog, {
      title: "Join the room", url: base.replace(/\/$/, ""), code: grouped(firstCode), count: "4people joined (room for 500)",
      nicks: ["Ducky", "Ducky", "@grace-h", "@Ada"],
      images: [...Array(2).fill(new URL("/engine/assets/avatars/ducky.jpg", preview.url).href),
        "https://avatars.githubusercontent.com/grace-h?s=96", "https://avatars.githubusercontent.com/Ada?s=96"], path: dialog.path, focus: "Close",
    });
    assert.ok(dialog.path > 100, "QR path drawn");

    // The QR code decodes to the join URL where the browser ships a barcode detector.
    const decoded = await evaluate(`(async () => {
      if (typeof BarcodeDetector !== "function" || !(await BarcodeDetector.getSupportedFormats()).includes("qr_code")) return null;
      const svg = document.querySelector(".crr-qr"), xml = new XMLSerializer().serializeToString(svg.cloneNode(true));
      const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml.replace("<svg", '<svg width="400" height="400"').replace(/<rect /, '<rect fill="#fff" ').replace(/<path /, '<path fill="#000" '));
      await img.decode();
      const c = Object.assign(document.createElement("canvas"), { width: 400, height: 400 }); c.getContext("2d").drawImage(img, 0, 0);
      return (await new BarcodeDetector({ formats: ["qr_code"] }).detect(c))[0]?.rawValue ?? "";
    })()`);
    if (decoded === null) t.diagnostic("BarcodeDetector has no QR support here; QR decoding not checked");
    else assert.equal(decoded, preview.room.room.joinURL());

    // deck keys stay with the dialog; Esc closes it
    const before = await evaluate(`CracktroDeck.deck().current()`);
    await key("ArrowRight", "ArrowRight");
    assert.equal(await evaluate(`CracktroDeck.deck().current()`), before, "ArrowRight does not change slides behind the dialog");
    await key("Escape", "Escape");
    assert.equal(await evaluate(`document.querySelector("dialog.crr-join").open`), false);
    await key("ArrowRight", "ArrowRight");
    await evaluate(`CracktroDeck.deck().whenSettled({ timeout: 20000 })`);
    assert.equal(await evaluate(`CracktroDeck.deck().current()`), before + 1, "deck keys work again once closed");

    // a linked window (same deck path) opens and closes the same dialog, and hears local closes without echoes
    assert.equal(await evaluate(`(async () => {
      const peer = new BroadcastChannel("cracktro-room:" + location.pathname), heard = [];
      peer.onmessage = e => heard.push(e.data.open);
      peer.postMessage({ t: "join", open: true });
      await new Promise(r => setTimeout(r, 100));
      const opened = document.querySelector("dialog.crr-join").open;
      document.querySelector(".crr-close").click();
      await new Promise(r => setTimeout(r, 100));
      peer.postMessage({ t: "join", open: true });
      await new Promise(r => setTimeout(r, 100));
      peer.postMessage({ t: "join", open: false });
      await new Promise(r => setTimeout(r, 100));
      peer.close();
      return JSON.stringify([opened, heard, document.querySelector("dialog.crr-join").open]);
    })()`), JSON.stringify([true, [false], false]));

    // New join code rotates the key and code: the dialog shows the new code and the old ones stop working
    await evaluate(`CracktroRoom.openJoin()`);
    await evaluate(`[...document.querySelectorAll(".crr-actions button")].find(b => b.textContent === "New join code").click()`);
    await until(`document.querySelector(".crr-code").textContent !== ${JSON.stringify(grouped(firstCode))}`, "the rotated code");
    assert.equal(await evaluate(`document.querySelector(".crr-code").textContent`), grouped(preview.room.room.joinCode()));
    assert.equal((await join(base, firstKey, "Late")).status, 403);
    assert.equal((await join(base, firstCode, "Late", "code")).status, 403);
    await evaluate(`CracktroRoom.closeJoin()`);

    // the pill is slide chrome: it stays on a tour (below the tour panel) but leaves embeds and recordings alone
    const shown = (/** @type {string} */ mode) => {
      if (!/^[a-z]+$/.test(mode)) throw new Error(`unexpected mode ${mode}`);
      return evaluate(`(() => { document.body.classList.add("${mode}");
      const pill = document.querySelector(".crr-pill"), r = pill.getBoundingClientRect(), shown = getComputedStyle(pill).display !== "none";
      document.body.classList.remove("${mode}"); return shown && r.width > 0; })()`);
    };
    assert.equal(await shown("touring"), true);
    assert.equal(await shown("kiosk"), true);
    assert.equal(await shown("embed"), false);
    assert.equal(await shown("rec"), false);
    assert.deepEqual(await evaluate(`errors`), []);

    // a window opened without the presenter token (no sessionStorage) shows the count but no join code
    const other = await browser.send("Target.createTarget", { url: "about:blank", newWindow: true });
    const { sessionId: s2 } = await browser.send("Target.attachToTarget", { targetId: other.targetId, flatten: true });
    await browser.send("Page.enable", {}, s2);
    const loaded2 = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === s2 && e.method === "Page.loadEventFired") done(undefined); }));
    await browser.send("Page.navigate", { url: preview.url }, s2);
    await loaded2;
    const evaluate2 = async (/** @type {string} */ expression) => (await browser.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, s2)).result.value;
    let locked;
    for (const end = Date.now() + 10000; Date.now() < end; await new Promise(r => setTimeout(r, 50))) {
      locked = await evaluate2(`(() => { const p = document.querySelector(".crr-pill"); return p && { text: p.textContent, status: CracktroRoom.status(),
        token: sessionStorage.getItem("cracktro.room.host") }; })()`);
      if (locked) break;
    }
    assert.deepEqual(locked, { text: "4 joined", status: "locked", token: null });
    assert.deepEqual(await evaluate2(`(() => { CracktroRoom.openJoin(); const d = document.querySelector("dialog.crr-join");
      return { open: d.open, locked: d.classList.contains("crr-locked"), code: d.querySelector(".crr-code").textContent,
        hint: getComputedStyle(d.querySelector(".crr-hint")).display !== "none", qr: getComputedStyle(d.querySelector(".crr-qr")).display }; })()`),
      { open: true, locked: true, code: "", hint: true, qr: "none" });
    await browser.send("Target.closeTarget", { targetId: other.targetId });
  } finally {
    await browser.close();
    preview.server.close();
  }
});
