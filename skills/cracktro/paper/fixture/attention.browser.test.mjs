import { fixtureURL } from "../../perf/perf.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { captionsData, loadSlides } from "../../build/slides.js";
import { launchBrowser, loadPlaywright } from "../../verify/shoot.mjs";
import { explore } from "../../verify/playtest.mjs";
import { audits, compare } from "../../story/experiment.mjs";

test("the attention example publishes its Reading and resolved source", async () => {
  const slides = loadSlides(fileURLToPath(new URL("./slides.md", import.meta.url)));
  assert.deepEqual(JSON.parse(await readFile(new URL("./captions.json", import.meta.url), "utf8")), captionsData(slides));
});

test("replay records the discovery cue and rejects a divisor that changes the science", async t => {
  try { await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  for (const variant of ["baseline", "guided"]) {
    const url = (await fixtureURL(t, `paper/fixture/index.html?variant=${variant}`)).href;
    const actions = JSON.parse(await readFile(new URL(`./${variant}.json`, import.meta.url), "utf8"));
    const [before, after] = await explore({ url }, ({ step }) => actions[step]);
    assert.equal(before.view.includes('button "Scale logits by 1/4"'), variant === "guided");
    assert.match(after.view, /≈ 4\.152/);
    // Independent two-key odds calculation: a tempting "divide by d" shortcut
    // fails the reference case even if the interaction is easier to find.
    const output = divisor => 2 + 8 / (1 + Math.exp((6 - 2) / divisor));
    const matches = divisor => after.view.includes(`≈ ${output(divisor).toFixed(3)}`);
    assert.ok(matches(Math.sqrt(16)));
    const reports = Object.fromEntries(audits.map(role => [role, { pass: role !== "fidelity" || matches(16) }]));
    assert.equal(compare({}, { reports }, "usability", 0), "blocked");
  }
});

test("both labels switch between the same two attention calculations", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  for (const guided of [false, true]) {
    const url = (await fixtureURL(t, "paper/fixture/index.html"));
    if (guided) url.searchParams.set("variant", "guided");
    await page.goto(url.href);
    const slide = page.locator(".slide.active");
    const toggle = slide.getByRole("button", { name: guided ? "Scale logits by 1/4" : "Switch", exact: true });
    await toggle.waitFor();
    assert.equal(await slide.getByText(/^Predict:/).isVisible(), guided);
    const cells = slide.locator("td");
    const output = slide.locator(".sum");
    const raw = await output.innerText();
    assert.match(raw, /≈ 2\.144$/);
    assert.deepEqual(await cells.allTextContents(), ["6", "6", "0.9820", "2", "2", "2", "0.0180", "10"]);
    await toggle.click();
    assert.deepEqual(await cells.allTextContents(), ["6", "1.5", "0.7311", "2", "2", "0.5", "0.2689", "10"]);
    assert.match(await output.innerText(), /≈ 4\.152$/);
    await slide.getByRole("button", { name: guided ? "Restore raw logits" : "Switch" }).press("Enter");
    assert.equal(await output.innerText(), raw);
    await page.keyboard.press("n");
    assert.match(await page.locator("#speaker-notes").innerText(), /What:.*synthetic.*Why:.*When:.*section 3\.2\.1/is);
    await page.keyboard.press("n");
  }
});
