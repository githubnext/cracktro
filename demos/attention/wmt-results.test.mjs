import assert from "node:assert/strict";
import test from "node:test";

test("French result labels point away from each other", async () => {
  let slide;
  const previous = globalThis.window;
  globalThis.window = { CracktroDeck: { slide: value => { slide = value; } } };
  try {
    await import("./deck/wmt-results.js");
    const node = (tag, attrs = {}, ...children) => ({
      tag, attrs, children,
      setAttribute(name, value) { this.attrs[name] = value; },
      querySelectorAll() { return []; }
    });
    const { el } = slide.build({
      h: node, s: node, hbib: () => node("a"),
      preview: element => element,
      stepper: () => ({})
    });
    const texts = [];
    function visit(element) {
      if (!element || typeof element !== "object") return;
      if (element.tag === "text") texts.push(element);
      element.children.forEach(visit);
    }
    visit(el);
    const section = texts.find(item => item.children[0] === "§6: Big 41.0");
    const table = texts.find(item => item.children[0] === "Table 2: Big 41.8");
    assert.ok(section && table);
    assert.equal(section.attrs["text-anchor"], "end");
    assert.equal(table.attrs["text-anchor"], "start");
    assert.ok(section.attrs.x < table.attrs.x);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
