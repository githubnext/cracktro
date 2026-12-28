import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";
import { upgradeBrandGridScripts } from "./upgrade.mjs";

test("@browser the codemod loads Brand Grid before a deck module initializes", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const dir = await mkdtemp(join(tmpdir(), "cracktro-brand-grid-upgrade-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "brand-grid.js"), await readFile(new URL("../engine/brand-grid.js", import.meta.url)));
  await writeFile(join(dir, "deck.js"), 'document.documentElement.dataset.brandGridAtInit = typeof window.CracktroBrandGrid;');
  await writeFile(join(dir, "index.html"), `<!doctype html><meta charset="utf-8"><body>
    <script defer src="./brand-grid.js"></script>
    <script type="module" src="./deck.js"></script>
  </body>`);

  const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.brandGridAtInit);
  assert.equal(await page.locator("html").getAttribute("data-brand-grid-at-init"), "undefined");
  assert.ok(errors.some(message => /Unexpected token.*export/.test(message)), errors.join("\n"));

  upgradeBrandGridScripts(dir, { write: true });
  errors.length = 0;
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.brandGridAtInit);
  assert.equal(await page.locator("html").getAttribute("data-brand-grid-at-init"), "object");
  assert.deepEqual(errors, []);
});
