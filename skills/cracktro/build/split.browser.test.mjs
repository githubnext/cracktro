import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { splitDeck } from "./index.js";
import { findChrome, launch, serve } from "../perf/perf.mjs";

const chrome = findChrome();

test("split module shell waits for the runtime and sees every slide registration in order", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 30000,
}, async t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-split-browser-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "engine"), { recursive: true });
  writeFileSync(join(root, "index.html"), `<!doctype html>
<html><body>
  <script type="module" src="./engine/runtime.js"></script>
  <script type="module" src="./deck.js"></script>
</body></html>
`);
  writeFileSync(join(root, "engine/runtime.js"), `(() => {
  const ids = [];
  document.body.dataset.runtimeReady = "true";
  window.CracktroDeck = {
    slide: ({ id }) => {
      ids.push(id);
      document.body.dataset.registrations = ids.join(",");
    },
    create: () => {
      document.body.dataset.shellSaw = ids.join(",");
    },
  };
})();
`);
  writeFileSync(join(root, "deck.js"), `window.CracktroDeck.create({ slides: [
  { id: "first" },
  { id: "second" },
] });
`);

  assert.equal(splitDeck(root).changed, true);
  const server = await serve(root);
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());

  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  await send("Page.enable");
  await send("DOM.enable");
  const loaded = new Promise(resolve => browser.on(event => {
    if (event.sessionId === sessionId && event.method === "Page.loadEventFired") resolve();
  }));
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  await loaded;

  const { root: document } = await send("DOM.getDocument", { depth: -1 });
  const { nodeId } = await send("DOM.querySelector", { nodeId: document.nodeId, selector: "body" });
  const { attributes } = await send("DOM.getAttributes", { nodeId });
  const body = Object.fromEntries(
    Array.from({ length: attributes.length / 2 }, (_, index) => [attributes[index * 2], attributes[index * 2 + 1]])
  );
  assert.equal(body["data-runtime-ready"], "true");
  assert.equal(body["data-registrations"], "first,second");
  assert.equal(body["data-shell-saw"], "first,second");
});
