import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("finale marks the reply endpoint only after token arrivals", async t => {
  let chromium;
  try { chromium = await loadPlaywright(root); }
  catch (error) { return t.skip(error.message); }

  const preview = await workspace(["preview", "demos/onnx-webgpu", "--root", root, "--port", "0"]);
  t.after(() => preview.server.close());

  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());

  const page = await browser.newPage({ reducedMotion: "reduce" });
  const accessibility = await page.context().newCDPSession(page);
  await accessibility.send("Accessibility.enable");
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(`${preview.url}#finale`);
  await page.evaluate(() => CracktroDeck.deck().whenSettled({ timeout: 10000 }));
  assert.equal(await page.locator('[data-cr-pending="title"]').count(), 1);
  const score = await page.evaluate(() => CracktroDeck.deck().soundState().score.slides);
  assert.equal(score.title.motor.instrument, "drone");
  assert.equal(score["int4-verification"], false);
  assert.equal(score["draft-topk"], false);

  const slide = page.locator(".finale");
  const marker = slide.locator(".finale-terminal");
  const label = slide.locator(".finale-terminal-label");
  const endpointImage = page.getByRole("img", { name: /outlined ring marks the end of the schematic reply/ });
  const axHasEndLabel = async () => {
    const { nodes } = await accessibility.send("Accessibility.getFullAXTree");
    return nodes.some(node => node.name?.value === "END");
  };

  await page.locator('.finale[data-step="0"]').waitFor({ state: "attached" });
  assert.equal(await marker.isVisible(), false);
  assert.equal(await label.isVisible(), false);
  assert.equal(await endpointImage.count(), 0);

  await page.keyboard.press("ArrowRight");
  await page.locator('.finale[data-step="1"]').waitFor({ state: "attached" });
  assert.equal(await marker.isVisible(), false);
  assert.equal(await endpointImage.count(), 0);

  await page.keyboard.press("ArrowRight");
  await page.locator('.finale[data-step="2"]').waitFor({ state: "attached" });
  assert.equal(await marker.isVisible(), true);
  assert.equal(await label.textContent(), "END");
  assert.equal(await endpointImage.count(), 1);
  assert.equal(await axHasEndLabel(), true);

  const alignment = await page.evaluate(() => {
    const end = document.querySelector(".finale-terminal").getBoundingClientRect();
    const lastToken = [...document.querySelectorAll('.finale-word[data-from="2"]')].at(-1).getBoundingClientRect();
    return { endpoint: end.left + end.width / 2, tokenEnd: lastToken.right };
  });
  assert.ok(Math.abs(alignment.endpoint - alignment.tokenEnd) < 1, "endpoint aligns with the final token's trailing edge");

  await page.keyboard.press("ArrowRight");
  await page.locator('.finale[data-step="3"]').waitFor({ state: "attached" });
  assert.equal(await marker.isVisible(), true);
  assert.equal(await endpointImage.count(), 0, "the replay step uses its own accessible description");
  assert.equal(await page.getByRole("img", { name: /outlined ring marks the reply end/ }).count(), 1);

  await page.keyboard.press("Home");
  await page.locator(".slide.active:not(.finale)").waitFor({ state: "visible" });
  await page.evaluate(() => CracktroDeck.deck().whenSettled({ timeout: 10000 }));
  assert.equal(await axHasEndLabel(), false);
  assert.equal(await label.isVisible(), false);
  assert.equal(await endpointImage.count(), 0);
  assert.deepEqual(errors, []);
});
