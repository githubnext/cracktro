import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("adoption panels fit at 16:9 and their contents remain keyboard accessible after a run", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const root = new URL("../../../", import.meta.url);
  const server = createServer(async (req, res) => {
    let path = new URL(req.url, "http://localhost").pathname;
    if (path === "/demos/containerization/") path += "index.html";
    if (path.startsWith("/demo/")) path = `/skills/cracktro/engine/${path.slice(6)}`;
    if (path.includes("..")) return res.writeHead(400).end();
    try {
      const body = await readFile(fileURLToPath(new URL(`.${path}`, root)));
      const type = path.endsWith(".html") ? "text/html" :
        /\.(js|mjs)$/.test(path) ? "text/javascript" :
          path.endsWith(".json") ? "application/json" : "text/plain";
      res.writeHead(200, { "content-type": type, "cache-control": "no-store" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/containerization/#adoption-and-network`);
  const slide = page.locator(".adoption-network.active");
  await slide.getByText("Workers ready.", { exact: false }).waitFor();
  const panels = slide.locator(".adoption-panel");

  const assertLayout = async () => {
    const layout = await slide.evaluate(el => {
      const box = node => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, client: node.clientHeight, scroll: node.scrollHeight };
      };
      return {
        content: box(el.querySelector(".adoption-content")),
        panels: [...el.querySelectorAll(".adoption-panel")].map(box),
      };
    });
    assert.ok(layout.content.scroll <= layout.content.client + 1);
    assert.ok(layout.content.bottom <= 855, "panels leave room for the footer");
    for (const panel of layout.panels) {
      assert.ok(panel.top >= layout.content.top - 1 && panel.bottom <= layout.content.bottom + 1);
    }
  };
  await assertLayout();

  const evidence = panels.nth(0);
  const mechanism = panels.nth(1);
  const scrollWithKey = async (panel, key, edge) => {
    await panel.evaluate(el => {
      el.dataset.testScrollComplete = "false";
      el.addEventListener("scrollend", () => { el.dataset.testScrollComplete = "true"; }, { once: true });
    });
    const element = await panel.elementHandle();
    try {
      await page.keyboard.press(key);
      await page.waitForFunction(({ el, edge }) => {
        const max = el.scrollHeight - el.clientHeight;
        return el.dataset.testScrollComplete === "true" && max > 0 &&
          Math.abs(el.scrollTop - (edge === "end" ? max : 0)) <= 1;
      }, { el: element, edge }, { timeout: 5000 });
    } finally {
      await element.dispose();
    }
  };
  for (const panel of [evidence, mechanism]) {
    await panel.focus();
    assert.ok(await panel.evaluate(el => document.activeElement === el), "panel can receive keyboard focus");
    await scrollWithKey(panel, "End", "end");
    assert.equal(new URL(page.url()).hash, "#adoption-and-network");
    await scrollWithKey(panel, "Home", "home");
    assert.equal(new URL(page.url()).hash, "#adoption-and-network");
  }
  await slide.locator('input[value="fewer"]').check();
  await slide.getByRole("button", { name: "Run comparison" }).click();
  await slide.getByText("Comparison complete", { exact: false }).waitFor();
  assert.equal(await slide.locator(".adoption-routes tbody tr").count(), 8);
  await assertLayout();
  await mechanism.focus();
  if (await mechanism.evaluate(el => el.scrollTop > 1)) {
    await scrollWithKey(mechanism, "Home", "home");
  }
  await scrollWithKey(mechanism, "End", "end");
  const endVisible = await mechanism.evaluate(el => {
    const panel = el.getBoundingClientRect();
    const link = el.querySelector('a[href="./refresh/evidence.md"]').getBoundingClientRect();
    return link.top >= panel.top && link.bottom <= panel.bottom;
  });
  assert.ok(endVisible, "model and evidence links remain reachable after results are rendered");
  const ledger = mechanism.locator('a[href="./refresh/evidence.md"]');
  for (let i = 0; i < 15 && !(await ledger.evaluate(el => document.activeElement === el)); i++) {
    await page.keyboard.press("Tab");
  }
  assert.ok(await ledger.evaluate(el => document.activeElement === el), "evidence link is reachable by keyboard");
  assert.equal(new URL(page.url()).hash, "#adoption-and-network");
});
