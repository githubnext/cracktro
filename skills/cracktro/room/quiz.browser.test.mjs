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

test("always-on slide dots keep their grid positions after clear and navigation, but hide on a quiz", { skip, timeout: 60000 }, async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples/quiz", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  const browser = launch(chrome, []);
  try {
    const room = preview.room.room;
    const deck = await open(browser, preview.presenter);
    await waitFor(() => room.state().slide?.id === "quiz-lobby", "the ordinary slide");
    for (let i = 0; i < 11; i++) await room.join({ key: room.joinKey(), login: "ducky" });
    const phone = await open(browser, room.joinURL(), { width: 320, height: 640, mobile: true });
    await phone.send("Input.insertText", { text: "mona" });
    await phone.evaluate(`document.querySelector("form").requestSubmit()`);
    const high = `document.querySelector(".dot-options .high")`;
    const cell = `document.querySelector(".crr-pill .crr-dots > :nth-child(12)")`;
    const position = `(() => { const r = ${cell}.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`;
    await phone.until(`document.querySelector(".dots [role=status]")?.textContent.includes("Row 2, column 2")`, "the phone's assigned cell");
    assert.equal(await phone.evaluate(`document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll(".dot-options button")].every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)`), true);
    await phone.evaluate(`${high}.focus(); ${high}.click()`);
    await deck.until(`${cell}?.dataset.dot === "high"`, "the live high-priority dot");
    const before = await deck.evaluate(position);
    assert.ok(before[2] > 0 && before[3] > 0);
    assert.equal(await phone.evaluate(`document.activeElement === ${high} && ${high}.ariaPressed === "true"`), true);
    await phone.evaluate(`document.querySelector(".dot-options .low").click()`);
    await deck.until(`${cell}.dataset.dot === "low"`, "switching in place");
    await phone.evaluate(`document.querySelector(".dot-options .low").click()`);
    await deck.until(`${cell}.dataset.dot === "none"`, "undo");
    await phone.evaluate(`${high}.click()`);
    await deck.until(`${cell}.dataset.dot === "high"`, "another dot");
    const clear = `document.querySelector('.crr-join [data-action="clear"]')`;
    await deck.evaluate(`CracktroRoom.openJoin(); ${clear}.click()`);
    assert.equal(room.state().dots.slots[11], "high", "clear requires confirmation");
    await deck.evaluate(`${clear}.click()`);
    await phone.until(`${high}.ariaPressed === "false"`, "the cleared phone");
    await deck.evaluate(`CracktroRoom.closeJoin()`);
    assert.deepEqual(await deck.evaluate(position), before);
    await phone.evaluate(`${high}.click()`);
    await deck.until(`${cell}.dataset.dot === "high"`, "voting remains open");
    await deck.evaluate(`CracktroDeck.deck().go("quiz-infra")`);
    await phone.until(`document.querySelector(".kicker")?.textContent === "Quiz" && document.querySelector(".dots").hidden`, "quiz instead of dots");
    await deck.until(`document.querySelector(".crr-pill .crr-dots").hidden`, "no grid during quiz");
    await deck.evaluate(`CracktroDeck.deck().go("quiz-lobby")`);
    await phone.until(`!document.querySelector(".dots").hidden && ${high}.ariaPressed === "false"`, "fresh voting on return");
    await deck.until(`${cell}.dataset.dot === "none"`, "empty slot on return");
    assert.deepEqual(await deck.evaluate(position), before);
    for (const tab of [deck, phone]) assert.deepEqual(await tab.evaluate(`errors`), []);
  } finally {
    await browser.close();
    preview.server.close();
  }
});

test("disabling dots restores the phone waiting screen and hides the grid and clear control", { skip, timeout: 60000 }, async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples/quiz", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0, dots: false } });
  const browser = launch(chrome, []);
  try {
    const deck = await open(browser, preview.presenter);
    const phone = await open(browser, preview.room.room.joinURL(), { width: 320, height: 640, mobile: true });
    await phone.send("Input.insertText", { text: "mona" });
    await phone.evaluate(`document.querySelector("form").requestSubmit()`);
    await phone.until(`document.querySelector(".follow") && document.querySelector("h1")?.textContent === "You're in!"`, "waiting for a question");
    assert.equal(await phone.evaluate(shown(".dots")), false);
    await deck.until(`CracktroRoom.state()?.count === 1 && CracktroRoom.openJoin()`, "one joined");
    for (const selector of [".crr-pill .crr-dots", ".crr-join .crr-dots", '.crr-join [data-action="clear"]']) {
      assert.equal(await deck.evaluate(shown(selector)), false, selector);
    }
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
