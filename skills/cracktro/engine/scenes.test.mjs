import assert from "node:assert/strict";
import test from "node:test";

// Load the real stepper without mounting a deck.
globalThis.window = {};
globalThis.document = { createElement: () => ({ setAttribute() {}, append() {}, addEventListener() {} }) };
globalThis.location = { search: "?motion=on", hash: "" };
globalThis.matchMedia = () => ({ matches: false });
globalThis.MutationObserver = class { observe() {} };
await import("./runtime.js");
await import("./scenes.js");
const { CracktroDeck: deck, CracktroScenes: { create } } = window;

function fixture(options = {}) {
  let now = 1000;
  deck.now = () => now;
  deck.reducedMotion = () => false;
  const frames = [];
  const scene = create([
    {},
    { bar: { duration: 100 }, label: { delay: 50, duration: 100 }, dot: { delay: 75, duration: 0 } },
    { result: { duration: 200 } },
  ], {
    describe: ["Build", "Result"],
    render: (i, progress) => frames.push([i, { ...progress }]),
    ...options,
  });
  return { scene, frames, advance(ms) { now += ms; scene.tick(now); } };
}

test("overlapping cues share a deck clock and settle at the latest end", () => {
  const { scene, frames, advance } = fixture();
  assert.deepEqual(frames, [[0, {}]]);
  assert.equal(scene.remaining(), 0);
  assert.equal(scene.onNext(), true);
  assert.equal(scene.describe(1), "Build");
  assert.equal(scene.remaining(), 150);
  advance(40);
  assert.deepEqual(frames.at(-1), [1, { bar: 0.4, label: 0, dot: 0 }]);
  advance(35);
  assert.deepEqual(frames.at(-1), [1, { bar: 0.75, label: 0.25, dot: 1 }]);
  assert.equal(scene.remaining(), 75);
  advance(100);
  assert.deepEqual(frames.at(-1), [1, { bar: 1, label: 1, dot: 1 }]);
  assert.equal(scene.remaining(), 0);
});

test("rapid Next advances by default; Prev and reverse entry never replay interrupted cues", () => {
  const { scene, frames, advance } = fixture();
  scene.onNext();
  advance(20);
  scene.onNext();
  advance(10);
  assert.deepEqual(frames.at(-1), [2, { result: 0.05 }]);
  assert.equal(scene.onPrev(), true);
  assert.deepEqual(frames.at(-1), [1, { bar: 1, label: 1, dot: 1 }]);
  const count = frames.length;
  advance(30);
  assert.equal(frames.length, count);
  scene.enter(-1);
  assert.deepEqual(scene.steps(), [2, 2]);
  assert.equal(scene.remaining(), 0);
  advance(40);
  assert.deepEqual(frames.at(-1), [2, { result: 1 }]);
  scene.enter(1);
  assert.equal(scene.onPrev(), false);
  scene.onNext();
  assert.equal(scene.remaining(), 150);
});

test("finishOnNext consumes just the unfinished animation, including the final step", () => {
  const { scene, frames, advance } = fixture({ finishOnNext: true });
  scene.onNext();
  advance(10);
  assert.equal(scene.onNext(), true);
  assert.deepEqual(scene.steps(), [1, 2]);
  assert.equal(scene.remaining(), 0);
  assert.deepEqual(frames.at(-1), [1, { bar: 1, label: 1, dot: 1 }]);
  assert.equal(scene.onNext(), true);
  assert.equal(scene.onNext(), true);
  assert.deepEqual(frames.at(-1), [2, { result: 1 }]);
  assert.equal(scene.onNext(), false);
});

test("reduced motion and still capture paint complete frames without waiting for time", () => {
  const { scene, frames, advance } = fixture({ finishOnNext: true });
  scene.onNext();
  deck.reducedMotion = () => true;
  advance(0);
  assert.deepEqual(frames.at(-1), [1, { bar: 1, label: 1, dot: 1 }]);
  scene.onNext();
  assert.deepEqual(frames.at(-1), [2, { result: 1 }]);
  deck.reducedMotion = () => false;
  scene.enter(1);
  scene.still();
  advance(10);
  assert.deepEqual(frames.at(-1), [2, { result: 1 }]);
  assert.equal(scene.remaining(), 0);
  assert.equal(scene.onNext(), false);
});

test("rejects invalid or unbounded timelines before painting", () => {
  const options = { render: () => assert.fail("unexpected frame") };
  assert.throws(() => create([], options), /opening scene/);
  for (const cue of [{ duration: -1 }, { duration: Infinity }, { duration: 2, delay: NaN }, {}])
    assert.throws(() => create([{ bar: cue }], options), /step 0 cue "bar"/);
});
