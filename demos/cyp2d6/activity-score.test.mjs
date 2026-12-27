import assert from "node:assert/strict";
import test from "node:test";

class Element {
  constructor(tag, attributes = {}, ...children) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children;
    this.listeners = {};
  }
  get options() { return this.children; }
  get value() { return this.selectedValue ?? this.attributes.value ?? this.options[0]?.attributes?.value; }
  set value(value) { this.selectedValue = value; }
  set textContent(value) { this.children = [value]; }
  get textContent() { return this.children.map(child => typeof child === "string" ? child : child.textContent).join(""); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  toggleAttribute() {}
  replaceChildren(...children) { this.children = children; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  find(predicate) {
    if (predicate(this)) return this;
    for (const child of this.children) {
      if (child instanceof Element) {
        const found = child.find(predicate);
        if (found) return found;
      }
    }
  }
}

test("calculator announces the computed score and phenotype after allele changes", async () => {
  let slide;
  const previousWindow = globalThis.window;
  globalThis.window = { CracktroDeck: { slide: definition => { slide = definition; } } };
  try {
    await import("./deck/activity-score.js");
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
  const create = (tag, attributes, ...children) => new Element(tag, attributes, ...children);
  const built = slide.build({
    h: create,
    s: create,
    stepper: (_count, { onStep }) => ({ onStep }),
    preview: node => node,
    cypHead: () => create("header"),
    cypFoot: () => create("footer"),
    cypGlide: () => {},
  });
  const chart = built.el.find(node => node.tag === "svg");
  const status = built.el.find(node => node.attributes.role === "status");
  const allele1 = built.el.find(node => node.attributes.id === "as-a");
  const allele2 = built.el.find(node => node.attributes.id === "as-b");
  const expectResult = result => {
    assert.match(chart.attributes["aria-label"], /Two allele bars/);
    assert.ok(chart.attributes["aria-label"].includes(result));
    assert.equal(status.textContent, result);
  };

  built.onStep(0);
  expectResult("*1/*10: activity score 1.5, Normal metabolizer (NM).");
  built.onStep(1);
  expectResult("*1/*10: activity score 1.25, Normal metabolizer (NM).");
  allele1.value = "*5";
  allele1.listeners.change();
  expectResult("*5/*10: activity score 0.25, Intermediate metabolizer (IM).");
  allele2.value = "*4";
  allele2.listeners.change();
  expectResult("*5/*4: activity score 0, Poor metabolizer (PM).");
});
