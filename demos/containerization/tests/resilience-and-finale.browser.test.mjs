import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("finale prediction and accepted outcomes fit at 1920 × 1080", async t => {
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
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/containerization/#resilience-and-finale`);
  const slide = page.locator(".resilience-finale.active");
  await slide.getByText(/Both same-seed workers are ready/).waitFor();

  async function checkLayout() {
    const layout = await slide.evaluate(el => {
      const box = node => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, scroll: node.scrollHeight, client: node.clientHeight };
      };
      return {
        content: box(el.querySelector(".cr-content")),
        items: [...el.querySelectorAll(".resilience-zoom, .resilience-panel, .resilience-question, .resilience-actions, .resilience-result, .resilience-table, .resilience-model")].map(node => ({
          name: node.className || node.tagName,
          ...box(node),
        })),
        rows: [...el.querySelectorAll("tbody")].map(body => body.rows.length),
      };
    });
    assert.deepEqual(layout.rows, [2, 6]);
    for (const item of layout.items) {
      assert.ok(item.top >= layout.content.top - 1 && item.bottom <= layout.content.bottom + 1,
        `${item.name} extends outside content: ${JSON.stringify(layout)}`);
    }
    assert.ok(layout.content.scroll <= layout.content.client + 1, `content fits its allocated grid row: ${JSON.stringify(layout)}`);
  }

  for (const [index, choice] of ["Hub-only", "Backup route R", "Same backlog"].entries()) {
    if (index) {
      await slide.getByRole("button", { name: "Reset" }).click();
      await slide.getByText(/Reset complete/).waitFor();
    }
    await slide.getByLabel(choice, { exact: true }).check();
    await slide.getByRole("button", { name: "Compare configurations" }).click();
    await slide.getByText(/Comparison complete from accepted/).waitFor();
    await checkLayout();
  }
  await slide.locator("h1").click();
  for (let step = 0; step < 4; step++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => window.CracktroDeck.deck().whenSettled({ timeout: 10000 }));
    await checkLayout();
  }
  assert.match(await slide.locator(".resilience-stage").textContent(), /Network view/);
});
