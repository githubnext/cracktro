import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

test("terminal controls scroll without overlapping and remain usable at 1920 × 1080", async t => {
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
  await page.goto(`http://127.0.0.1:${server.address().port}/demos/containerization/#terminal-operations`);
  const slide = page.locator(".terminal-operations.active");
  await slide.getByText(/Baseline accepted at 24 h/).waitFor();
  await page.keyboard.press("ArrowRight");

  const layout = await slide.evaluate(el => {
    const box = node => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, scroll: node.scrollHeight, client: node.clientHeight };
    };
    const controls = el.querySelector(".terminal-controls");
    return {
      controls: box(controls),
      hint: box(el.querySelector(".terminal-scroll-hint")),
      beat: box(el.querySelector(".terminal-beat")),
      prediction: box(el.querySelector(".terminal-prediction")),
      footer: box(el.querySelector(".cr-source")),
      overflow: getComputedStyle(controls).overflowY,
      tabindex: controls.getAttribute("tabindex"),
    };
  });
  assert.equal(layout.overflow, "scroll");
  assert.equal(layout.tabindex, "0");
  assert.ok(layout.controls.scroll > layout.controls.client, "controls have scrollable content");
  assert.ok(layout.hint.bottom <= layout.controls.top, "scroll hint remains visible");
  assert.ok(layout.beat.scroll <= layout.beat.client + 1, "intervention text is not clipped");
  assert.ok(layout.beat.bottom <= layout.prediction.top, "prediction does not overlap intervention");
  assert.ok(layout.controls.bottom <= layout.footer.top, "controls stay above footer");

  await slide.getByLabel("Predict the largest accumulated queue at 72 h").selectOption("gate");
  await slide.getByLabel("Vessel cranes").fill("4");
  await slide.getByRole("button", { name: "Run to 72 h" }).click();
  await slide.getByText(/Run complete/).waitFor();
  await slide.getByText(/You predicted: Export trucks at the gate/).waitFor();
  const evidence = slide.getByRole("link", { name: "Synthetic model, assumptions and limits" });
  await evidence.focus();
  const scrolled = await slide.evaluate(el => {
    const controls = el.querySelector(".terminal-controls");
    const link = el.querySelector(".terminal-model").getBoundingClientRect();
    const bounds = controls.getBoundingClientRect();
    return { top: controls.scrollTop, linkBottom: link.bottom, bottom: bounds.bottom };
  });
  assert.ok(scrolled.top > 0, "lower controls are reachable");
  assert.ok(scrolled.linkBottom <= scrolled.bottom + 1, "focused model link is visible");
});
