import assert from "node:assert/strict";
import test from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("manual urn runs announce their own results", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const preview = await workspace(["preview", "demos/path-dependence", "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(`${preview.url}?motion=0#urn-lab`);
  await page.getByRole("button", { name: "Next step" }).waitFor();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next step" }).click();
  const result = page.locator(".ul-wrap [role=status]");
  assert.equal(await result.textContent(), "");
  await page.getByRole("button", { name: "1", exact: true }).click();
  await page.waitForFunction(() => /seed 1.*A 29%.*STILL OPEN.*15 of 120/i.test(document.querySelector(".ul-wrap [role=status]")?.textContent));
  assert.match(await result.textContent(), /weak feedback/);

  await page.getByRole("button", { name: "strong", exact: true }).click();
  await page.waitForFunction(() => /seed 1.*C 96%.*LOCKED IN.*0 of 120/i.test(document.querySelector(".ul-wrap [role=status]")?.textContent));
  assert.match(await result.textContent(), /strong feedback/);

  await page.getByRole("button", { name: "off", exact: true }).click();
  await page.waitForFunction(() => /seed 1, entrant off.*C 96%.*LOCKED IN/i.test(document.querySelector(".ul-wrap [role=status]")?.textContent));
  assert.doesNotMatch(await result.textContent(), /picks after arrival/);
  await page.getByRole("button", { name: "↻ replay" }).click();
  await page.waitForFunction(() => /seed 1, entrant off.*C 96%.*LOCKED IN/i.test(document.querySelector(".ul-wrap [role=status]")?.textContent));

  const animated = await browser.newPage({ reducedMotion: "no-preference" });
  await animated.goto(`${preview.url}#urn-lab`);
  await animated.getByRole("button", { name: "Next step" }).waitFor();
  for (let i = 0; i < 4; i++) await animated.getByRole("button", { name: "Next step" }).click();
  await animated.getByRole("button", { name: "1", exact: true }).click();
  await animated.waitForFunction(() => /seed 1.*A 29%.*STILL OPEN.*15 of 120/i.test(document.querySelector(".ul-wrap [role=status]")?.textContent));
});
