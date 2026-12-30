import assert from "node:assert/strict";
import { test } from "node:test";

test("city slide hides its synthetic badge and navigation dots while active", async t => {
  let module;
  const bodyClasses = new Set();
  const element = (tag, attrs = {}, ...children) => ({ tag, attrs, children });
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  globalThis.window = {
    CracktroDeck: { slide(value) { module = value; }, lazyEngine: () => ({ enter() {}, leave() {} }) },
  };
  globalThis.document = {
    body: { classList: {
      add: value => bodyClasses.add(value),
      remove: value => bodyClasses.delete(value),
    } },
  };
  await import("./feature-city.js");

  const slide = module.build({
    h: element, s: element,
    head: (...args) => element("header", {}, ...args),
    em: text => element("em", {}, text),
    steps: () => ({ steps: [], enter() {}, onNext() {}, onPrev() {} }),
  });
  const classes = [];
  const visit = node => {
    if (!node || typeof node !== "object") return;
    if (node.attrs?.class) classes.push(node.attrs.class);
    node.children?.flat(Infinity).forEach(visit);
  };
  visit(slide.el);

  assert.ok(!classes.includes("ct-demo-label"));
  assert.match(module.css, /\.ct-city-active \.cr-dots\s*\{\s*display:\s*none;/);
  slide.enter();
  assert.ok(bodyClasses.has("ct-city-active"));
  slide.leave();
  assert.ok(!bodyClasses.has("ct-city-active"));
});
