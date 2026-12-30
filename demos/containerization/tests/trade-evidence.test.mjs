import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

let definition;
globalThis.CracktroDeck = {
  stepper(count, options) { return { steps: () => [0, count], onStep: options.onStep }; },
};
globalThis.window = { CracktroDeck: { slide: slide => { definition = slide; } } };
await import("../deck/trade-evidence.js");

class Element {
  constructor(tag, attributes, children) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children;
    this.listeners = new Map();
    this.textContent = children.filter(child => typeof child === "string").join("");
    this.hidden = false;
  }
  append(...children) { this.children.push(...children); }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
}
const h = (tag, attributes, ...children) => new Element(tag, attributes, children.flat(Infinity));
const descendants = node => [node, ...node.children.filter(child => child instanceof Element).flatMap(descendants)];

test("comparison choice and reversible reveals retain evidence boundaries", () => {
  const built = definition.build({ h });
  const nodes = descendants(built.el);
  const buttons = nodes.filter(node => node.getAttribute("data-comparison"));
  const feedback = nodes.find(node => node.getAttribute("id") === "trade-feedback");
  const contrast = nodes.find(node => node.children.some(child => child.textContent === "Published contrast"));
  const limits = nodes.find(node => node.children.some(child => child.textContent === "What makes it causal?"));
  assert.deepEqual(built.steps(), [0, 2]);
  assert.equal(contrast.hidden, true);
  assert.equal(limits.hidden, true);
  buttons[1].listeners.get("click")();
  assert.equal(buttons[1].getAttribute("aria-pressed"), "true");
  assert.equal(buttons[0].getAttribute("aria-pressed"), "false");
  assert.match(feedback.textContent, /advance/i);
  built.onStep(1);
  assert.equal(contrast.hidden, false);
  assert.equal(limits.hidden, true);
  assert.match(feedback.textContent, /differ in other ways/i);
  buttons[2].listeners.get("click")();
  assert.match(feedback.textContent, /containerizability/i);
  built.onStep(2);
  assert.equal(limits.hidden, false);
  assert.ok(descendants(limits).some(node => /does not reproduce or quantify/i.test(node.textContent)));
  built.onStep(0);
  assert.equal(contrast.hidden, true);
  assert.equal(limits.hidden, true);
  built.onStep(1);
  assert.match(feedback.textContent, /containerizability/i);
});

test("slide exposes paper locator, period and acquisition status", async () => {
  const nodes = descendants(definition.build({ h }).el);
  const guide = await readFile(new URL("../slides/trade-evidence.md", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(guide.startsWith(`### ${nodes.find(node => node.tag === "h1").textContent} {#trade-evidence}`));
  assert.ok(html.includes('src="./deck/trade-evidence.js"'));
  assert.ok(nodes.some(node => node.getAttribute("href") === "https://doi.org/10.1016/j.jinteco.2015.09.001" && /36–50/.test(node.textContent)));
  assert.ok(nodes.some(node => /1962–1990/.test(node.textContent)));
  assert.ok(nodes.some(node => /descriptive volumes, not a reproduction/.test(node.textContent)));
});
