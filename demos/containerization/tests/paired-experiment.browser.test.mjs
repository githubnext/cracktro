import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("completed paired experiment fits above the footer at 1920 × 1080", async t => {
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
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/containerization/#paired-experiment`);
  const slide = page.locator(".paired-experiment.active");
  await slide.getByRole("button", { name: "Run 8 pairs" }).click();
  await slide.getByText(/Eight synthetic pairs complete/).waitFor();

  const layout = await slide.evaluate(el => {
    const box = node => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, scroll: node.scrollHeight, client: node.clientHeight };
    };
    const title = el.querySelector("h1");
    const content = el.querySelector(".cr-content");
    return {
      title: { height: title.clientHeight, lineHeight: parseFloat(getComputedStyle(title).lineHeight) },
      content: box(content),
      children: [...content.querySelectorAll(".paired-results > *, .paired-findings > *, .cr-controls > *")].map(box),
      footer: box(el.querySelector(".cr-source")),
      outcomes: [...el.querySelectorAll(".paired-outcomes")].map(node => node.textContent),
      rows: el.querySelectorAll("tbody tr").length,
    };
  });
  assert.ok(layout.title.height <= layout.title.lineHeight + 1, "title occupies one line");
  assert.ok(layout.content.scroll <= layout.content.client + 1, "content does not overflow");
  for (const child of layout.children) {
    assert.ok(child.top >= layout.content.top - 1 && child.bottom <= layout.content.bottom + 1);
  }
  assert.ok(layout.content.bottom <= layout.footer.top + 1, "footer does not overlap content");
  assert.ok(layout.footer.bottom <= 1080, "footer stays inside the viewport");
  assert.equal(layout.rows, 8);
  assert.ok(layout.outcomes.every(text => /modeled crew-hours.*vessel turnaround.*cargo units departed/.test(text)));
});
