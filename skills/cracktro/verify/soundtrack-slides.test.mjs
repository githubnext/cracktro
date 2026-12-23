import assert from "node:assert/strict";
import { test } from "node:test";
import { soundtrackSlides } from "./soundtrack-slides.mjs";

test("soundtrack manifest lists generated slides with live step counts", async () => {
  const slides = [{ id: "title", group: "intro", index: 0 }, { id: "alignment", group: "naming", index: 1 },
    { id: "bibliography", group: "Bibliography", index: 2 }];
  const steps = [null, 3, 0];
  let index = 0;
  const deck = {
    list: () => slides, kiosk() {}, tour() {}, motion() {},
    go(i) { index = i; }, async whenSettled() {}, step: () => assert.fail("manifest collection must not trigger steps"),
    state: () => ({ index, settled: true, steps: steps[index] === null ? null : [0, steps[index]] }),
  };
  const page = {
    on() {}, setDefaultTimeout() {}, async goto() { return { ok: () => true }; }, async waitForFunction() {},
    async evaluate(fn, arg) {
      const previous = globalThis.window;
      globalThis.window = { CracktroDeck: { deck: () => deck } };
      try { return await fn(arg); } finally { globalThis.window = previous; }
    },
  };
  const chromium = { async launch() { return { async newPage() { return page; }, async close() {} }; } };
  assert.deepEqual(await soundtrackSlides({ url: "https://example.test/", chromium }), [
    { id: "title", group: "intro", steps: 0 },
    { id: "alignment", group: "naming", steps: 3 },
    { id: "bibliography", group: "Bibliography", steps: 0, quiet: true },
  ]);
});

test("soundtrack manifest can also return the score the live deck declared", async () => {
  const deck = {
    list: () => [{ id: "title", group: "intro", index: 0 }], kiosk() {}, tour() {}, motion() {},
    go() {}, async whenSettled() {}, step: () => false, state: () => ({ index: 0, settled: true, steps: null }),
    soundState: () => ({ available: true, on: false, score: { bpm: 60, slides: { title: false } } }),
  };
  const page = {
    on() {}, setDefaultTimeout() {}, async goto() { return { ok: () => true }; }, async waitForFunction() {},
    async evaluate(fn, arg) {
      const previous = globalThis.window;
      globalThis.window = { CracktroDeck: { deck: () => deck } };
      try { return await fn(arg); } finally { globalThis.window = previous; }
    },
  };
  const chromium = { async launch() { return { async newPage() { return page; }, async close() {} }; } };
  assert.deepEqual(await soundtrackSlides({ url: "https://example.test/?score=1", chromium, score: true }), {
    slides: [{ id: "title", group: "intro", steps: 0 }],
    score: { bpm: 60, slides: { title: false } },
  });
});
