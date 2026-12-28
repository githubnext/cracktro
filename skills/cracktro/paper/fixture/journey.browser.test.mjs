import { fixtureURL } from "../../perf/perf.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../verify/shoot.mjs";

test("all four journeys preserve both scientific contrasts with keyboard and reduced motion", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const invalid = await browser.newPage();
  const error = invalid.waitForEvent("pageerror", { timeout: 4000 });
  await invalid.goto((await fixtureURL(t, "paper/fixture/journey.html?condition=d")).href);
  assert.match((await error).message, /Expected journey condition/);
  await invalid.close();
  const pairs = [["6.000", "2.144"], ["2.144", "4.152"], ["9.856", "7.848"],
    ["2/2", "2/2"], ["2/2", "0/2"], ["0/2", "2/2"]];
  for (const condition of "ABCD") {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const start = performance.now();
    await page.goto((await fixtureURL(t, `paper/fixture/journey.html?condition=${condition}`)).href);
    let actions = 0;
    for (const [i, pair] of pairs.entries()) {
      const slide = page.locator(".slide.active .lab");
      const button = slide.getByRole("button");
      const values = slide.locator(".pair b");
      await slide.getByText(/SYNTHETIC/).waitFor();
      await slide.locator("p").last().waitFor({ state: "attached" });
      if (condition === "C" || (condition === "D" && i % 3 === 1)) {
        assert.equal(await values.count(), 1);
        await button.press("Enter");
        await button.press("Space");
        assert.equal(await values.count(), 1);
        await button.press("Enter");
        actions++;
      } else assert.equal(await button.count(), 0);
      assert.deepEqual((await values.allTextContents()).map(s => s.split(" ").find(x => /\d/.test(x))), pair);
      assert.equal(await slide.locator(".pair span").count(), condition === "A" ? 0 : 4);
      const end = slide.locator("p").last();
      await end.click({ trial: true });
      const box = await end.boundingBox();
      const frame = await slide.boundingBox();
      assert.ok(box.y + box.height <= frame.y + frame.height && box.x >= frame.x, JSON.stringify({ condition, i, box, frame }));
      if (i < pairs.length - 1) {
        const previous = await slide.locator("h1").innerText();
        await slide.locator("h1").click();
        await page.keyboard.press("ArrowRight");
        await slide.getByText(previous, { exact: true }).waitFor({ state: "hidden" });
      }
    }
    assert.deepEqual(errors, []);
    t.diagnostic(`${condition}: ${actions} reveals, ${Math.round(performance.now() - start)} ms scripted traversal`);
    await page.close();
  }
});
