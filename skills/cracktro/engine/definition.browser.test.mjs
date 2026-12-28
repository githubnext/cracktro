import { fixtureURL } from "../perf/perf.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("definition renders a dictionary entry, marks the slide for Story Rank and reveals senses by step", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/definition.browser.fixture.html#cracktro")).href);
  const slide = page.locator(".slide.active.cr-def");
  await slide.waitFor();
  assert.deepEqual(await page.evaluate(() => window.definitionErrors.map(m => m.replace(/^CracktroDeck\.definition: /, ""))), [
    "term must be a nonempty string",
    "senses must list at least one sense",
    "senses[0] needs nonempty text",
  ]);
  assert.deepEqual(await page.evaluate(() => CracktroDeck.deck().list().map(({ id, heading, definition }) => ({ id, heading, definition }))), [
    { id: "intro", heading: "Intro", definition: false },
    { id: "cracktro", heading: "cracktro", definition: true },
  ]);
  assert.equal(await slide.locator(".cr-def-ipa").innerText(), "/ˈkræk.trəʊ/");
  assert.equal(await slide.locator(".cr-def-pos").innerText(), "noun");
  assert.equal(await slide.locator("ol.cr-def-senses > li").count(), 2);
  assert.match(await slide.locator(".cr-def-ex").innerText(), /scrolling cracktro/);
  assert.match(await slide.locator(".cr-def-see").innerText(), /demo, intro/);
  const second = slide.locator(".cr-def-sense").nth(1);
  assert.equal(await second.isVisible(), false, "later senses wait for their step");
  assert.deepEqual(await page.evaluate(() => CracktroDeck.deck().slides[1].steps()), [0, 1]);
  await page.keyboard.press("ArrowRight");
  await second.waitFor({ state: "visible" });
  await page.keyboard.press("ArrowLeft");
  await second.waitFor({ state: "hidden" });
});

test("acronym opens an inline definition without moving the deck and returns focus on close", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", hasTouch: true });
  await page.goto((await fixtureURL(t, "engine/definition.browser.fixture.html#intro")).href);
  const slide = page.locator(".slide.active").filter({ has: page.getByRole("heading", { name: "Intro" }) });
  const trigger = slide.getByRole("button", { name: "CI", exact: true });
  const dialog = page.getByRole("dialog", { name: "CI Continuous integration" });
  await trigger.waitFor();
  assert.equal(await trigger.count(), 1);
  assert.equal(await slide.locator("p").first().innerText(),
    "CI (continuous integration) catches integration problems early. CI gives fast feedback.");
  assert.equal(await dialog.count(), 0, "the definition does not open on slide entry");
  assert.deepEqual(await page.evaluate(() => window.acronymErrors), ["term", "expansion", "text"]
    .map(key => `CracktroDeck.acronym: ${key} must be a nonempty string`));

  await trigger.focus();
  for (const open of [() => page.keyboard.press("Enter"), () => page.keyboard.press("Space"), () => trigger.tap()]) {
    await open();
    await dialog.waitFor();
    assert.equal(await dialog.getByText("Definition", { exact: true }).count(), 1);
    assert.equal(await dialog.getByRole("heading", { name: "CI", exact: true }).innerText(), "CI");
    assert.equal(await dialog.getAttribute("aria-describedby"), await dialog.getByText("Automated checks run whenever code changes.").getAttribute("id"));
    await page.keyboard.press("ArrowRight");
    assert.equal(await slide.count(), 1, "dialog keeps keys out of navigation");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await slide.locator(".cr-acronym:focus").waitFor();
  }
  await trigger.click();
  await dialog.getByRole("button", { name: /Close/ }).click();
  await dialog.waitFor({ state: "hidden" });
  await slide.locator(".cr-acronym:focus").waitFor();

  await slide.getByRole("button", { name: "Show evidence" }).click();
  await page.getByRole("dialog", { name: "Example issue", exact: true }).waitFor();
});

test("acronym highlight and dialog follow skin tokens and leave evidence unchanged", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/definition.browser.fixture.html#intro")).href);
  const trigger = page.getByRole("button", { name: "CI", exact: true });
  const dialog = page.getByRole("dialog", { name: "CI Continuous integration" });
  const palette = locator => locator.evaluate(el => {
    const { backgroundColor, borderTopColor, color, borderRadius } = getComputedStyle(el);
    return { backgroundColor, borderTopColor, color, borderRadius };
  });
  async function check(expectedTint, expectedDialog) {
    assert.equal((await palette(trigger)).backgroundColor, expectedTint);
    await trigger.click();
    await dialog.waitFor();
    assert.deepEqual(await palette(dialog), expectedDialog);
    await dialog.getByRole("button", { name: /Close/ }).click();
    await dialog.waitFor({ state: "hidden" });
  }
  await check("color(srgb 0 1 0 / 0.2)", {
    backgroundColor: "rgb(20, 38, 28)", borderTopColor: "rgb(0, 255, 0)", color: "rgb(255, 255, 255)", borderRadius: "16px",
  });
  await page.evaluate(() => CracktroDeck.deck().skin("custom"));
  await check("color(srgb 0 0 1 / 0.2)", {
    backgroundColor: "rgb(33, 24, 52)", borderTopColor: "rgb(0, 0, 255)", color: "rgb(243, 230, 255)", borderRadius: "4px",
  });
  await page.evaluate(() => CracktroDeck.deck().scheme("light"));
  await check("color(srgb 1 0 0 / 0.2)", {
    backgroundColor: "rgb(255, 243, 242)", borderTopColor: "rgb(255, 0, 0)", color: "rgb(60, 21, 22)", borderRadius: "4px",
  });
  await page.getByRole("button", { name: "Show evidence" }).click();
  const evidence = page.getByRole("dialog", { name: "Example issue", exact: true });
  await evidence.waitFor();
  assert.equal((await palette(evidence)).backgroundColor, "rgb(13, 17, 23)");
  assert.equal((await palette(evidence)).borderRadius, "16px");
});
