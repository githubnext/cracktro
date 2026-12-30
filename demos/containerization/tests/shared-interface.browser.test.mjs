import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("shared interface content stays above its footer at 1920 × 1080", async t => {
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
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/containerization/#shared-interface`);
  const slide = page.locator(".shared-interface.active");
  await slide.getByRole("button", { name: "Stacking · ship" }).click();
  await slide.getByText(/Stacking depends on compatible corner geometry/).waitFor();

  const stages = [
    "Whole corner:",
    "Separated corner interfaces:",
    "Contact markers move toward",
  ];
  for (let step = 0; step < stages.length; step++) {
    if (step) await page.keyboard.press("ArrowRight");
    await slide.getByText(stages[step], { exact: false }).waitFor();
    const layout = await slide.evaluate(el => {
      const box = node => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, scroll: node.scrollHeight, client: node.clientHeight };
      };
      const content = el.querySelector(".cr-content");
      return {
        content: box(content),
        children: [...content.querySelectorAll(".interface-figure > *, .interface-controls > *")].map(box),
        footer: box(el.querySelector(".cr-source")),
      };
    });
    assert.ok(layout.content.scroll <= layout.content.client + 1, "content does not overflow");
    for (const child of layout.children) {
      assert.ok(child.top >= layout.content.top - 1 && child.bottom <= layout.content.bottom + 1);
    }
    assert.ok(layout.content.bottom <= layout.footer.top + 1, "footer does not overlap content");
    assert.ok(layout.footer.scroll <= layout.footer.client + 1, "footer is not clipped");
    assert.ok(layout.footer.bottom <= 1080, "footer stays inside the viewport");
  }
});
