import assert from "node:assert/strict";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { findChrome, launch, serve } from "../perf/perf.mjs";
import { iconBundle } from "../icons/bundle.mjs";

const chrome = findChrome();
for (const study of ["cracktro3d", "shaders", "infrastructure"]) for (const mode of ["webgl", "disabled", "forced-colors"]) {
  const checks = study === "infrastructure" ? "icon billboards, texture reuse and walkthrough" : "resources, replay, navigation, capture and PDF";
  test(mode === "webgl" ? `${study}: ${checks}` : `${study} demos retain accessible fallback: ${mode}`,
    { skip: !chrome && "Chrome/Chromium not found", timeout: 60000 }, async t => {
      if (study === "infrastructure") {
        const examples = new URL("../cracktro3d/examples/", import.meta.url);
        const source = await readFile(new URL("deck/infrastructure.js", examples), "utf8");
        const bundle = new URL("infrastructure-icons.js", examples);
        try {
          await writeFile(bundle, iconBundle(source), { flag: "wx" });
          t.after(() => unlink(bundle));
        } catch (error) {
          if (error.code !== "EEXIST") throw error;
        }
      }
      const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
      t.after(() => server.close());
      const browser = launch(chrome, mode === "disabled" ? ["--disable-webgl"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
      t.after(() => browser.close());
      const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
      const send = (method, params) => browser.send(method, params, sessionId);
      await send("Emulation.setEmulatedMedia", { features: [
        { name: "prefers-reduced-motion", value: "reduce" },
        { name: "forced-colors", value: mode === "forced-colors" ? "active" : "none" },
      ] });
      await browser.send("Browser.setDownloadBehavior", { behavior: "deny" });
      const url = `http://127.0.0.1:${server.address().port}/engine/cracktro3d.browser.fixture.html`;
      await send("Page.navigate", { url: `${url}?study=${study}${mode === "webgl" ? "" : "&fallback"}` });
      const deadline = Date.now() + 45000;
      while (Date.now() < deadline) {
        await delay(100);
        const { root } = await send("DOM.getDocument", { depth: 3 });
        const body = root.children.find(n => n.nodeName === "HTML")?.children.find(n => n.nodeName === "BODY");
        const attributes = body?.children.find(n => n.nodeName === "OUTPUT")?.attributes;
        if (!attributes?.includes("data-status")) continue;
        assert.equal(attributes[attributes.indexOf("data-status")+1], "ok");
        return;
      }
      assert.fail(`${study} fixture did not finish`);
    });
}
