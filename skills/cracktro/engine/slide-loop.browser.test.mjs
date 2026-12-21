import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CORE_ENGINE } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

for (const transport of ["transfer", "sab"]) test(`slide-local graphs isolate names and retain authored hooks (${transport})`, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const dir = await mkdtemp(join(tmpdir(), "cracktro-loop-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const name of [...CORE_ENGINE, "slide-loop.browser.fixture.js", "slide-loop.browser.fixture.html"])
    await cp(join(import.meta.dirname, name), join(dir, name.endsWith(".html") ? "index.html" : name));
  const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
  if (transport === "sab") server.prependListener("request", (_, res) => {
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(5000);
  const errors = [];
  t.after(() => { if (errors.length) t.diagnostic(errors.join("\n")); });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(url);
  assert.equal(await page.locator("html").getAttribute("data-transport"), transport);
  await page.locator('.active.legacy[data-ticked="true"]').waitFor();
  assert.equal(page.workers().length, 0);
  await page.keyboard.press("Alt+ArrowRight");
  await page.locator('.active.first[data-sample="1"][style*="--reveal: 1"]').waitFor();
  const [firstWorker] = page.workers();
  assert.equal(page.workers().length, 1);
  assert.equal(await page.locator(".first > h1:only-child").count(), 1);
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator(".first").getAttribute("data-clicked"), "yes");
  await page.locator("#snapshot").dispatchEvent("click");
  await page.locator("#snapshot").filter({ hasText: "0.5" }).waitFor({ state: "attached" });
  assert.equal(await page.locator(".first").getAttribute("data-exported"), "0.5");
  await page.keyboard.press("Alt+ArrowRight");
  await page.locator('.active.second[style*="--seconds: 0.1"]').waitFor();
  assert.equal(page.workers().length, 1);
  assert.notEqual(page.workers()[0], firstWorker);
  assert.match(await page.locator(".second").getAttribute("style"), /--reveal: 7;/);
  assert.equal(await page.locator(".first").getAttribute("data-left"), "yes");
  assert.match(await page.locator(".first").getAttribute("style"), /--reveal: 0\.1;/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('.active.second[data-seconds="0.25"][style*="--seconds: 0.25"]').waitFor();
  await page.keyboard.press("Alt+ArrowLeft");
  await page.locator('.active.first[data-dir="-1"][style*="--reveal: 0.5"]').waitFor();
  assert.doesNotMatch(await page.locator(".second").getAttribute("style"), /--seconds|--reveal/);
  await Promise.all([page.workers()[0].waitForEvent("close"), page.keyboard.press("Alt+ArrowLeft")]);
  await page.locator(".active.legacy").waitFor();
  assert.equal(page.workers().length, 0);
  assert.deepEqual(errors, []);
});
