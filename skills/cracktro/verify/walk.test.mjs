import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseCLI, walk } from "./walk.mjs";

test("walk CLI help and options need no browser", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./walk.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /console errors/);
  assert.equal(parseCLI(["https://example.test/"]).outDir, undefined);
  assert.deepEqual(parseCLI(["https://example.test/", "a,b", "--max-steps", "2"]).ids, ["a", "b"]);
  assert.equal(parseCLI(["file:///tmp/extracted/index.html"]).url, "file:///tmp/extracted/index.html");
  assert.throws(() => parseCLI(["https://example.test/", "--max-steps", "0"]), /positive integers/);
});

function fixture({ errorAtStep = false, invalidLazySlide = false } = {}) {
  const listeners = new Map(), shots = [];
  let index = 0, step = 0, settled = false, closed = false;
  const slides = [{ id: "intro", index: 0 }, { id: "end", index: 1 }];
  const deck = {
    slides: [{}, {}], list: () => slides, kiosk() {}, tour() {}, motion() {},
    go(i) {
      index = i; step = 0; settled = false;
      if (invalidLazySlide && i === 1) this.slides[i] = { onNext() {} };
    },
    state: () => ({ index, settled, steps: [step, index ? 1 : 2] }),
    async whenSettled() { settled = true; },
    step() {
      if (step < (index ? 1 : 2)) {
        step++;
        if (errorAtStep && step === 1) listeners.get("console")({ type: () => "error", text: () => "step failed" });
        return true;
      }
      return false;
    },
  };
  const page = {
    on: (name, fn) => listeners.set(name, fn), setDefaultTimeout() {},
    async goto() { return { ok: () => true }; }, async waitForFunction() {},
    async evaluate(fn, arg) {
      const previous = globalThis.window;
      globalThis.window = { CracktroDeck: { deck: () => deck } };
      try { return await fn(arg); } finally { globalThis.window = previous; }
    },
    async screenshot(options) { shots.push(options.path); },
  };
  return { shots, closed: () => closed, chromium: { async launch() {
    return { async newPage() { return page; }, async close() { closed = true; } };
  } } };
}

test("walk visits all consumed steps, reports status and optionally captures them", async () => {
  const root = await mkdtemp(join(tmpdir(), "cracktro-walk-"));
  try {
    const browser = fixture(), logs = [];
    assert.deepEqual(await walk({ url: "https://example.test/", chromium: browser.chromium, log: line => logs.push(line) }), { slides: 2, frames: 5 });
    assert.deepEqual(logs.slice(0, 5), ["intro step 0 [0/2]", "intro step 1 [1/2]", "intro step 2 [2/2]", "end step 0 [0/1]", "end step 1 [1/1]"]);
    assert.equal(browser.shots.length, 0);
    const capture = fixture();
    assert.deepEqual(await walk({ url: "https://example.test/", ids: ["end"], outDir: root, chromium: capture.chromium, log() {} }), { slides: 1, frames: 2 });
    assert.equal(capture.shots.length, 2);
    assert.deepEqual(await readdir(root), []);
    assert.ok(capture.closed());
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("walk fails on errors emitted during a step and closes the browser", async () => {
  const browser = fixture({ errorAtStep: true });
  await assert.rejects(walk({ url: "https://example.test/", chromium: browser.chromium, log() {} }), /Browser errors:\nstep failed/);
  assert.ok(browser.closed());
});

test("walk checks stepped-slide hooks after visiting a lazy slide", async () => {
  const browser = fixture({ invalidLazySlide: true });
  await assert.rejects(walk({ url: "https://example.test/", chromium: browser.chromium, log() {} }),
    /Slide id "end".*missing enter, steps, onPrev\(\)/);
});
