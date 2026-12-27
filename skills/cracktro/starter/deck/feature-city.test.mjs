import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("./feature-city.js", import.meta.url), "utf8");

test("city slide hides its synthetic badge and navigation dots while active", () => {
  let module;
  const bodyClasses = new Set();
  const element = (tag, attrs = {}, ...children) => ({ tag, attrs, children });
  const window = {
    CracktroDeck: { slide(value) { module = value; }, lazyEngine: () => ({ enter() {}, leave() {} }) },
    CracktroRepotown: {},
  };
  const document = {
    currentScript: null,
    body: { classList: {
      add: value => bodyClasses.add(value),
      remove: value => bodyClasses.delete(value),
    } },
  };
  runInNewContext(source, { window, document, URL, location: { href: "https://example.test/" }, addEventListener() {} });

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
