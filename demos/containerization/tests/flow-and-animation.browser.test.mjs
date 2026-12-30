import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

const MIME = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".glsl", "text/plain; charset=utf-8"],
]);

function contentTypeFor(pathname) {
  for (const [ext, type] of MIME) {
    if (pathname.endsWith(ext)) return type;
  }
  return "text/plain; charset=utf-8";
}

async function startDeckServer(t) {
  const root = new URL("../../../", import.meta.url);
  const server = createServer(async (req, res) => {
    let pathname = new URL(req.url, "http://localhost").pathname;
    if (pathname === "/demos/containerization/") pathname += "index.html";
    if (pathname.startsWith("/demo/")) pathname = `/skills/cracktro/engine/${pathname.slice(6)}`;
    if (pathname.includes("..")) return res.writeHead(400).end();
    try {
      const body = await readFile(fileURLToPath(new URL(`.${pathname}`, root)));
      res.writeHead(200, { "content-type": contentTypeFor(pathname) }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}/demos/containerization/`;
}

test("ArrowRight walks every slide's simulation scenarios and does not get trapped by focused controls", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const baseUrl = await startDeckServer(t);
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.goto(`${baseUrl}#before-the-box`);
  await page.locator(".before-box.active").waitFor();

  const advance = async () => {
    await page.keyboard.press("ArrowRight");
  };

  // Slide 1: before-the-box (3 steps -> slide 2) — focus a prediction button first to ensure ArrowRight is not swallowed
  await page.locator(".before-box.active button").first().focus();
  for (let step = 1; step <= 3; step++) {
    await advance();
    assert.equal(new URL(page.url()).hash || "#before-the-box", "#before-the-box");
  }
  await advance();
  await page.locator(".shared-interface.active").waitFor();

  // Slide 2: shared-interface — focus an inspection button first to ensure ArrowRight is not swallowed
  await page.locator(".shared-interface.active button[data-inspection]").first().focus();
  await advance();
  await page.waitForFunction(() =>
    /Separated corner interfaces/.test(document.querySelector(".shared-interface.active figure")?.textContent || ""));
  await advance();
  await page.waitForFunction(() =>
    /Contact markers move toward the selected interfaces/.test(document.querySelector(".shared-interface.active figure")?.textContent || ""));
  await advance();
  await page.locator(".paired-experiment.active").waitFor();

  // Slide 3: paired-experiment — 3 scenario runs (baseline 3/2/30 -> bottleneck 1/1/12 -> expanded 6/4/60)
  const paired = page.locator(".paired-experiment.active");
  await paired.getByText(/Workers ready/).waitFor();
  await advance();
  await paired.getByText(/Eight synthetic pairs complete/).waitFor();
  assert.equal(await paired.getByLabel("Cranes for both modes").inputValue(), "3");

  await advance();
  await page.waitForFunction(() =>
    document.querySelector('.paired-experiment.active input[aria-label="Cranes for both modes"]')?.value === "1" &&
    /Eight synthetic pairs complete/.test(document.querySelector(".paired-experiment.active .cr-status")?.textContent || ""));

  await advance();
  await page.waitForFunction(() =>
    document.querySelector('.paired-experiment.active input[aria-label="Cranes for both modes"]')?.value === "6" &&
    /Eight synthetic pairs complete/.test(document.querySelector(".paired-experiment.active .cr-status")?.textContent || ""));

  await advance();
  await page.locator(".terminal-operations.active").waitFor();

  // Slide 4: terminal-operations — 4 steps (intervention -> 72h baseline -> 72h surge/outage -> 72h relief)
  const terminal = page.locator(".terminal-operations.active");
  await terminal.getByText(/Baseline accepted at 24 h/).waitFor();
  await advance();
  await page.waitForFunction(() =>
    /Step 2 · Intervention/.test(document.querySelector(".terminal-operations.active .terminal-beat")?.textContent || ""));
  await advance();
  await page.waitForFunction(() =>
    /Step 3 · Baseline 72 h/.test(document.querySelector(".terminal-operations.active .terminal-beat")?.textContent || "") &&
    /accepted time 72 h/.test(document.querySelector(".terminal-operations.active .terminal-readouts")?.textContent || ""));
  await advance();
  await page.waitForFunction(() =>
    /Step 4 · Disruption/.test(document.querySelector(".terminal-operations.active .terminal-beat")?.textContent || "") &&
    document.querySelector(".terminal-operations.active #terminal-crane-outage")?.checked === true);
  await advance();
  await page.waitForFunction(() =>
    /Step 5 · Relief/.test(document.querySelector(".terminal-operations.active .terminal-beat")?.textContent || "") &&
    document.querySelector(".terminal-operations.active #terminal-cranes")?.value === "4");

  await advance();
  await page.locator(".adoption-network.active").waitFor();

  // Slide 5: adoption-and-network — focus <select>, ensure ArrowRight still advances through closure -> alternate
  const adoption = page.locator(".adoption-network.active");
  await adoption.getByText(/Workers ready/).waitFor();
  await adoption.getByLabel("Network question").focus();
  await advance();
  await adoption.getByText(/Comparison complete from accepted worker snapshots/).waitFor();
  assert.match(await adoption.locator(".adoption-results").textContent(), /no alternate route/i);

  await advance();
  await page.waitForFunction(() =>
    /alternate route enabled/i.test(document.querySelector(".adoption-network.active .adoption-results")?.textContent || ""));

  await advance();
  await page.locator(".trade-evidence.active").waitFor();

  // Slide 6: trade-evidence — 2 reveal steps
  await page.locator(".trade-evidence.active button[data-comparison]").first().focus();
  await advance();
  await page.waitForFunction(() => !document.querySelector(".trade-evidence.active .trade-reveal div")?.hidden);
  await advance();
  await advance();
  await page.locator(".uneven-geography.active").waitFor();

  // Slide 7: uneven-geography — focus <select>, ensure ArrowRight advances through closure -> alternate
  const geography = page.locator(".uneven-geography.active");
  await geography.getByText(/Workers ready/).waitFor();
  await geography.getByLabel("Hub and route scenario").focus();
  await advance();
  await geography.getByText(/Comparison complete from accepted worker snapshots/).waitFor();
  assert.match(await geography.locator(".geography-table").first().textContent(), /no alternate route/i);

  await advance();
  await page.waitForFunction(() =>
    /route R enabled/i.test(document.querySelector(".uneven-geography.active .geography-table")?.textContent || ""));

  await advance();
  await page.locator(".resilience-finale.active").waitFor();

  // Slide 8: resilience-and-finale — 4 zoom steps + 2 worker simulation steps (hubOnly -> backup route R)
  const finale = page.locator(".resilience-finale.active");
  await finale.getByText(/Both same-seed workers are ready/).waitFor();
  for (let step = 1; step <= 4; step++) {
    await advance();
  }
  await finale.getByRole("button", { name: "Reset" }).focus();
  await advance();
  await page.waitForFunction(() =>
    /hub-only/i.test(document.querySelector(".resilience-finale.active .resilience-result")?.textContent || ""));
  await advance();
  await page.waitForFunction(() =>
    /backup route R/i.test(document.querySelector(".resilience-finale.active .resilience-result")?.textContent || ""));

  assert.deepEqual(errors, []);
});

test("native 3D port scenes animate under full motion and stay still under reduced motion", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const baseUrl = await startDeckServer(t);
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());

  const waitFrames = (page, count) => page.evaluate(target => new Promise(resolve => {
    let seen = 0;
    const tick = () => (++seen >= target ? resolve() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  }), count);

  const sampleCanvasDelta = async (reducedMotion, hash, selector) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion });
    try {
      await page.goto(`${baseUrl}?motion=${reducedMotion === "reduce" ? "0" : "1"}${hash}`);
      await page.locator(`${selector} [data-rendered] canvas`).waitFor();
      if (hash === "#terminal-operations") {
        await page.locator(selector).getByText(/Baseline accepted at 24 h/).waitFor();
      } else {
        await page.evaluate(() => window.CracktroDeck.deck().whenSettled());
      }
      await waitFrames(page, 6);
      const first = await page.locator(`${selector} canvas`).screenshot();
      await waitFrames(page, 28);
      const second = await page.locator(`${selector} canvas`).screenshot();
      let diffBytes = Math.abs(first.length - second.length);
      const len = Math.min(first.length, second.length);
      for (let i = 0; i < len; i++) {
        if (first[i] !== second[i]) diffBytes++;
      }
      return {
        diffBytes,
        reduced: await page.evaluate(() => window.CracktroDeck.deck().motionState().reduced),
      };
    } finally {
      await page.close();
    }
  };

  for (const [hash, selector] of [
    ["#before-the-box", ".before-box.active"],
    ["#terminal-operations", ".terminal-operations.active"],
  ]) {
    const live = await sampleCanvasDelta("no-preference", hash, selector);
    assert.equal(live.reduced, false, `${hash} should run in full-motion mode`);
    assert.ok(live.diffBytes > 0, `${hash} native 3D canvas should animate across frames`);

    const still = await sampleCanvasDelta("reduce", hash, selector);
    assert.equal(still.reduced, true, `${hash} should honor prefers-reduced-motion: reduce`);
    assert.equal(still.diffBytes, 0, `${hash} native 3D canvas should remain still under reduced motion`);
  }
});
