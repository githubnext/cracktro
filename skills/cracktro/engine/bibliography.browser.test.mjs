import { fixtureURL } from "../perf/perf.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { externalSlideLinks, inspectSlideCredits, launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("automatic bibliography has a focused spatial preview before entry without changing its index", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const files = new Set(["bibliography.browser.fixture.html", "bibliography.browser.fixture.js", "runtime.js", "spatial.js", "pdf.js"]);
  const server = createServer(async (req, res) => {
    const name = new URL(req.url, "http://localhost").pathname.slice(1);
    if (!files.has(name)) { res.writeHead(404).end(); return; }
    res.setHeader("Content-Type", name.endsWith(".html") ? "text/html" : "text/javascript");
    try { res.end(await readFile(new URL(`./${name}`, import.meta.url))); }
    catch { res.writeHead(500).end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1280, height: 720 } });
  const url = `http://127.0.0.1:${server.address().port}/bibliography.browser.fixture.html`;
  await page.goto(`${url}?noIndex&layout=spatial#first`);
  const preview = page.locator('.cr-bib-auto [data-cr-part="visual"]');
  await preview.waitFor();
  assert.equal(await page.locator('.cr-bib-auto [data-cr-part="title"]').textContent(), "Bibliography");
  assert.equal(await preview.evaluate(el => getComputedStyle(el).opacity), "1");
  assert.ok(await preview.evaluate(el => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20; }));
  assert.equal(await page.locator(".cr-bib-auto .cr-bib-item").count(), 0, "preview exists before index entry");
  await page.locator('[data-preview="bibliography"]').click();
  await page.locator(".cr-bib-auto.active .cr-bib-item").first().waitFor();
  assert.equal(await page.locator(".cr-bib-auto .cr-bib-item").count(), 2);
  assert.equal(await page.locator(".cr-bib-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  await page.evaluate(() => deck.setLayout("grid"));
  assert.equal(await page.locator(".cr-bib-preview").evaluate(el => getComputedStyle(el).opacity), "0");
  assert.equal(await page.locator(".cr-bib-auto [data-bibliography-downloads] a").count(), 2);
  await page.goto(`${url}?noIndex&view=reading#bibliography`);
  assert.equal(await page.locator(".cracktro-reader .cr-bib-item").count(), 2);
});

test("credit lint catches shared targets and overlapping text, ignoring hidden credits", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?sourceLine&credit&noIndex&collision#first")).href);
  await page.locator(".active .cr-bib-credit").first().waitFor();
  await page.addStyleTag({ content: `.slide.active footer:first-of-type, .slide.active h1 {
    position: absolute; top: 100px; left: 100px; margin: 0; font: 32px sans-serif;
  }` });
  const { findings, authored } = await inspectSlideCredits(page);
  assert.ok(findings.some(message => message.startsWith("duplicate paper:")), findings.join("\n"));
  assert.ok(findings.some(message => message.includes("overlap: Chen (2026) / First claim")), findings.join("\n"));
  assert.ok(authored.some(link => link.ref === "paper" && link.text.includes("Chen (2026)")));
  await page.addStyleTag({ content: ".slide.active footer:first-of-type { opacity: 0 }" });
  assert.deepEqual((await inspectSlideCredits(page)).findings, []);
  await page.locator(".slide.active").evaluate(slide => {
    const link = document.createElement("a");
    link.href = "https://example.org/paper";
    link.textContent = "Direct source";
    slide.append(link);
  });
  const href = "https://example.org/paper";
  assert.ok((await externalSlideLinks(page)).includes(href));
  assert.ok((await inspectSlideCredits(page, { [href]: ["paper"] })).findings
    .some(message => message.startsWith("duplicate paper:") && message.includes("Direct source")));
});

test("bibliography links select an exact work and allow returning to the full list", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const url = (await fixtureURL(t, "engine/bibliography.browser.fixture.html?many&noIndex#bibliography&ref=work-1"));
  await page.goto(url.href);
  const visible = page.locator(".slide.active .cr-bib-item:visible");
  assert.deepEqual(await visible.locator("strong").allTextContents(), ["[1] Reference 1"]);
  url.hash = "bibliography&ref=work-20";
  await page.goto(url.href);
  await page.getByRole("heading", { name: "Bibliography" }).waitFor();
  assert.equal(await visible.getAttribute("data-ref"), "work-20");
  await page.getByRole("searchbox", { name: "Search references" }).fill("");
  assert.equal(await visible.count(), 21);
  assert.equal(new URL(page.url()).hash, "#bibliography");

  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?credit&noIndex&collision#first")).href);
  const credit = page.getByRole("link", { name: "Chen (2026)" });
  assert.equal(await credit.getAttribute("href"), "#bibliography-2&ref=paper");
  assert.equal(await page.locator(".active .cr-bib-footer .cr-cite").count(), 0);
  await credit.press("Enter");
  await page.locator(".active [data-ref=paper]").waitFor();
  assert.equal(await visible.count(), 1);
});

test("PDF chart evidence follows the reveal and opens the original beside an authored credit", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?pdfChart&credit#first")).href);
  const slide = page.locator(".slide.active");
  await slide.locator(".cr-bib-credit").waitFor();
  const button = slide.getByRole("button", { name: /Show evidence: page 3, Figure 2/ });
  assert.equal(await button.isVisible(), false);
  await page.keyboard.press("ArrowRight");
  await button.click({ timeout: 3000 });
  const dialog = page.getByRole("dialog", { name: "An example <paper>" });
  const image = dialog.getByRole("img", { name: "Original Figure 2" });
  assert.equal(await image.getAttribute("src"), "assets/avatars/beacon.jpg");
  assert.match(await dialog.locator("#evd-d").innerText(), /page 3, Figure 2.*CC BY 4.0/);
  assert.equal(await dialog.getByRole("link", { name: /Original source/ }).getAttribute("href"), "https://example.org/paper");
  await page.keyboard.press("Escape");
  await button.locator("css=:scope:focus").waitFor({ timeout: 3000 });
  assert.equal(await slide.locator("#chart").isVisible(), true);
});

test("an overflowing citation footer keeps the first chart evidence button reachable", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?pdfChart#first")).href);
  await page.addStyleTag({ content: ".cr-bib-footer { max-width: 220px; }" });
  await page.keyboard.press("ArrowRight");
  const footer = page.locator(".slide.active .cr-bib-footer");
  const button = footer.getByRole("button", { name: /Show evidence/ });
  await button.scrollIntoViewIfNeeded();
  assert.ok(await footer.evaluate(el => el.scrollWidth > el.clientWidth));
  assert.ok((await button.boundingBox()).x >= (await footer.boundingBox()).x);
});

test("historical spotlights share a modal, restore focus and link to the exact bibliography entry", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?historical&noIndex&collision#first")).href);
  const slide = page.locator(".slide.active");
  const thumb = slide.getByRole("button", { name: /Enlarge historical image.*Example portrait/ });
  const subject = slide.getByRole("button", { name: "View sitter" });
  const dialog = page.getByRole("dialog", { name: "An example <paper>" });
  const href = "#bibliography-2&ref=paper";
  assert.equal(await slide.getByRole("link", { name: "Source [1]" }).getAttribute("href"), href);
  for (const trigger of [thumb, subject]) {
    assert.equal(await trigger.getAttribute("aria-haspopup"), "dialog");
    await trigger.press("Enter");
    await dialog.waitFor();
    assert.equal(await dialog.getByRole("img", { name: "Example portrait" }).evaluate(async img => {
      await img.decode();
      return img.naturalWidth;
    }), 160);
    assert.equal(await dialog.evaluate(el => el.matches(":modal") && el.clientWidth === innerWidth &&
      el.clientHeight === innerHeight && el.scrollHeight === el.clientHeight), true);
    assert.match(await dialog.locator("#evd-d").innerText(), /A\. Chen.*2026[\s\S]*Section 3.*Example rights notice/);
    assert.equal(await dialog.getByRole("link", { name: /Original source/ }).getAttribute("href"), "https://example.org/paper");
    await page.keyboard.press("Shift+Tab");
    assert.equal(await dialog.locator(":focus").getAttribute("href"), href);
    await page.keyboard.press("Tab");
    assert.match(await dialog.locator(":focus").innerText(), /Close/);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await trigger.locator("css=:scope:focus").waitFor({ timeout: 3000 });
    assert.equal(await slide.locator("#chart .cr-cite").isVisible(), false);
  }
  await thumb.click();
  await dialog.getByRole("link", { name: "Bibliography [1]" }).click();
  await page.locator(".active .cr-bib-item[data-ref=paper]").waitFor();
  assert.equal(new URL(page.url()).hash, href);
  assert.equal(await page.locator(".active .cr-bib-item:visible").count(), 1);
});

test("historical galleries navigate credited images without leaving the dialog", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?historical&gallery&noIndex#first")).href);
  const trigger = page.getByRole("button", { name: /Enlarge historical image/ });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  assert.equal(await dialog.getByRole("button", { name: "Previous image" }).getAttribute("aria-disabled"), "true");
  await dialog.getByRole("button", { name: "Next image" }).click();
  assert.equal(await dialog.getByRole("img").getAttribute("alt"), "Example map");
  assert.equal(await dialog.getByRole("link", { name: /Original source/ }).getAttribute("href"), "https://example.org/map");
  assert.match(await dialog.locator("#evd-d").innerText(), /Map rights notice/);
  assert.equal(await dialog.getByRole("link", { name: /Bibliography/ }).getAttribute("href"), "#bibliography&ref=map");
  assert.equal(await dialog.getByRole("button", { name: "Next image" }).getAttribute("aria-disabled"), "true");
  assert.equal(await dialog.getByRole("button", { name: "Next image" }).evaluate(el => el === document.activeElement), true);
  await dialog.getByRole("button", { name: "Previous image" }).click();
  assert.equal(await dialog.getByRole("img").getAttribute("alt"), "Example portrait");
  await page.keyboard.press("Escape");
  await trigger.locator("css=:scope:focus").waitFor();
  const mapTarget = page.getByRole("button", { name: "View map" });
  await mapTarget.click();
  assert.equal(await dialog.getByRole("img").getAttribute("alt"), "Example map");
  await page.keyboard.press("Escape");
  await mapTarget.locator("css=:scope:focus").waitFor();
});

test("Escape closes a historical image dialog while preserving fullscreen", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?historical&noIndex#first")).href);
  await page.keyboard.press("f");
  assert.equal(await page.evaluate(() => !!document.fullscreenElement), true);
  const trigger = page.getByRole("button", { name: /Enlarge historical image.*Example portrait/ });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "An example <paper>" });
  await dialog.waitFor();
  const dialogElement = await dialog.elementHandle();
  await dialogElement.evaluate(el => {
    el.addEventListener("keydown", event => {
      if (event.key === "Escape") el.dataset.escapePrevented = String(event.defaultPrevented);
    });
  });
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden", timeout: 3000 });
  assert.equal(await dialogElement.getAttribute("data-escape-prevented"), "true");
  assert.equal(await page.evaluate(() => !!document.fullscreenElement), true);
  assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
});

test("authored source lines replace only matching automatic footer citations", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const url = (await fixtureURL(t, "engine/bibliography.browser.fixture.html?sourceLine#first"));
  await page.goto(url.href);
  const slide = page.locator(".slide.active");
  assert.equal(await slide.locator("[data-bibliography-refs]").innerText(),
    "Chen (2026) · Sections 3 and 4 · schematic, not data");
  assert.deepEqual(await slide.locator(".cr-bib-footer .cr-cite").allTextContents(), ["[3] Chen, 2026"]);
  const inline = slide.locator("#chart .cr-cite");
  assert.equal(await inline.isVisible(), false);
  await page.keyboard.press("ArrowRight");
  await inline.waitFor();
  await inline.click();
  assert.match(await page.getByRole("dialog").innerText(), /Observations/);

  await page.keyboard.press("Escape");
  await slide.locator("[data-bibliography-refs] a").click();
  await page.waitForURL("**#works&ref=paper%2Cwork-1");
  await slide.locator(".cr-bib-item:visible").nth(1).waitFor();
  assert.equal(await slide.locator(".cr-bib-item:visible").count(), 2);
  const paper = slide.locator(".cr-bib-index [data-ref=paper]");
  assert.match(await paper.innerText(), /Section 3[\s\S]*Section 4/);
});

test("repeated displayed uses share a marker while retaining their details and earliest step", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?duplicates#first")).href);
  const footer = page.locator(".active .cr-bib-footer .cr-cite");
  await footer.waitFor();
  assert.equal(await footer.count(), 1);
  assert.match(await footer.innerText(), /Chen, 2026/);
  await footer.click();
  await page.waitForURL("**#works&ref=paper");
  const entry = page.locator(".active [data-ref=paper]");
  assert.match(await entry.innerText(), /Section 3/);
  assert.match(await entry.innerText(), /Section 4/);
  assert.match(await entry.innerText(), /Another claim/);
  await entry.getByRole("link", { name: /First claim/ }).click();
  await footer.waitFor();
  assert.equal(await footer.count(), 1);
  assert.equal(await page.locator("#chart .cr-cite").count(), 1, "other works keep their own markers");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await footer.isVisible(), true);

  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?duplicatesInline#first")).href);
  const inline = page.locator("#chart .cr-cite");
  assert.equal(await inline.count(), 1);
  assert.equal(await inline.isVisible(), false);
  await page.keyboard.press("ArrowRight");
  await inline.waitFor();
  await inline.click();
  const dialog = page.getByRole("dialog");
  assert.match(await dialog.innerText(), /Section 3/);
  assert.match(await dialog.innerText(), /Section 4/);
});

test("inline and footer citation chips shrink with slide text across viewport sizes", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html#first")).href);
  const slide = page.locator(".slide.active");
  const footer = slide.locator(".cr-bib-footer .cr-cite");
  const inline = slide.locator("#chart .cr-cite");
  const heading = slide.getByRole("heading", { name: "First claim" });
  await footer.waitFor();
  await page.keyboard.press("ArrowRight");
  await inline.waitFor();

  const measure = async () => ({
    heading: (await heading.boundingBox()).height,
    footer: (await footer.boundingBox()).width,
    inline: (await inline.boundingBox()).width,
  });
  const wide = await measure();
  await page.setViewportSize({ width: 640, height: 600 });
  await page.waitForFunction(() => Math.abs(document.querySelector(".stage").getBoundingClientRect().width - innerWidth) < 1);
  const narrow = await measure();
  const textScale = narrow.heading / wide.heading;
  assert.ok(textScale < 0.75, `slide text should shrink, got ${textScale}`);
  for (const chip of ["footer", "inline"]) {
    const scale = narrow[chip] / wide[chip];
    assert.ok(Math.abs(scale - textScale) < 0.02, `${chip} chip scaled by ${scale}, expected ${textScale}`);
  }
});

test("citation chips remain opaque over slide graphics in both themes and citation skins", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/bibliography.browser.fixture.html?diagnose&surfaces#first")).href);
  await page.locator(".cr-bib-footer .cr-cite").waitFor();
  const transparent = await page.addStyleTag({ content: ".cr-cite { background: transparent !important; }" });
  const exposed = await page.evaluate(async () =>
    (await (await window.CracktroDeck.deck().diagnose()).scan("first", { samples: 0 })).findings);
  assert.ok(exposed.some(f => f.rule === "see-through-text" && f.text === "[1] Chen, 2026"), "the graphic exposes transparent citation text");
  await transparent.evaluate(node => node.remove());
  for (const skin of ["default", "academic", "science", "business"]) {
    for (const theme of skin === "default" ? ["light", "dark"] : ["light"]) {
      const result = await page.evaluate(async ({ skin, theme }) => {
        const deck = window.CracktroDeck.deck();
        deck.skin(skin);
        deck.scheme(theme);
        const scan = await (await deck.diagnose()).scan("first", { samples: 0 });
        const backgrounds = [...document.querySelectorAll(".slide.active .cr-cite")].map(el => getComputedStyle(el).backgroundColor);
        return { backgrounds, findings: scan.findings.filter(f => f.rule === "see-through-text" && ["[1] Chen, 2026", "[2]"].includes(f.text)) };
      }, { skin, theme });
      assert.equal(result.backgrounds.length, 2);
      assert.ok(result.backgrounds.every(background => /^rgb\(/.test(background)), `${skin} ${theme}: ${result.backgrounds}`);
      assert.deepEqual(result.findings, [], `${skin} ${theme}`);
    }
  }
});

test("PDF renders a paper bibliography with whole entries across numbered pages", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 650, height: 800 }, reducedMotion: "reduce", colorScheme: "dark" });
  const url = (await fixtureURL(t, "engine/bibliography.browser.fixture.html?many#first"));
  await page.goto(url.href);
  // Capture what was actually sent to the rasterizer, in PDF page order.
  await page.evaluate(() => {
    window.paperPages = [];
    const picture = CracktroPdf.picture;
    CracktroPdf.picture = (el, opts) => {
      if (el.matches(".cr-bib-page")) {
        const list = el.querySelector(".cr-bib-results"), style = getComputedStyle(list);
        window.paperPages.push({
          title: el.querySelector("h2").textContent,
          folio: el.querySelector("footer").textContent,
          font: style.fontFamily, paper: getComputedStyle(el).backgroundColor,
          fits: list.scrollHeight <= list.clientHeight,
          refs: [...list.querySelectorAll("article")].map(item => item.dataset.ref),
          numbers: [...list.querySelectorAll(".cr-bib-number")].map(item => item.textContent),
          controls: el.querySelectorAll("button, input, select").length,
        });
      }
      return picture(el, opts);
    };
  });
  await page.locator(".slide.active").waitFor();
  await page.keyboard.press("s");
  await page.locator("dialog.cr-shr input[value=pdf]").check();
  const [download] = await Promise.all([
    page.waitForEvent("download"), page.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  const pdf = await readFile(await download.path(), "latin1");
  const pages = await page.evaluate(() => window.paperPages);
  assert.ok(pages.length > 1);
  assert.equal(Number(pdf.match(/\/Type \/Pages .*\/Count (\d+)/)[1]), pages.length + 2);
  assert.deepEqual(pages.flatMap(p => p.refs), [...Array.from({ length: 20 }, (_, i) => `work-${i + 1}`), "paper"]);
  assert.deepEqual(pages.flatMap(p => p.numbers), Array.from({ length: 21 }, (_, i) => `[${i + 1}]`));
  pages.forEach((p, i) => {
    assert.equal(p.title, "Bibliography");
    assert.equal(p.folio, `References · ${i + 1}`);
    assert.match(p.font, /^Georgia/);
    assert.equal(p.paper, "rgb(255, 255, 255)");
    assert.equal(p.controls, 0);
    assert.ok(p.fits && p.refs.length, "each page contains whole entries within its margins");
  });
});

test("public citations follow steps, open accessibly, and link a searchable index to citing slides", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(15000);
  const url = (await fixtureURL(t, "engine/bibliography.browser.fixture.html")).href;
  await page.goto(url);
  const footer = page.locator(".active .cr-bib-footer a");
  assert.match(await footer.innerText(), /Chen, 2026/);
  assert.equal(await page.locator("#chart button").isVisible(), false);
  await footer.press("Enter");
  await page.waitForURL("**#works&ref=paper");
  await page.locator(".active .cr-bib-back").getByRole("link", { name: /First claim/ }).click();
  await page.getByRole("button", { name: "More tools" }).click();
  await page.getByRole("menuitem", { name: "Browse bibliography" }).click();
  const dialog = page.getByRole("dialog");
  assert.match(await dialog.innerText(), /Section 3/);
  assert.match(await dialog.innerText(), /An example <paper>/);
  assert.match(await dialog.innerText(), /2026-02-05 · Paris · Vol. 12 · Issue 3/);
  assert.equal(await dialog.locator("a").first().getAttribute("href"), "https://doi.org/10.1000/example");
  await dialog.locator("[data-ref=paper]").getByRole("button", { name: "Copy citation" }).click();
  assert.match(await page.locator("#copied").textContent(), /An example <paper>.*Chen.*doi.org\/10.1000\/example/);
  await page.keyboard.press("Escape");
  await page.locator("#chart button").click();
  assert.match(await dialog.innerText(), /Observations/);
  assert.equal(await dialog.locator("a").count(), 0);
  await page.keyboard.press("Escape");
  await page.locator(".cr-cite:focus").waitFor();
  await page.keyboard.press("n");
  assert.match(await page.locator("#speaker-notes").innerText(), /Review the results\.[\s\S]*See the comparison/);
  await page.goto(`${url}#works`);
  const index = page.locator(".active .cr-bib-index");
  await index.waitFor();
  assert.equal(await page.locator(".cr-bib-auto").count(), 0, "custom indexes are not duplicated");
  assert.equal(await index.locator("article").count(), 2);
  assert.equal(await index.locator("[data-ref=paper] .cr-bib-back").count(), 2);
  assert.equal(await index.getByRole("button", { name: "Copy citation" }).count(), 0);
  const exports = page.getByRole("navigation", { name: "Citation downloads" });
  async function exportCitation(format, filename) {
    const [download] = await Promise.all([
      page.waitForEvent("download"), exports.getByRole("link", { name: `Download ${format}` }).press("Enter"),
    ]);
    assert.equal(download.suggestedFilename(), filename);
    return readFile(await download.path(), "utf8");
  }
  const records = JSON.parse(await exportCitation("CSL-JSON", "bibliography.csl.json"));
  assert.deepEqual(records.map(record => record.title), ["An example <paper>", "Observations"]);
  const bibtex = await exportCitation("BibTeX", "bibliography.bib");
  assert.equal(bibtex.match(/@article\{paper,/g)?.length, 1);
  assert.match(bibtex, /@misc\{data,/);
  await index.getByRole("searchbox").pressSequentially("methodology");
  assert.equal(await index.locator("article:visible").count(), 1);
  await index.getByRole("link", { name: /Other claim/ }).click();
  await page.waitForURL("**#second");
  assert.equal(await page.locator(".slide.active .cr-cite").count(), 0);
  await page.keyboard.press("s");
  await page.locator("dialog.cr-shr input[value=pdf]").check();
  async function downloadPDF() {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).click();
    return readFile(await (await download).path(), "latin1");
  }
  const pdf = await downloadPDF();
  assert.match(pdf, /\/Type \/Pages .*\/Count 3\b/, "the short bibliography fits on a single page");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}?noIndex#uncited`);
  await page.keyboard.press("ArrowRight");
  assert.match(page.url(), /#uncited$/, "the automatic bibliography starts its own band, so Right nudges first");
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#bibliography");
  await page.locator(".active.cr-bib-auto").getByRole("heading", { name: "Bibliography" }).waitFor();
  const look = await page.evaluate(() => {
    const list = window.deck.list(), here = list.at(-1);
    return { id: here.id, group: here.group, shared: list.filter(s => s.group === here.group).length,
      font: getComputedStyle(document.querySelector(".cr-bib-auto h2")).fontFamily,
      deckFont: getComputedStyle(document.querySelector(".slide:not(.cr-bib-auto) h1")).fontFamily };
  });
  assert.deepEqual([look.id, look.group, look.shared], ["bibliography", "Bibliography", 1]);
  assert.doesNotMatch(look.font, /^system-ui/, "the built-in index uses the deck's display type");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`${url}?noIndex&themed#bibliography`);
  const skinned = await page.evaluate(() => {
    const auto = document.querySelector(".cr-bib-auto");
    return { font: getComputedStyle(auto.querySelector("h2")).fontFamily,
      rule: getComputedStyle(auto.querySelector("header")).borderBottomColor,
      bg: getComputedStyle(auto).getPropertyValue("--cr-ref-bg") };
  });
  assert.deepEqual(skinned, { font: "Georgia, serif", rule: "rgb(255, 123, 114)", bg: "light-dark(rgb(40,20,60), rgb(40,20,60))" },
    "the built-in index borrows the last band's accent, base and display type");
  await page.emulateMedia({ colorScheme: null });
  await page.goto(`${url}?noIndex#bibliography`);
  await page.locator(".active.cr-bib-auto").waitFor();
  assert.equal(await index.locator("article").count(), 2);
  assert.equal(await exports.getByRole("link").count(), 2);
  assert.equal(await page.getByRole("button", { name: "Next slide", exact: true }).isDisabled(), true);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.waitForURL("**#uncited");
  await page.getByRole("button", { name: "More tools" }).click();
  await page.getByRole("menuitem", { name: "Browse bibliography" }).click();
  assert.equal(await dialog.locator("article").count(), 2);
  await dialog.getByRole("combobox").selectOption({ label: "Discussion" });
  assert.equal(await dialog.locator("article:visible").count(), 1);
  assert.doesNotMatch(await dialog.innerText(), /The first claim/);
  await dialog.getByRole("button", { name: "Copy citation" }).click();
  const fallback = dialog.getByRole("textbox", { name: "Citation to copy" });
  assert.match(await fallback.inputValue(), /An example <paper>.*Chen.*doi.org\/10.1000\/example/);
  assert.equal(await dialog.locator("textarea:focus").count(), 1);
  await dialog.getByRole("link", { name: /Other claim/ }).click();
  await page.waitForURL("**#second");
  assert.equal(await dialog.isVisible(), false);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press("s");
  await page.locator("dialog.cr-shr input[value=pdf]").check();
  assert.match(await downloadPDF(), /\/Type \/Pages .*\/Count 4\b/);
  assert.match(await page.locator("#appendix").textContent(), /The first claim.*The second claim.*Observations/);
  await page.locator("#shr-pick summary").click();
  await page.getByRole("button", { name: "Current", exact: true }).click();
  assert.match(await downloadPDF(), /\/Type \/Pages .*\/Count 2\b/);
  assert.match(await page.locator("#appendix").textContent(), /An example <paper>.*The second claim/);
  assert.doesNotMatch(await page.locator("#appendix").textContent(), /The first claim|Observations/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}?view=reading#works`);
  await page.locator(".cracktro-reader [data-ref=paper]").getByRole("link", { name: /First claim/ }).click();
  assert.match(await page.locator(".cracktro-reader").innerText(), /The first claim/);
  await page.goto(`${url}?embed=1&slide=first`);
  await page.locator(".active .cr-bib-footer span").waitFor();
  assert.equal(await page.locator(".active .cr-bib-footer :is(button, a)").count(), 0);
  await page.getByRole("button", { name: "References" }).click();
  assert.match(await dialog.innerText(), /The first claim/);
  assert.doesNotMatch(await dialog.innerText(), /The second claim/);
  await page.goto(`${url}?embed=1&slide=uncited&noIndex`);
  assert.equal(await page.locator(".cr-bib-embed, .active .cr-bib-footer").count(), 0);
  await page.goto(`${url}?noIndex&collision#bibliography`);
  await page.locator(".active").getByRole("heading", { name: "Conclusion" }).waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#bibliography-2");
  await page.goto(`${url}?noIndex&uncited#uncited`);
  assert.equal(await page.locator(".cr-bib-auto").count(), 0);
  assert.equal(await page.getByRole("button", { name: "Next slide", exact: true }).isDisabled(), true);
  assert.deepEqual(errors, []);
});
