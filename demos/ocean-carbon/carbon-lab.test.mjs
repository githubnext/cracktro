import assert from "node:assert/strict";
import test from "node:test";

test("yield buttons stay in sync with presenter steps and navigation", async t => {
  let definition;
  let slide;
  let stepCalls = 0;
  const buttons = [];
  const node = (tag, attrs = {}, ...children) => {
    const listeners = {};
    const el = {
      tag, attrs, children, textContent: "",
      style: { setProperty(name, value) { el.style[name] = value; } },
      setAttribute(name, value) { attrs[name] = value; },
      addEventListener(name, listener) { listeners[name] = listener; },
      click() { listeners.click(); },
    };
    if (tag === "button") buttons.push(el);
    return el;
  };
  globalThis.window = { CracktroDeck: {
    slide(value) { definition = value; },
    deck() { return { step(direction) {
      stepCalls++;
      return direction > 0 ? slide.onNext() : slide.onPrev();
    } }; },
  } };
  t.after(() => { delete globalThis.window; });
  await import("./deck/carbon-lab.js");
  const frame = ({ onStep }) => {
    let current = 0;
    onStep(current);
    return {
      steps: () => [current, 1],
      onNext() { if (current === 1) return false; onStep(++current); return true; },
      onPrev() { if (current === 0) return false; onStep(--current); return true; },
    };
  };
  const shape = (...args) => node("shape", {}, ...args);
  slide = definition.build({
    h: node, s: node, frame, art: shape, rect: shape, text: shape,
    label: shape, line: shape, dot: shape,
  });
  const [high, low] = buttons;
  const assertState = (step, highPressed, lowPressed) => {
    assert.deepEqual(slide.steps(), [step, 1]);
    assert.equal(high.attrs["aria-pressed"], String(highPressed));
    assert.equal(low.attrs["aria-pressed"], String(lowPressed));
  };
  assertState(0, true, false);
  low.click();
  assertState(1, false, true);
  low.click();
  assertState(1, false, true);
  assert.equal(stepCalls, 1);
  high.click();
  assertState(0, true, false);
  high.click();
  assertState(0, true, false);
  assert.equal(stepCalls, 2);
  assert.equal(slide.onNext(), true);
  assertState(1, false, true);
  assert.equal(slide.onPrev(), true);
  assertState(0, true, false);
});
