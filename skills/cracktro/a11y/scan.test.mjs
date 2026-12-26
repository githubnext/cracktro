import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, serve } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";
import { resolveAxePath } from "./axe-path.mjs";
import { axeTags, lintAxe } from "./lint-axe.mjs";

const scan = readFileSync(new URL("./scan.js", import.meta.url), "utf8");
const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");

test("scan opens each dialog through its runtime accessible name", () => {
  const rows = [...scan.matchAll(/\["([a-z-]+)", "([^"]+)", "([^"]+)"(?:, "([^"]+)")?\]/g)];
  assert.deepEqual(rows.map(row => row[1]), ["search", "slide-map", "share"]);
  for (const [, state, buttonName, , menuName] of rows) {
    if (menuName) {
      assert.ok(
        runtime.includes(`"aria-label": ${JSON.stringify(menuName)}`),
        `${state}: no runtime menu button has aria-label "${menuName}"`,
      );
      assert.match(
        runtime,
        new RegExp(`menuItem\\("[\\w-]+", ${JSON.stringify(buttonName)},`),
        `${state}: no runtime menu item is labelled "${buttonName}"`,
      );
    } else {
      assert.ok(
        runtime.includes(`"aria-label": ${JSON.stringify(buttonName)}`),
        `${state}: no runtime button has aria-label "${buttonName}"`,
      );
    }
  }
});

async function fixturePage(t, fixture) {
  let chromium;
  try {
    chromium = await loadPlaywright();
  } catch (error) {
    t.skip(`Playwright is unavailable: ${error.message}`);
    return;
  }
  const executablePath = findChrome();
  if (!executablePath) {
    t.skip("No Chrome/Chromium found (set CHROME_PATH).");
    return;
  }
  const server = await serve(fileURLToPath(new URL("..", import.meta.url)));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/a11y/fixtures/${fixture}/`);
  return page;
}

test("@browser axe reports violations inside Share opened from More tools", async t => {
  const axePath = resolveAxePath();
  if (!axePath) return t.skip("axe-core is not installed.");
  const page = await fixturePage(t, "contrast");
  if (!page) return;
  const slides = await page.evaluate(() => {
    const deck = window.CracktroDeck.deck();
    deck.motion(false);
    document.querySelector("#shr-h").closest("dialog").append(document.createElement("button"));
    return deck.list();
  });
  const { states } = await lintAxe(page, slides, { axePath, tags: axeTags() });
  const share = states.find(entry => entry.state === "share");
  assert.ok(share?.violations.some(rule => rule.id === "button-name"));
});

test("@browser reveal fixture keeps an answer out of accessible names before reveal and after reset", async t => {
  const page = await fixturePage(t, "reveal");
  if (!page) return;

  let snapshot = await page.locator("body").ariaSnapshot();
  assert.doesNotMatch(snapshot, /The withheld answer/);

  await page.locator("#reveal").click();
  snapshot = await page.locator("body").ariaSnapshot();
  assert.match(snapshot, /The withheld answer/);

  await page.locator("#reset").click();
  snapshot = await page.locator("body").ariaSnapshot();
  assert.doesNotMatch(snapshot, /The withheld answer/);
});
