import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { inspect } from "../../../skills/cracktro/diagram/index.mjs";

let definition;
const previousWindow = globalThis.window;
globalThis.CracktroDeck = {
  stepper(count, options = {}) {
    let i = 0;
    return {
      steps: () => [i, count],
      enter(dir = 1) { i = dir < 0 ? count : 0; options.onStep?.(i); },
      onStep: options.onStep,
    };
  },
};
globalThis.window = { CracktroDeck: { ...globalThis.CracktroDeck, slide: slide => { definition = slide; } } };
const { networkSpecs } = await import("../deck/adoption-and-network.js");
if (previousWindow === undefined) delete globalThis.window;
else globalThis.window = previousWindow;

class Element {
  constructor(tag, attributes = {}, children = []) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children.flat(Infinity);
    this.listeners = new Map();
    this.disabled = Boolean(attributes.disabled);
    this.checked = Boolean(attributes.checked);
    this.value = attributes.value ?? (tag === "select" ? this.children[0]?.attributes?.value : "");
    this._text = undefined;
  }
  get textContent() {
    return this._text ?? this.children.map(child =>
      child instanceof Element ? child.textContent : String(child)).join("");
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  append(...children) { this._text = undefined; this.children.push(...children.flat(Infinity)); }
  async fire(type) { return this.listeners.get(type)?.({ target: this }); }
}

const h = (tag, attributes, ...children) => new Element(tag, attributes, children);
const descendants = node => [node, ...node.children.filter(child => child instanceof Element).flatMap(descendants)];
const find = (nodes, predicate) => {
  const found = nodes.find(predicate);
  assert.ok(found, "expected slide control was not found");
  return found;
};
const tick = () => new Promise(resolve => setImmediate(resolve));
async function until(predicate) {
  for (let i = 0; i < 50; i++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail("condition did not settle");
}

const routes = [
  ["A", "H", 8], ["B", "H", 8], ["H", "X", 8], ["H", "Y", 8],
  ["A", "R", 4], ["B", "R", 4], ["R", "X", 4], ["R", "Y", 4],
];
function state(tick, delivered, backlog, alternateTransfers) {
  return {
    tick, generated: delivered + backlog, delivered, backlog, alternateTransfers,
    routes: routes.map(([from, to, capacity], index) => ({
      from, to, capacity,       moved: index > 3 ? (alternateTransfers ? 2 : 0) : 1,
    })),
  };
}

function fakeWorkers({ stale = false } = {}) {
  const values = {
    open: state(20, 90, 8, 0),
    closure: state(20, 60, 38, 0),
    alternate: state(20, 78, 20, 24),
  };
  return Object.fromEntries(Object.entries(values).map(([name, value]) => {
    const worker = {
      status: "READY",
      snapshot: { position: { step: 0 }, state: state(0, 0, 0, 0) },
      calls: [],
      latest() { return this.snapshot; },
      async reset() { this.calls.push("reset"); this.snapshot = { position: { step: 0 }, state: state(0, 0, 0, 0) }; },
      async seek({ step }) {
        this.calls.push(step);
        this.snapshot = { position: { step: stale && name === "alternate" ? 19 : step }, state: value };
      },
    };
    return [name, worker];
  }));
}

test("adoption slide keeps published coverage separate and explores accepted synthetic outcomes", async () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const title = find(nodes, node => node.tag === "h1");
  assert.equal(title.textContent, "Adoption is not throughput");
  const markdown = await readFile(new URL("../slides/adoption-and-network.md", import.meta.url), "utf8");
  assert.ok(markdown.startsWith(`### ${title.textContent} {#adoption-and-network}`));
  const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(index.indexOf('src="../../demo/runtime.js"') < index.indexOf('src="../../demo/diagram.js"'));
  assert.ok(index.indexOf('src="../../demo/diagram.js"') < index.indexOf('src="./deck/adoption-and-network.js"'));
  const allText = nodes.map(node => node.textContent).join(" ");
  assert.match(allText, /year container facilities began operating for 145 countries/);
  assert.match(allText, /684 ports/);
  assert.match(allText, /684 ports in 127 countries \(printed p\. 6\)/);
  assert.match(allText, /No publicly downloadable 2014 replication package was verified/);
  assert.match(allText, /No historical adoption curve, locations, routes, dates or measured values/);
  assert.equal(nodes.find(node => node.tag === "a")?.getAttribute("href"),
    "https://www.federalreserve.gov/econresdata/feds/2014/files/201488pap.pdf");
  assert.match(allText, /SYNTHETIC/);

  const specs = slide.graph.sim.sims;
  assert.deepEqual(Object.keys(specs), ["open", "closure", "alternate"]);
  assert.deepEqual(Object.values(specs).map(spec => spec.seed), [41, 41, 41]);
  assert.deepEqual(specs.open.config, { noDisruption: true });
  assert.deepEqual(specs.closure.config, {});
  assert.deepEqual(specs.alternate.config, { redundancy: true });
  assert.equal(networkSpecs("model.js").alternate.model, "model.js");

  const nativeDiagram = slide.graph.diagram;
  assert.ok(nodes.includes(nativeDiagram.host), "the native diagram host must be mounted in the slide");
  assert.equal(nativeDiagram.scene.format, "cracktro-technical");
  assert.match(nativeDiagram.scene.description, /not geographic/i);
  assert.match(nativeDiagram.scene.description, /same logical fictional origins/i);
  const diagramSpec = JSON.parse(await readFile(
    new URL("../diagrams/adoption-and-network.json", import.meta.url), "utf8"));
  const compiledDiagram = inspect(diagramSpec);
  assert.deepEqual(compiledDiagram.diagnostics, [], "authored diagram must pass strict compilation");
  assert.equal(JSON.stringify(nativeDiagram.scene), JSON.stringify(compiledDiagram.scene),
    "the native scene must match its authored spec");
  const marks = nativeDiagram.scene.pages.flatMap(page => page.marks);
  const ids = new Set(marks.map(mark => mark.id));
  for (const id of [
    "origin-a-h", "origin-b-h", "hub-h", "destination-x-h", "destination-y-h",
    "origin-a-r", "origin-b-r", "hub-r", "destination-x-r", "destination-y-r",
  ]) {
    assert.ok(ids.has(id), `missing native diagram node ${id}`);
  }
  const routeMarks = marks.filter(mark => mark.kind === "edge");
  assert.equal(routeMarks.length, 8);
  for (const mark of routeMarks) {
    assert.ok(mark.bind?.emphasis && mark.bind?.opacity, `${mark.id} must bind live route state`);
    const movementSignal = mark.bind.emphasis.slice(2);
    assert.equal(slide.graph.signals[movementSignal]?.op, "mix", `${mark.id} must use the selected scenario`);
  }
  for (const [index, route] of routes.entries()) {
    const suffix = `${route[0].toLowerCase()}-${route[1].toLowerCase()}`;
    assert.equal(slide.graph.signals[`closure-${suffix}`]?.from, `closure.routes.${index}.moved`);
    assert.equal(slide.graph.signals[`alternate-${suffix}`]?.from, `alternate.routes.${index}.moved`);
  }

  const workers = fakeWorkers();
  slide.graph.sim.ready(workers);
  const status = find(nodes, node => node.getAttribute("role") === "status");
  const run = find(nodes, node => node.getAttribute("id") === "adoption-run-comparison");
  const reset = find(nodes, node => node.tag === "button" && node.textContent === "Reset");
  const question = find(nodes, node => node.tag === "select");
  const resultBody = nodes.filter(node => node.tag === "tbody")[0];
  assert.equal(resultBody.textContent, "");
  assert.equal(run.disabled, true, "prediction is required before the run");

  const fewer = find(nodes, node => node.tag === "input" && node.value === "fewer");
  fewer.checked = true;
  await fewer.fire("change");
  assert.equal(run.disabled, false);
  assert.match(status.textContent, /Prediction selected/);

  await run.fire("click");
  await until(() => status.textContent.includes("Comparison complete"));
  assert.match(status.textContent, /accepted worker snapshots/);
  assert.ok(workers.open.calls.includes(20));
  assert.ok(workers.closure.calls.includes(20));
  assert.ok(workers.alternate.calls.includes(20));
  assert.match(nodes.map(node => node.textContent).join(" "), /Locked prediction: fewer units\. Match/);
  assert.match(nodes.map(node => node.textContent).join(" "), /30 fewer units/);
  assert.match(nodes.map(node => node.textContent).join(" "), /backlog 30 units higher/);
  assert.match(nodes.map(node => node.textContent).join(" "), /0 \/ 4/);
  assert.equal(question.disabled, true);
  assert.equal(fewer.disabled, true);
  assert.equal(run.textContent, "Replay same comparison");
  assert.equal(slide.graph.inputs()["--show-alternate"], 0);

  question.value = "alternate";
  await run.fire("click");
  await until(() => status.textContent.includes("Comparison complete"));
  const updatedText = nodes.map(node => node.textContent).join(" ");
  assert.match(updatedText, /Hub open/);
  assert.match(updatedText, /Locked prediction: fewer units\. Match/);
  assert.equal(slide.graph.inputs()["--show-alternate"], 0, "Replay must retain the locked comparison");
  assert.equal(reset.disabled, false);

  await reset.fire("click");
  await until(() => status.textContent.includes("Reset complete"));
  assert.match(status.textContent, /Prediction cleared/);
  assert.equal(run.disabled, true);
  assert.equal(fewer.checked, false);

  const more = find(nodes, node => node.tag === "input" && node.value === "more");
  more.checked = true;
  await more.fire("change");
  await run.fire("click");
  await until(() => status.textContent.includes("Comparison complete"));
  const alternateText = nodes.map(node => node.textContent).join(" ");
  assert.match(alternateText, /Locked prediction: more units\. Match/);
  assert.match(alternateText, /Hub closed; alternate route enabled/);
  assert.match(alternateText, /2 \/ 4/);
  assert.equal(slide.graph.inputs()["--show-alternate"], 1);

  await reset.fire("click");
  await until(() => status.textContent.includes("Reset complete"));

  assert.deepEqual(slide.steps(), [0, 2]);
  slide.onStep(1);
  await until(() => status.textContent.includes("Comparison complete") && slide.graph.inputs()["--show-alternate"] === 0);
  slide.onStep(2);
  await until(() => status.textContent.includes("Comparison complete") && slide.graph.inputs()["--show-alternate"] === 1);
  slide.onStep(0);
  await until(() => status.textContent.includes("Reset complete"));
});

test("a stale worker frame never appears as an accepted network outcome", async () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const status = find(nodes, node => node.getAttribute("role") === "status");
  const workers = fakeWorkers({ stale: true });
  slide.graph.sim.ready(workers);
  const fewer = find(nodes, node => node.tag === "input" && node.value === "fewer");
  fewer.checked = true;
  await fewer.fire("change");
  await find(nodes, node => node.getAttribute("id") === "adoption-run-comparison").fire("click");
  await until(() => status.textContent.includes("Simulation failed"));
  assert.match(status.textContent, /tick-20 snapshot/);
  assert.match(status.textContent, /Prediction remains locked/);
  assert.doesNotMatch(nodes.map(node => node.textContent).join(" "), /Accepted worker snapshots/);
  assert.match(nodes.map(node => node.textContent).join(" "), /No accepted run yet/);
});
