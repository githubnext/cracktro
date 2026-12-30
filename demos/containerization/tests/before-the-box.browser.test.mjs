import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("the opening scene and revealed prediction fit, with a scrollable narrow layout", async t => {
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
      const type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : "text/plain";
      res.writeHead(200, { "content-type": type }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  const url = `http://127.0.0.1:${server.address().port}/demos/containerization/#before-the-box`;
  await page.goto(url);
  const slide = page.locator(".before-box.active");
  await slide.getByRole("button", { name: "Sorting and staging" }).click();
  await slide.getByRole("button", { name: "Reveal the explanation" }).click();
  await slide.locator(".before-explanation").waitFor();
  const bounds = await slide.evaluate(el => {
    const box = selector => {
      const node = el.querySelector(selector);
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height, scroll: node.scrollHeight, client: node.clientHeight };
    };
    return Object.fromEntries([".cr-content", ".before-figure", ".cr-visual", ".before-controls", ".cr-evidence", ".cr-source"].map(s => [s, box(s)]));
  });
  const content = bounds[".cr-content"];
  for (const selector of [".before-figure", ".before-controls", ".cr-evidence"]) {
    assert.ok(bounds[selector].top >= content.top - 1 && bounds[selector].bottom <= content.bottom + 1, selector);
  }
  assert.ok(bounds[".cr-visual"].height > 200);
  assert.ok(bounds[".before-controls"].scroll <= bounds[".before-controls"].client + 1);
  assert.ok(content.bottom <= bounds[".cr-source"].top);
  const toolbar = await page.getByRole("button", { name: "Zoom", exact: true }).boundingBox();
  assert.ok(toolbar && bounds[".cr-source"].bottom < toolbar.y);

  await page.setViewportSize({ width: 390, height: 844 });
  const region = slide.getByRole("region", { name: "Cargo scene and prediction" });
  await slide.getByRole("link", { name: "Model and source limitations" }).focus();
  const narrow = await region.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const link = el.querySelector(".cr-evidence").getBoundingClientRect();
    return { scroll: el.scrollHeight, client: el.clientHeight, top: el.scrollTop, linkBottom: link.bottom, bottom: rect.bottom };
  });
  assert.ok(narrow.scroll > narrow.client && narrow.top > 0);
  assert.ok(narrow.linkBottom <= narrow.bottom + 1, "focused evidence remains reachable");
});
