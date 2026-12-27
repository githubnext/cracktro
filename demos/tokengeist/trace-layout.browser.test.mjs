import assert from "node:assert/strict";
import { test } from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("Show evidence opens the original table and atlas figures at their reveals", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const preview = await workspace(["preview", "demos/tokengeist", "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  for (const [slide, figures] of Object.entries({
    "reported-results": ["table-2"],
    "atlas-recurse": [1, 2, 14, 15],
    "atlas-shapes": [16, 3, 12, 13],
    "atlas-gains": [4, 8, 10, 11],
    "atlas-cost": [5, 6, 7, 9],
  })) {
    await page.goto(`${preview.url}?motion=0#${slide}`);
    const buttons = page.locator(".slide.active").getByRole("button", { name: /^Show evidence/ });
    for (const [i, figure] of figures.entries()) {
      if (i && slide !== "atlas-cost") await page.keyboard.press("ArrowRight");
      await buttons.nth(i).waitFor();
      assert.ok(await page.locator(".slide.active .cr-bib-footer").evaluate(el => el.scrollWidth <= el.clientWidth),
        `${slide}: all revealed evidence links fit`);
      await buttons.nth(i).click();
      const image = page.getByRole("dialog").getByRole("img");
      await image.evaluate(img => img.decode());
      const file = typeof figure === "number" ? `figure-${figure}` : figure;
      assert.equal(await image.getAttribute("src"), `figures/${file}.png`);
      await page.keyboard.press("Escape");
    }
  }
});

test("trace-lab source labels fit their cards at every cutoff", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const preview = await workspace(["preview", "demos/tokengeist", "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  await page.goto(`${preview.url}?motion=0#trace-lab`);
  const depth = page.getByLabel("Depth limit");
  await depth.selectOption("4");
  for (const cutoff of ["85", "90", "95", "100"]) {
    await page.getByLabel("Relative cutoff α").selectOption(cutoff);
    const overflow = await page.locator(".tl-chip").evaluateAll(chips => chips.flatMap(chip => {
      const card = chip.querySelector("rect").getBoundingClientRect();
      return [...chip.querySelectorAll("text")].filter(text => {
        const bounds = text.getBoundingClientRect();
        return bounds.left < card.left || bounds.right > card.right;
      }).map(text => text.textContent);
    }));
    assert.deepEqual(overflow, [], `labels outside their cards at cutoff ${cutoff}`);
    const budget = await page.locator(".tl-chip").filter({ hasText: "15 min cap" }).locator("rect").boundingBox();
    const count = await page.locator(".tl-count").boundingBox();
    assert.ok(budget.x + budget.width < count.x, "budget card must not overlap the source count");
  }
  await page.getByLabel("Relative cutoff α").selectOption("90");
  await page.getByRole("status").filter({ hasText: "T1 build ID + T4 budget cap" }).waitFor();
  await page.getByLabel("Relative cutoff α").selectOption("95");
  await page.getByRole("status").filter({ hasText: "User sources: T1 build ID. 4 edges retained." }).waitFor();
});
