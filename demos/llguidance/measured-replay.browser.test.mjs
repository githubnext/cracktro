import assert from "node:assert/strict";
import test from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("mask replay defaults to the completed prefix and preserves prefix selection", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/llguidance", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(`${url}#measured-replay`);
  const slide = page.locator(".slide.active");
  await slide.getByRole("heading", { name: "Slicing changes none of the 261 bits here" }).waitFor();
  const detail = slide.locator(".zoom:visible");
  assert.equal(await detail.count(), 1);
  assert.match(await detail.textContent(), /'\[12\]'.*EOS 260: 1/);

  for (const [prefix, eos] of [["'[12'", 0], ["'[12,'", 0], ["'[12]'", 1]]) {
    await slide.locator("[data-probe]").filter({ hasText: prefix }).focus();
    assert.equal(await detail.count(), 1);
    assert.match(await detail.textContent(), new RegExp(`EOS 260: ${eos}`));
    assert.ok((await detail.textContent()).includes(prefix));
  }
  await slide.getByRole("heading").click();
  assert.match(await detail.textContent(), /'\[12\]'.*EOS 260: 1/);
});
