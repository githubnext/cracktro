import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import test from "node:test";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";
import { compileLocalization, syncLocalization } from "../build/localization.js";

const manifest = {
  version: 1, defaultLocale: "en", sourceMatching: true,
  locales: {
    en: { label: "English", file: "locales/en.json" },
    de: { label: "Deutsch", file: "locales/de.json" },
    ar: { label: "Arabic", file: "locales/ar.json", dir: "rtl" },
  },
  layouts: { intro: { width: 800, height: 600, gap: 16, boxes: [
    { id: "title", key: "intro.title", x: 40, y: 40, width: 400, height: 60, fontSize: 40 },
    { id: "body", key: "intro.body", x: 40, y: 120, width: 400, height: 50, fontSize: 24 },
  ] } },
};
const resources = {
  en: { "intro.title": "Welcome", "intro.body": "Build a deck.", "image.alt": "A diagram",
    play: "Play {call}", call: "March", count: "{count} men",
    math: "Show the math", evidence: "Show evidence", close: "Close · Esc" },
  de: { "intro.title": "Willkommen zu einer ausfuehrlichen Einfuehrung in unsere Praesentation",
    "intro.body": "Eine Praesentation erstellen.", "image.alt": "<img src=x onerror=alert(1)>",
    play: "Spiele {call}", call: "Marsch", count: "{count} Maenner",
    math: "Rechnung zeigen", evidence: "Beleg zeigen", close: "Schliessen · Esc" },
  ar: { "intro.title": "\u0645\u0631\u062d\u0628\u0627", "intro.body": "Build a deck.", "image.alt": "Diagram",
    play: "Play {call}", call: "March", count: "{count} men",
    math: "Show the math", evidence: "Show evidence", close: "Close · Esc" },
};

test("toolbar language control and compiled playback correct measured text, reflow changes and preserve navigation", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const path = new URL(req.url, "http://localhost").pathname;
    if (path === "/engine/localization.json") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify(manifest)); }
    const locale = /^\/engine\/locales\/(\w+)\.json$/.exec(path)?.[1];
    if (locale && resources[locale]) { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify(resources[locale])); }
    if (!/^\/(?:engine|build)\/[a-zA-Z0-9.-]+$/.test(path)) { res.statusCode = 404; return res.end(); }
    try {
      const standalone = path === "/engine/localization.js" && req.headers.referer?.includes("compiled=1");
      let body = await readFile(new URL(standalone ? "../build/localization.js" : `..${path}`, import.meta.url));
      if (path.endsWith(".html") && req.url.includes("compiled=1"))
        body = syncLocalization(body.toString(), compileLocalization(manifest, resources));
      res.setHeader("Content-Type", path.endsWith(".html") ? "text/html" : "text/javascript");
      res.end(body);
    } catch { res.statusCode = 404; res.end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1000, height: 750 } });
  const errors = [];
  const requests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  const base = `http://127.0.0.1:${server.address().port}/engine/localization.browser.fixture.html`;
  for (const compiled of [false, true]) {
    requests.length = 0;
    await page.goto(`${base}?lang=en${compiled ? "&compiled=1" : ""}#intro`);
    await page.evaluate(() => window.localizedDeck.localization);
    if (compiled) {
      assert.equal(requests.includes("/engine/localization.json"), false, "compiled playback needs no resource fetch");
      assert.equal(requests.includes("/build/localization.js"), false, "distributed module is self-contained");
    }
    assert.deepEqual(await page.evaluate(async () => (await window.localizedDeck.localization).languages()), ["en", "de", "ar"]);
    assert.equal(await page.evaluate(async () => (await window.localizedDeck.localization).sourceLocale), "en");
    assert.equal(await page.evaluate(async () => {
      try { (await window.localizedDeck.localization).language("unknown"); return false; }
      catch (error) { return error.message.includes("unknown language"); }
    }), true);
    const cycle = page.locator('.cr-mrm [data-toolbar-id="cracktro-locale"]');
    const more = page.getByRole("button", { name: "More tools" });
    assert.equal(await page.locator(".cr-language-picker").count(), 0, "stage dropdown is removed");
    assert.equal(await cycle.getAttribute("aria-label"), "Cycle language (en)");
    assert.equal(await cycle.isVisible(), false, "the language control waits in the more menu");
    await more.click();
    await cycle.click();
    assert.equal(await page.evaluate(async () => (await window.localizedDeck.localization).language()), "de");
    assert.equal(await cycle.getAttribute("aria-label"), "Cycle language (de)");
    assert.equal(await cycle.innerText(), "Language: de");
    assert.equal(await cycle.isVisible(), false, "choosing an item closes the menu");
    await more.focus();
    await page.keyboard.press("Enter");
    while (!(await cycle.evaluate(el => el === document.activeElement))) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(async () => (await window.localizedDeck.localization).language()), "ar");
    assert.equal(await more.evaluate(el => el === document.activeElement), true, "focus returns to the more button");
    await page.keyboard.press("Enter");
    await cycle.focus();
    await page.keyboard.press("Space");
    assert.equal(await page.evaluate(async () => (await window.localizedDeck.localization).language()), "en", "last language wraps to the first");
    assert.equal(await page.evaluate(() => window.localizedDeck.list()[window.localizedDeck.current()].id), "intro");
    await more.click();
    await cycle.click();
    const title = page.locator('[data-i18n-box="title"]');
    const body = page.locator('[data-i18n-box="body"]');
    assert.equal(await title.innerText(), resources.de["intro.title"]);
    assert.equal(await page.locator(".mixed").textContent(), "Spiele Marsch!");
    assert.equal(await page.locator(".mixed b").textContent(), "!");
    assert.equal(await page.locator(".mixed").getAttribute("title"), "Spiele Marsch");
    const explainButton = page.locator(".panel-buttons [data-cr-explain]");
    const evidenceButton = page.locator(".panel-buttons [data-cr-evidence]");
    assert.equal(await explainButton.getAttribute("aria-label"), "Rechnung zeigen: Marsch", "math button follows the language");
    assert.equal(await evidenceButton.getAttribute("aria-label"), "Beleg zeigen");
    await explainButton.evaluate(button => button.click());
    assert.equal(await page.locator(".cr-evd #evd-t").textContent(), "Marsch");
    assert.equal(await page.locator(".cr-evd .cr-evd-steps .cr-evd-note").textContent(), "3 Maenner", "step text is translated");
    assert.equal(await page.locator(".cr-evd math").getAttribute("alttext"), "v = 2", "formulas stay as authored");
    assert.equal(await page.locator(".cr-evd .cr-fz-x").textContent(), "Schliessen · Esc");
    await page.keyboard.press("Escape");
    await evidenceButton.evaluate(button => button.click());
    assert.equal(await page.locator(".cr-evd #evd-t").textContent(), "Marsch");
    assert.equal(await page.locator(".cr-evd .cr-evd-note").textContent(), "3 Maenner");
    assert.match(await page.locator(".cr-evd .cr-evd-code").textContent(), /Play March/, "excerpt lines stay verbatim");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".animated").textContent(), "Spiele Marsch");
    assert.equal(await page.locator(".animated .ch").count(), 12);
    assert.equal(await page.locator("h2[data-i18n-ignore]").textContent(), "March");
    await page.evaluate(() => { document.querySelector(".dynamic").textContent = "17 men"; });
    await page.waitForFunction(() => document.querySelector(".dynamic").textContent === "17 Maenner");
    await page.evaluate(() => window.localizedDeck.captions(true));
    await page.waitForFunction(() => document.querySelector(".cr-cc-box").textContent.includes("SPIELE MARSCH"));
    await page.evaluate(() => { window.localizedDeck.captions(false); window.localizedDeck.kiosk(false); });
    assert.equal(await page.locator("[data-i18n-alt]").getAttribute("alt"), resources.de["image.alt"]);
    const positions = () => page.evaluate(() => {
      const a = document.querySelector('[data-i18n-box="title"]');
      const b = document.querySelector('[data-i18n-box="body"]');
      return { top: b.offsetTop, bottom: a.offsetTop + a.offsetHeight, height: a.offsetHeight };
    });
    let geometry = await positions();
    assert.ok(geometry.top >= geometry.bottom + 16, JSON.stringify(geometry));
    const correctedTop = geometry.top;
    for (let i = 0; i < 3; i++) await page.evaluate(async () => (await window.localizedDeck.localization).relayout());
    assert.equal((await positions()).top, correctedTop, "relayout is idempotent on a scaled stage");
    await page.evaluate(async () => (await window.localizedDeck.localization).language("en"));
    assert.equal(await title.innerText(), "Welcome");
    assert.equal(await page.locator(".animated").textContent(), "Play March");
    assert.equal(await page.locator(".mixed").textContent(), "Play March!");
    assert.equal(await page.locator(".dynamic").textContent(), "17 men");
    assert.equal((await positions()).top, 120, "shorter translations restore authored positions");
    await page.evaluate(async () => (await window.localizedDeck.localization).language("ar"));
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.equal(await page.locator("html").getAttribute("lang"), "ar");
    for (let i = 0; i < 2; i++) {
      await more.click();
      await cycle.click();
    }
    await page.reload();
    await page.evaluate(() => window.localizedDeck.localization);
    assert.equal(await title.innerText(), "Welcome", "explicit query language beats saved preference");
    await page.goto(`${base}${compiled ? "?compiled=1" : ""}#intro`);
    await page.evaluate(() => window.localizedDeck.localization);
    assert.equal(await title.innerText(), resources.de["intro.title"], "picker preference survives reload");

    await page.evaluate(() => {
      document.querySelector('[data-i18n-box="title"]').style.paddingBottom = "70px";
    });
    await page.waitForFunction(top => document.querySelector('[data-i18n-box="body"]').offsetTop > top, correctedTop);
    geometry = await positions();
    assert.ok(geometry.top >= geometry.bottom + 16, "ResizeObserver corrects late size changes");
    await page.setViewportSize({ width: 800, height: 600 });
    await page.evaluate(async () => (await window.localizedDeck.localization).relayout());
    geometry = await positions();
    assert.ok(geometry.top >= geometry.bottom + 16);
    await page.evaluate(async () => (await window.localizedDeck.localization).language("en"));
    await more.click();
    await cycle.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(() => window.localizedDeck.list()[window.localizedDeck.current()].id), "intro");
    await page.keyboard.press("Escape");
    await page.evaluate(async () => (await window.localizedDeck.localization).language("en"));
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(() => window.localizedDeck.list()[window.localizedDeck.current()].id), "next");
    await page.keyboard.press("ArrowLeft");
    await page.evaluate(async () => (await window.localizedDeck.localization).relayout());
    assert.equal(await body.innerText(), resources.en["intro.body"]);
    await page.evaluate(() => window.localizedDeck.whenSettled());
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.localizedDeck.state().settled), true, "unchanged relayout must not invalidate settlement");
    await page.evaluate(() => {
      const old = document.querySelector('[data-i18n-box="body"]');
      const replacement = document.createElement("p");
      replacement.setAttribute("data-i18n-box", "body");
      replacement.setAttribute("data-i18n", "intro.body");
      old.replaceWith(replacement);
    });
    await page.waitForFunction(() => document.querySelector('[data-i18n-box="body"]').textContent === "Build a deck.");
    assert.ok((await positions()).top >= (await positions()).bottom + 16, "lazy DOM gets corrected");

    await page.evaluate(() => window.localizedDeck.kiosk(true));
    await page.locator('.cr-toolbar [data-toolbar-id="cracktro-locale"]').click();
    assert.equal(await page.evaluate(async () => (await window.localizedDeck.localization).language()), "de", "locale button remains usable in kiosk mode");
    await page.evaluate(() => window.localizedDeck.kiosk(false));

    const originalTitle = resources.de["intro.title"];
    resources.de["intro.title"] = "Long ".repeat(600);
    try {
      await page.goto(`${base}?lang=de${compiled ? "&compiled=1" : ""}#intro`);
      const report = await page.evaluate(async () => (await window.localizedDeck.localization).relayout());
      assert.deepEqual(report[0].overflow, ["title", "body"]);
      assert.equal(await page.locator("[data-i18n-layout]").getAttribute("data-i18n-overflow"), "");
      assert.ok((await positions()).top >= (await positions()).bottom + 16, "unfittable text is not overlapped or hidden");
    } finally { resources.de["intro.title"] = originalTitle; }
  }
  await page.goto(`${base}?no-picker=1&lang=de#intro`);
  await page.evaluate(() => window.localizedDeck.localization);
  assert.equal(await page.locator(".cr-language-picker").count(), 0);
  assert.equal(await page.locator('[data-toolbar-id="cracktro-locale"]').count(), 0);
  assert.equal(await page.locator(".animated").textContent(), "Spiele Marsch", "hiding controls does not disable translation");
  const allLocales = manifest.locales;
  try {
    manifest.locales = { en: allLocales.en };
    await page.goto(`${base}?lang=en#intro`);
    await page.evaluate(() => window.localizedDeck.localization);
    assert.equal(await page.locator('[data-toolbar-id="cracktro-locale"]').count(), 0, "one locale needs no cycle control");
  } finally { manifest.locales = allLocales; }
  const fresh = await browser.newPage({ locale: "en-US" });
  try {
    manifest.defaultLocale = "de";
    manifest.sourceLocale = "en";
    manifest.detectBrowserLanguage = false;
    await fresh.goto(`${base}#intro`);
    await fresh.evaluate(() => window.localizedDeck.localization);
    assert.equal(await fresh.locator("html").getAttribute("lang"), "de", "authored default can override browser language");
    assert.equal(await fresh.locator(".animated").textContent(), "Spiele Marsch", "source matching still uses English");
    await fresh.getByRole("button", { name: "More tools" }).click();
    await fresh.locator('[data-toolbar-id="cracktro-locale"]').click();
    await fresh.reload();
    await fresh.evaluate(() => window.localizedDeck.localization);
    assert.equal(await fresh.locator("html").getAttribute("lang"), "ar", "an explicit saved choice beats the authored default");
  } finally { await fresh.close(); }
  assert.deepEqual(errors, []);
});
