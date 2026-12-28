import { fixtureURL } from "../../perf/perf.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { launchBrowser, loadPlaywright } from "../../verify/shoot.mjs";

test("demo directory preserves its links and lets scrolling keys reach the region", async () => {
  let definition;
  const previousWindow = globalThis.window, previousDocument = globalThis.document;
  globalThis.window = { CracktroDeck: { slide(value) { definition = value; } } };
  globalThis.document = { documentElement: { dataset: { cracktroDemoBase: "/gallery/" } } };
  try {
    await import("./feature-demos.js");
    const element = (tag, attrs = {}, ...children) => ({
      tag, attrs, children: children.flat(Infinity),
      addEventListener(type, handler) { this[type] = handler; },
    });
    const slide = definition.build({ h: element, s: element, head: element, em: text => text, preview: node => node });
    const map = slide.el.children[1], scroll = map.children[1], directory = scroll.children[0];
    const links = directory.children.map(item => item.children[0]);
    assert.equal(links.length, 19);
    assert.ok(links.some(link => link.attrs.href === "/gallery/dc-traffic/" && link.attrs.target === "_blank"));
    assert.ok(links.some(link => link.attrs.href === "/gallery/tempo-tracking/" && link.attrs.target === "_blank"));
    assert.ok(links.some(link => link.attrs.href === "/gallery/allocation-lab/" && link.attrs.target === "_blank"));
    assert.ok(links.some(link => link.attrs.href === "/gallery/llguidance/" && link.attrs.target === "_blank"));
    assert.equal(links[0].attrs.href, "/gallery/the-last-chlorine/");
    assert.equal(links[0].attrs.rel, "noopener noreferrer");
    assert.ok(links.some(link => link.attrs.href === "/gallery/waterloo/"));
    assert.equal(links.at(-1).attrs.href, "#feature-city");
    assert.equal(scroll.attrs.tabindex, "0");
    let stopped = false;
    scroll.keydown({ key: "ArrowDown", stopPropagation() { stopped = true; } });
    assert.ok(stopped);
    stopped = false;
    scroll.keydown({ key: "ArrowRight", stopPropagation() { stopped = true; } });
    assert.equal(stopped, false);
  } finally {
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
  }
});

test("demo directory fits and remains accessible as it grows", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  await page.goto((await fixtureURL(t, "engine/feature-demos.browser.fixture.html#feature-demos")).href);
  const scroll = page.getByRole("region", { name: "Demo directory" });
  const links = scroll.locator("a");
  assert.equal(await links.count(), 19);
  const initial = await scroll.evaluate(el => ({
    clientHeight: el.clientHeight, scrollHeight: el.scrollHeight,
    columns: getComputedStyle(el.firstElementChild).gridTemplateColumns.split(" ").length,
    bottom: el.getBoundingClientRect().bottom, slideBottom: el.closest(".slide").getBoundingClientRect().bottom,
  }));
  assert.equal(initial.columns, 4);
  assert.ok(initial.scrollHeight <= initial.clientHeight + 1, JSON.stringify(initial));
  assert.ok(initial.bottom <= initial.slideBottom, JSON.stringify(initial));
  assert.equal(await links.filter({ hasText: "Your repo is a city" }).getAttribute("href"), "#feature-city");
  assert.equal(await links.first().getAttribute("target"), "_blank");
  assert.equal(await links.first().getAttribute("rel"), "noopener noreferrer");

  await scroll.evaluate(el => {
    const list = el.firstElementChild;
    for (let i = 0; i < 12; i++) list.append(list.firstElementChild.cloneNode(true));
  });
  assert.ok(await scroll.evaluate(el => el.scrollHeight > el.clientHeight));
  await scroll.focus();
  await page.keyboard.press("End");
  await page.waitForFunction(() => {
    const el = document.querySelector(".ct-demo-scroll");
    return el.scrollTop > 0;
  });
  await links.last().focus();
  const visible = await links.last().evaluate(el => {
    const item = el.getBoundingClientRect(), region = el.closest(".ct-demo-scroll").getBoundingClientRect();
    return item.bottom <= region.bottom && item.top >= region.top;
  });
  assert.ok(visible, "keyboard focus brings the final link into view");
});
