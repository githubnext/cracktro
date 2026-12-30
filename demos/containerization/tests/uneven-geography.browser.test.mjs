import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("evidence and caveats remain keyboard accessible after the comparison at 1920 × 1080", async t => {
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
      const type = path.endsWith(".html") ? "text/html" : /\.(js|mjs)$/.test(path) ? "text/javascript" : "text/plain";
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
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/containerization/#uneven-geography`);
  const slide = page.locator(".uneven-geography.active");
  await slide.getByText(/Workers ready/).waitFor();
  await slide.getByLabel("fewer units").check();
  await slide.getByRole("button", { name: "Run comparison" }).click();
  await slide.getByText(/Comparison complete from accepted worker snapshots/).waitFor();

  const region = slide.getByRole("region", {
    name: "A model can show where pressure moves",
    description: /Scroll evidence and sources/,
  });
  const layout = await slide.evaluate(el => {
    const panel = el.querySelector(".geography-evidence");
    const scroll = el.querySelector(".geography-evidence-scroll");
    const hint = el.querySelector(".geography-scroll-hint");
    return {
      panel: panel.getBoundingClientRect().toJSON(),
      scroll: scroll.getBoundingClientRect().toJSON(),
      hint: hint.getBoundingClientRect().toJSON(),
      scrollHeight: scroll.scrollHeight,
      clientHeight: scroll.clientHeight,
      overflow: getComputedStyle(scroll).overflowY,
      rows: el.querySelectorAll("tbody tr").length,
    };
  });
  assert.equal(layout.rows, 8);
  assert.equal(layout.overflow, "scroll");
  assert.ok(layout.scrollHeight > layout.clientHeight);
  assert.ok(layout.panel.bottom <= 1080 && layout.scroll.bottom <= layout.panel.bottom);
  assert.ok(layout.hint.bottom <= layout.scroll.top);
  await region.focus();
  await page.keyboard.press("End");
  await page.waitForFunction(() => {
    const el = document.querySelector(".uneven-geography.active .geography-evidence-scroll");
    return el && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  });
  const lastLink = slide.getByRole("link", { name: "Evidence ledger and unavailable sources" });
  const end = await region.evaluate(el => ({
    top: el.scrollTop,
    bottom: el.getBoundingClientRect().bottom,
    lastBottom: el.querySelector(".geography-sources a:last-child").getBoundingClientRect().bottom,
  }));
  assert.ok(end.top > 0, "End scrolls the focused region instead of changing slide");
  assert.ok(end.lastBottom <= end.bottom + 1, "last evidence link is exposed");
  assert.equal(await slide.count(), 1);
  await lastLink.focus();
  assert.ok(await lastLink.isVisible());
  await region.focus();
  await page.keyboard.press("Home");
  await page.waitForFunction(() => document.querySelector(".uneven-geography.active .geography-evidence-scroll")?.scrollTop === 0);
  assert.equal(await region.evaluate(el => el.scrollTop), 0);
});
