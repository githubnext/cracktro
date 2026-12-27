import assert from "node:assert/strict";
import { test } from "node:test";

let definition;
globalThis.window = { CracktroDeck: { slide(value) { definition = value; } } };
await import("./feature-simulators.js");

test("simulator overview links every built-in engine example", () => {
  const element = (tag, attrs = {}, ...children) => ({
    tag,
    attrs,
    children,
    textContent: children.map(child => typeof child === "string" ? child : "").join(""),
  });
  const slide = definition.build({
    h: element,
    s: element,
    preview: node => node,
    head: (...args) => element("header", {}, ...args),
    em: text => text,
  });

  assert.equal(slide.id, "feature-simulators");
  assert.equal(slide.key, "simulators");
  assert.match(slide.reading.blocks[0].text, /pipeline/i);
  assert.match(slide.reading.blocks[0].text, /Monte Carlo/i);
  assert.deepEqual(slide.steps(), [0, 0]);
});
