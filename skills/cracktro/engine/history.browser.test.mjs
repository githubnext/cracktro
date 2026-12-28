import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "../perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("aw.history draws timed events to scale in hours and leaves dated ones in days", { timeout: 30000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("**/history", route => route.fulfill({ contentType: "text/html",
    body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="/starter/favicon.svg"><body><script type="module" src="/engine/runtime.js"></script>' }));
  await page.goto(`http://127.0.0.1:${server.address().port}/history`);
  const draw = (dates, options = {}) => page.evaluate(({ dates, options }) => {
    const seen = [];
    const view = CracktroDeck.aw.history({ events: dates.map((date, i) => ({ date, title: `Event ${i}` })), ...options, onProgress: (_, date) => seen.push(date) });
    const all = (selector, read) => [...view.el.querySelectorAll(selector)].map(read);
    view.reset(-1);
    return {
      x: all(".hs-ev", e => parseFloat(e.style.left)),
      times: all("time", e => [e.textContent, e.dateTime]),
      ticks: all(".hs-tick", e => [parseFloat(e.style.left), e.textContent]),
      big: view.el.querySelector(".hs-date").textContent,
      label: view.el.getAttribute("aria-label"),
      last: new Date(seen.at(-1)).toISOString(), stops: view.stops,
    };
  }, { dates, options });

  await t.test("one day", async () => {
    const day = await draw(["1815-06-18T09:00", "1815-06-18T11:30", "1815-06-18T13:15", "1815-06-18T13:30"], { scale: 200, start: 100 });
    assert.deepEqual(day.x, [100, 600, 950, 1000]);
    assert.deepEqual(day.ticks, [[100, "09:00"], [300, "10:00"], [500, "11:00"], [700, "12:00"], [900, "13:00"]]);
    assert.deepEqual(day.times[1], ["11:30", "1815-06-18T11:30"]);
    assert.equal(day.label, "09:00: Event 0; 11:30: Event 1; 13:15: Event 2; 13:30: Event 3");
    assert.equal(day.big, "13:00");
    assert.equal(day.last, "1815-06-18T13:30:00.000Z");
    assert.equal(day.stops, 5);
  });
  await t.test("hour labels thin out before they collide", async () => {
    const small = await draw(["1815-06-18T09:00", "1815-06-18T13:00"], { scale: 50, start: 100 });
    assert.deepEqual(small.ticks, [[100, "09:00"], [200, "11:00"], [300, "13:00"]]);
  });
  await t.test("across midnight the cards and the midnight tick name the day", async () => {
    const night = await draw(["1815-06-17T22:20", "1815-06-18T01:40"]);
    assert.deepEqual(night.times.map(([text]) => text), ["17 Jun 22:20", "18 Jun 01:40"]);
    assert.deepEqual(night.ticks.map(([, text]) => text), ["23:00", "18 Jun", "01:00"]);
  });
  await t.test("dates keep their compressed gaps, month ticks and full labels", async () => {
    const days = await draw(["2024-01-10", "2024-01-14", "2024-03-02"]);
    assert.deepEqual(days.x.map(Math.round), [260, 490, Math.round(490 + 170 + Math.sqrt(48) * 30)]);
    assert.deepEqual(days.ticks.map(([, text]) => text), ["Feb", "Mar"]);
    assert.deepEqual(days.times[0], ["10 Jan 2024", "2024-01-10"]);
    assert.equal(days.big, "Mar 2024");
    assert.equal(days.last, "2024-03-02T00:00:00.000Z");
  });
  await t.test("mixed or malformed times are rejected", async () => {
    for (const dates of [["1815-06-18", "1815-06-18T11:30"], ["1815-06-18T11"], ["1815-06-18T25:00"]])
      await assert.rejects(draw(dates), /invalid date/);
  });
});
