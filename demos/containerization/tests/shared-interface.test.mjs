import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { compile } from "../../../skills/cracktro/engine/cracktrocad.js";

let definition;
const previousWindow = globalThis.window;
globalThis.CracktroDeck = {
  stepper(count, options) { return { steps: () => [0, count], onStep: options.onStep }; },
};
globalThis.window = { CracktroDeck: { slide: slide => { definition = slide; } } };
await import("../deck/shared-interface.js");
if (previousWindow === undefined) delete globalThis.window;
else globalThis.window = previousWindow;

class Element {
  constructor(tag, attributes, children) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children;
    this.listeners = new Map();
    this.textContent = children.filter(child => typeof child === "string").join("");
  }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
}

function h(tag, attributes, ...children) {
  return new Element(tag, attributes, children.flat(Infinity));
}

function descendants(node) {
  return [node, ...node.children.filter(child => child instanceof Element).flatMap(descendants)];
}

test("operation controls inspect the same corner interface", () => {
  assert.equal(definition.id, "shared-interface");
  const built = definition.build({ h });
  const nodes = descendants(built.el);
  const buttons = nodes.filter(node => node.getAttribute("data-inspection"));
  const result = nodes.find(node => node.getAttribute("id") === "interface-result");
  assert.equal(buttons.length, 3);
  assert.deepEqual(built.steps(), [0, 2]);
  assert.ok(built.graph.scene3D.cad.parts.some(part => part.id === "container-corner-interface-0"));
  assert.equal(built.graph.scene3D.host.getAttribute("aria-hidden"), "true");

  const { scene, options } = compile(built.graph.scene3D.cad, built.graph.scene3D.options);
  const sceneNodes = new Map(scene.objects.map(object => [object.id, {
    position: [...(object.position ?? [0, 0, 0])], rotation: [0, 0, 0], visible: 1,
  }]));
  const current = {
    nodes: sceneNodes,
    camera: { position: new Float32Array(3), target: new Float32Array(3) },
  };
  const frame = values => options.update(current, { values });
  frame({ "--reveal-1": 0, "--reveal-2": 0 });
  const initialExplosion = sceneNodes.get("container-corner-interface-1").explosion;
  const initialZ = sceneNodes.get("lift-marker").position[2];
  frame({ "--reveal-1": 1, "--reveal-2": 1 });
  assert.ok(sceneNodes.get("container-corner-interface-1").explosion > initialExplosion);
  assert.ok(sceneNodes.get("lift-marker").position[2] < initialZ);
  frame({ "--reveal-1": 0, "--reveal-2": 0 });
  assert.equal(sceneNodes.get("container-corner-interface-1").explosion, initialExplosion);
  const stillCamX = current.camera.position[0];
  options.update(current, { values: { "--reveal-1": 1, "--reveal-2": 1 }, ambientTime: 2.25 });
  assert.notEqual(current.camera.position[0], stillCamX, "live ambient playback orbits the CAD camera");

  const expected = [
    ["lift-marker"], ["stack-upper-marker", "stack-lower-marker"], ["secure-marker"],
  ];
  const markerIds = expected.flat();
  for (const [index, word] of ["crane", "align", "rail"].entries()) {
    buttons[index].listeners.get("click")();
    assert.match(result.textContent, new RegExp(word, "i"));
    for (const id of markerIds) {
      assert.equal(sceneNodes.get(id).visible, Number(expected[index].includes(id)));
    }
    buttons.forEach((button, other) => {
      assert.equal(button.getAttribute("aria-pressed"), String(index === other));
    });
  }
});

test("slide title matches and the bounded TEU definition links to its source", async () => {
  const markdown = await readFile(new URL("../slides/shared-interface.md", import.meta.url), "utf8");
  const nodes = descendants(definition.build({ h }).el);
  const heading = nodes.find(node => node.tag === "h1").textContent;
  assert.ok(markdown.startsWith(`### ${heading} {#shared-interface}`));
  assert.ok(nodes.some(node => node.textContent.includes("a 40-foot container counts as two TEU")));
  assert.ok(nodes.some(node => node.getAttribute("href") ===
    "https://unctadstat.unctad.org/datacentre/report-info/US.ContPortThroughput"));
});
