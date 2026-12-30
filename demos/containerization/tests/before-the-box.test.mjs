import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Scene } from "../../../skills/cracktro/engine/cracktro3d.js";

const registered = [];
const priorWindow = globalThis.window;
const deck = {
  slide: definition => registered.push(definition),
  stepper(total, { onStep }) {
    let step = 0;
    return {
      steps: () => total,
      onNext: () => onStep(step = Math.min(total, step + 1)),
      onPrev: () => onStep(step = Math.max(0, step - 1)),
    };
  },
};
globalThis.window = { CracktroDeck: deck };
await import("../deck/before-the-box.js");
if (priorWindow === undefined) delete globalThis.window;
else globalThis.window = priorWindow;

class Element {
  constructor(tag, attributes = {}, children = []) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children;
    this.listeners = new Map();
    this.disabled = Boolean(attributes.disabled);
    this.hidden = Boolean(attributes.hidden);
    this.textContent = children.filter(child => typeof child === "string").join("");
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
}

function h(tag, attributes, ...children) {
  return new Element(tag, attributes, children.flat(Infinity));
}

function descendants(node) {
  return [node, ...node.children.filter(child => child instanceof Element).flatMap(descendants)];
}

test("the prediction must be made before the explanation is revealed", () => {
  const definition = registered.find(slide => slide.id === "before-the-box");
  assert.ok(definition);
  const previousDeck = globalThis.CracktroDeck;
  globalThis.CracktroDeck = deck;

  try {
    const built = definition.build({ h });
    const nodes = descendants(built.el);
    const predict = nodes.find(node => node.getAttribute("data-stage") === "sorting");
    const handoff = nodes.find(node => node.getAttribute("data-stage") === "handoff");
    const reveal = nodes.find(node => node.tag === "button" && !node.getAttribute("data-stage"));
    const result = nodes.find(node => node.getAttribute("id") === "before-box-explanation");
    const status = nodes.find(node => node.getAttribute("role") === "status");

    assert.ok(nodes.includes(built.graph.scene3D.host));
    assert.equal(reveal.disabled, true);
    assert.equal(result.hidden, true);

    predict.listeners.get("click")();
    assert.equal(predict.getAttribute("aria-pressed"), "true");
    assert.equal(reveal.disabled, false);
    assert.equal(result.hidden, true);
    reveal.listeners.get("click")();
    assert.equal(result.hidden, false);
    assert.match(result.textContent, /cannot identify a slowest stage/);
    assert.equal(reveal.disabled, true);

    handoff.listeners.get("click")();
    assert.equal(handoff.getAttribute("aria-pressed"), "true");
    assert.equal(result.hidden, true);
    assert.match(status.textContent, /Reloading and inland handoff/);
  } finally {
    if (previousDeck === undefined) delete globalThis.CracktroDeck;
    else globalThis.CracktroDeck = previousDeck;
  }
});

test("the slide title and staged crate route match the documented story", async () => {
  const markdown = await readFile(new URL("../slides/before-the-box.md", import.meta.url), "utf8");
  const previousDeck = globalThis.CracktroDeck;
  globalThis.CracktroDeck = deck;
  try {
    const built = registered[0].build({ h });
    const nodes = descendants(built.el);
    const heading = nodes.find(node => node.tag === "h1");
    const route = nodes.find(node => node.getAttribute("class") === "before-route");
    const result = nodes.find(node => node.getAttribute("id") === "before-box-explanation");
    assert.ok(markdown.includes(`### ${heading.textContent} {#before-the-box}`));
    assert.equal(built.steps(), 3);
    assert.match(route.textContent, /starts on the ship/);
    built.onNext();
    assert.match(route.textContent, /sorting/);
    built.onNext();
    assert.match(route.textContent, /truck/);
    built.onNext();
    assert.match(route.textContent, /piece-by-piece/);
    assert.equal(result.hidden, false);
    built.onPrev();
    assert.match(route.textContent, /truck/);

    const { host: _host, options, ...spec } = built.graph.scene3D;
    const scene = new Scene(spec);
    const positions = [];
    for (const values of [
      { "--reveal-1": 0, "--reveal-2": 0 },
      { "--reveal-1": 1, "--reveal-2": 0 },
      { "--reveal-1": 1, "--reveal-2": 1 },
    ]) {
      const frame = { values: Object.freeze(values), ambientTime: 0 };
      scene.sample(16 / 9, frame, options.snapshot(frame), options.update);
      positions.push([...scene.nodes.get("ship-crate").position].map(value => +value.toFixed(2)));
    }
    assert.deepEqual(positions, [
      [-2.4, 1.05, -3.2], [3, 3, 3.2], [-2.65, 1.8, 6],
    ]);
    assert.ok(scene.nodes.get("warehouse-crate").count > 0);
    assert.equal(built.graph.operators.route.params.count, 3);
  } finally {
    if (previousDeck === undefined) delete globalThis.CracktroDeck;
    else globalThis.CracktroDeck = previousDeck;
  }
});
