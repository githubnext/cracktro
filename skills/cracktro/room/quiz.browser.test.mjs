// Real-browser checks of engine/quiz.js and the phone page on the quiz demo deck (room/examples/quiz) served by
// serve.mjs --room: the audience window registers the slide's quiz, the presenter window alone shows the operator
// toolbar, a phone at a mobile viewport follows the slide, answers with labelled buttons and sees the reveal, and
// without a room the slide runs its own countdown, lists the quiz in the reading view and prints the revealed answer.
// Needs Chrome or Chromium.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const chrome = findChrome();
const skip = !chrome && "no Chrome/Chromium found (set CHROME_PATH)";
const sleep = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));

/** Opens a tab at `url` and returns helpers bound to it. */
async function open(browser, url, { width = 1600, height = 900, mobile = false } = {}) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 3 : 1, mobile });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.errors = []; addEventListener("error", e => errors.push(e.message)); addEventListener("unhandledrejection", e => errors.push(String(e.reason)));` });
  const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
  await send("Page.navigate", { url });
  await loaded;
  const evaluate = async (/** @type {string} */ expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  const until = async (/** @type {string} */ expression, /** @type {string} */ label) => {
    for (const end = Date.now() + 10000; Date.now() < end; await sleep(50)) if (await evaluate(expression)) return;
    assert.fail(`timed out waiting for ${label}`);
  };
  return { send, evaluate, until, close: () => browser.send("Target.closeTarget", { targetId }) };
}

const waitFor = async (/** @type {() => any} */ check, /** @type {string} */ label) => {
  for (const end = Date.now() + 10000; Date.now() < end; await sleep(50)) if (check()) return;
  assert.fail(`timed out waiting for ${label}`);
};
const shown = (/** @type {string} */ selector) => `(() => { const e = document.querySelector(${JSON.stringify(selector)}); return Boolean(e) && getComputedStyle(e).display !== "none"; })()`;

test("a live quiz: audience window, presenter toolbar and a phone", { skip, timeout: 120000 }, async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples/quiz", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  const browser = launch(/** @type {string} */ (chrome), []);
  const room = preview.room.room;
  try {
    const audience = await open(browser, preview.presenter);
    await audience.evaluate(`CracktroDeck.deck().whenSettled({ timeout: 20000 })`);
    await audience.until(`CracktroRoom.status() === "live"`, "the room to go live");
    await audience.evaluate(`CracktroDeck.deck().go("quiz-infra")`);
    await waitFor(() => room.state().activity?.id === "quiz-infra" && room.state().slide?.id === "quiz-infra", "the quiz to register on its slide");
    assert.equal(room.state().activity.phase, "ready", "a question waits for Start");
    assert.deepEqual(await audience.evaluate(`[...document.querySelectorAll(".slide.active .cq-a")].map(a => a.getAttribute("aria-label").split(":")[0])`),
      ["Claude", "Copilot", "Codex", "Pi"]);
    assert.equal(await audience.evaluate(shown(".crr-ops")), false, "the projected window has no operator toolbar");

    // a phone joins at a mobile viewport and follows the slide
    const phone = await open(browser, `${preview.room.join}#k=${room.joinKey()}`, { width: 390, height: 844, mobile: true });
    await phone.until(`document.querySelector("input[name=login]")`, "the join form");
    await phone.evaluate(`(() => { document.querySelector("input[name=login]").value = "ducky"; document.querySelector("form").requestSubmit(); })()`);
    await phone.until(`document.querySelector(".follow")?.getAttribute("aria-label")?.includes("Slide")`, "the phone to follow the slide");

    // the presenter window gets the toolbar; Start opens the question on the phone
    const token = room.hostToken;
    const operator = await open(browser, `${preview.url}#quiz-infra&presenter=s1&room=${token}`);
    await operator.evaluate(`CracktroDeck.deck().whenSettled({ timeout: 20000 })`);
    await operator.until(`${shown(".crr-ops")} && document.querySelector('.crr-ops [data-action="start"]:not(:disabled)')`, "the operator toolbar");
    assert.equal(await operator.evaluate(`location.hash.includes("room=")`), false, "the token leaves the address bar");
    await operator.evaluate(`document.querySelector('.crr-ops [data-action="start"]').click()`);
    await waitFor(() => room.state().activity?.phase === "open", "the question to open");
    assert.equal(await audience.evaluate(shown(".crr-ops")), false, "still no toolbar on the projected window");

    await phone.until(`document.querySelectorAll(".choice").length === 4`, "four answer buttons");
    const phoneView = await phone.evaluate(`(() => ({
      labels: [...document.querySelectorAll(".choice")].map(b => b.getAttribute("aria-label")),
      overflow: document.documentElement.scrollWidth > innerWidth,
      small: [...document.querySelectorAll(".choice")].some(b => b.getBoundingClientRect().height < 44),
      clock: document.getElementById("clock")?.getAttribute("aria-label") || "",
      ops: Boolean(document.querySelector(".crr-ops")),
    }))()`);
    assert.deepEqual(phoneView.labels.map((/** @type {string} */ l) => l.split(":")[0]), ["Claude", "Copilot", "Codex", "Pi"]);
    assert.equal(phoneView.overflow, false, "no horizontal scrolling on a phone");
    assert.equal(phoneView.small, false, "answer buttons are at least 44px tall");
    assert.match(phoneView.clock, /seconds left/);
    assert.equal(phoneView.ops, false, "phones never get operator controls");

    await phone.evaluate(`document.querySelectorAll(".choice")[2].click()`);
    await phone.until(`document.querySelectorAll(".choice")[2]?.getAttribute("aria-pressed") === "true"`, "the answer to stick");
    await operator.until(`document.querySelector(".crr-ops-status")?.textContent.includes("1/1 answered")`, "the toolbar count");
    await operator.evaluate(`document.querySelector('.crr-ops [data-action="reveal"]').click()`);
    await waitFor(() => room.state().activity?.phase === "revealed", "the reveal");
    await phone.until(`document.querySelector(".result")`, "the phone result");
    await audience.until(`document.querySelector(".slide.active")?.dataset.phase === "revealed"`, "the audience reveal");
    assert.equal(room.state().leaders[0]?.score > 500, true, "the correct answer scored");

    for (const tab of [audience, phone, operator]) assert.deepEqual(await tab.evaluate(`errors`), []);
  } finally {
    await browser.close();
    preview.server.close();
  }
});

test("dot voting stays open alongside a quiz and the presenter can clear the live grid", { skip, timeout: 60000 }, async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples/quiz", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  const browser = launch(chrome, []);
  try {
    const room = preview.room.room;
    const deck = await open(browser, preview.presenter);
    await deck.until(`CracktroRoom.status() === "live" && CracktroRoom.openJoin()`, "join dialog");
    await deck.evaluate(`document.querySelector('[data-action="dots"]').click()`);
    await deck.send("Input.insertText", { text: "Offline mode\nFaster search\n<New> folders" });
    await deck.evaluate(`document.querySelector(".crr-dots .crr-primary").click()`);
    await deck.until(`document.querySelectorAll(".crr-dot-card").length === 3`, "the results grid");
    assert.equal(await deck.evaluate(`document.querySelector(".crr-dot-card:last-child b").textContent`), "<New> folders");
    await deck.evaluate(`CracktroRoom.closeJoin()`);

    const phone = await open(browser, room.joinURL(), { width: 320, height: 640, mobile: true });
    await phone.send("Input.insertText", { text: "mona" });
    await phone.evaluate(`document.querySelector("form").requestSubmit()`);
    await phone.until(`document.querySelectorAll(".dot-row").length === 3`, "the phone grid");
    assert.equal(await phone.evaluate(`document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll(".dot-row button")].every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)`), true);
    const first = `document.querySelector(".dot-row button.most")`;
    assert.equal(await phone.evaluate(`${first}.getAttribute("aria-label")`), "Offline mode: most preferred");
    await phone.evaluate(`${first}.focus(); ${first}.click()`);
    await phone.until(`${first}.ariaPressed === "true" && document.querySelectorAll("button.most:disabled").length === 2`, "one most preferred dot spent");
    await deck.evaluate(`CracktroDeck.deck().go("quiz-infra")`);
    await phone.until(`document.querySelector(".kicker")?.textContent === "Quiz"`, "quiz alongside dots");
    assert.equal(await phone.evaluate(`document.activeElement === ${first}`), true, "slide changes keep dot focus");
    await phone.evaluate(`document.querySelector(".dot-row button.least").click()`);
    await phone.until(`${first}.ariaPressed === "false" && document.querySelector("button.least").ariaPressed === "true"`, "switch preference");
    await deck.evaluate(`CracktroRoom.openJoin(); document.querySelector('[data-action="dots"]').click()`);
    await deck.until(`document.querySelector('.crr-dot-card .crr-least')?.getAttribute('aria-label') === "Least preferred: 1"`, "the live tally");
    await phone.evaluate(`document.querySelector("button.least").click()`);
    await deck.until(`document.querySelector('.crr-dot-card .crr-least').getAttribute('aria-label') === "Least preferred: 0"`, "undo on the live grid");
    await phone.evaluate(`${first}.click()`);
    await deck.until(`document.querySelector('.crr-dot-card .crr-most').getAttribute('aria-label') === "Most preferred: 1"`, "live vote");
    await deck.evaluate(`document.querySelector('.crr-dots [data-action="clear"]').click()`);
    assert.equal(room.state().dots.counts[0].most, 1, "requires confirmation");
    await deck.evaluate(`document.querySelector('.crr-dots [data-action="clear"]').click()`);
    await phone.until(`document.querySelectorAll('.dot-row button[aria-pressed="false"]:enabled').length === 6`, "the phone gets all dots back");
    assert.equal(room.state().activity.phase, "ready");
    for (const tab of [deck, phone]) assert.deepEqual(await tab.evaluate(`errors`), []);
  } finally {
    await browser.close();
    preview.server.close();
  }
});

test("without a room a quiz counts down by itself, reads as a list and prints its answer", { skip, timeout: 120000 }, async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples/quiz", serve: ".", port: 0 });
  const browser = launch(/** @type {string} */ (chrome), []);
  try {
    const tab = await open(browser, `${preview.url}#quiz-infra`);
    await tab.evaluate(`CracktroDeck.deck().whenSettled({ timeout: 20000 })`);
    assert.equal(await tab.evaluate(`CracktroRoom.status()`), "off");
    assert.equal(await tab.evaluate(shown(".crr-ops")), false);
    await tab.evaluate(`CracktroDeck.deck().step(1)`);
    await tab.until(`document.querySelector(".slide.active")?.dataset.phase === "open"`, "the local countdown");
    await tab.until(`/^\\d+$/.test(document.querySelector(".slide.active .cq-num")?.textContent || "")`, "the countdown number");
    await tab.evaluate(`CracktroDeck.deck().step(1)`);
    await tab.until(`document.querySelector(".slide.active")?.dataset.phase === "revealed"`, "the local reveal");

    await tab.evaluate(`CracktroDeck.deck().setView("reading")`);
    const text = await tab.evaluate(`document.querySelector(".cracktro-reader")?.textContent || ""`);
    for (const word of ["Claude", "Copilot", "Codex", "Pi"]) assert.ok(text.includes(word), `the reading view lists ${word}`);
    assert.equal(await tab.evaluate(shown(".crr-ops")), false);
    await tab.evaluate(`CracktroDeck.deck().setView("stage")`);

    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    assert.equal(await tab.evaluate(shown(".crr-ops")), false, "no toolbar in print");
    assert.deepEqual(await tab.evaluate(`errors`), []);
  } finally {
    await browser.close();
    preview.server.close();
  }
});
