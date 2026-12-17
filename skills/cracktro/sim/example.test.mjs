import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

const slides = [];
globalThis.window = { CracktroDeck: { slide: slide => slides.push(slide) } };
globalThis.document = { currentScript: { src: new URL("./example.js", import.meta.url).href } };
await import("./example.js");

class Element {
  constructor(tag, attrs, ...children) {
    this.tagName = tag.toUpperCase();
    this.attrs = attrs;
    this.className = attrs.class || "";
    this.children = [];
    this.listeners = new Map();
    this.style = { setProperty: (name, value) => { this.style[name] = value; } };
    this.classList = { toggle: (name, on) => { this[name] = on; } };
    this.disabled = "disabled" in attrs;
    this.hidden = "hidden" in attrs;
    this.value = attrs.value ?? "";
    this.textContent = children.filter(child => typeof child === "string" || typeof child === "number").join("");
    this.append(...children);
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attrs[name] = value; }
  addEventListener(name, fn) {
    if (!this.listeners.has(name)) this.listeners.set(name, new Set());
    this.listeners.get(name).add(fn);
  }
  removeEventListener(name, fn) { this.listeners.get(name)?.delete(fn); }
  dispatch(name, event = {}) { for (const fn of this.listeners.get(name) || []) fn(event); }
}

const until = async fn => {
  const end = Date.now() + 5000;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timed out waiting for example");
    await new Promise(resolve => setTimeout(resolve, 10));
  }
};

test("the simulator catalog links to real sources and covers every registered example", () => {
  const guide = new URL("../simulator.md", import.meta.url);
  const text = readFileSync(guide, "utf8");
  const catalog = text.split(/^## Model catalog\r?$/m)[1]?.split("\n## ")[0];
  assert.ok(catalog, "missing model catalog");
  const links = new Set();
  for (const [, path] of catalog.matchAll(/\]\((?!https?:)([^)#]+)\)/g)) {
    assert.ok(statSync(new URL(path, guide)).isFile(), path);
    links.add(path);
  }
  for (const { id } of slides) assert.ok(catalog.includes(`#${id}`), id);
  for (const dir of ["sim", "sim/examples/deck", "sim/lab"]) {
    for (const file of readdirSync(new URL(`${dir}/`, guide))) {
      if (!file.endsWith(".js") || (dir === "sim/lab" && file === "deck.js")) continue;
      assert.ok(links.has(`${dir}/${file}`), file);
      if (dir === "sim/lab") assert.ok(catalog.includes(`#${file.slice(0, -3)}`), file);
    }
  }
});

function example(worker) {
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: tag => new Element(tag, {}) };
  globalThis.CracktroSim = {
    attach(slide, spec) {
      const queue = spec.sims.queue;
      queue.worker = () => worker(queue.model);
      return CracktroSim.attach(slide, spec);
    },
  };
  const module = slides.find(s => s.id === "sim-capacity");
  const slide = module.build({ h: (tag, attrs, ...kids) => new Element(tag, attrs, ...kids) });
  slide.id = module.id;
  const find = (node, predicate) => predicate(node) ? node : node.children.filter(child => child instanceof Element).map(child => find(child, predicate)).find(Boolean);
  return {
    slide,
    slider: () => find(slide.el, e => e.tagName === "INPUT"),
    value: () => find(slide.el, e => e.className === "cr-sim-slider-value"),
    ticks: () => find(slide.el, e => e.className === "cr-sim-slider-ticks"),
    status: find(slide.el, e => e.attrs.role === "status"),
    results: find(slide.el, e => e.attrs.class === "sim-capacity-results"),
    find,
    restore() { globalThis.document = previousDocument; delete globalThis.CracktroSim; },
  };
}

test("slider-first example uses declared bounds, updates the comparison, and closes on leave", async () => {
  const workers = [];
  const ex = example(model => {
    const worker = nodeWorker(model)();
    workers.push(worker);
    return worker;
  });
  const { slide, status, results } = ex;
  try {
    slide.enter();
    assert.equal(ex.slider(), undefined);
    assert.match(status.textContent, /Loading/);
    await until(() => status.textContent === "Both schedules queue.");
    const queue = CracktroSim.find("sim-capacity/queue");
    assert.equal(queue.status, "READY");
    const slider = ex.slider(), ticks = ex.ticks();
    assert.deepEqual([slider.min, slider.max, slider.step], ["3", "12", "1"]);
    assert.equal(ticks.children.length, 10);
    assert.equal(ticks.children[0].selected, true);
    assert.equal(ex.value().textContent, "3");
    assert.equal(ex.find(slide.el, e => e.className.includes("cr-sim-slider sim-capacity-panel")) !== undefined, true);
    assert.equal(slider.getAttribute?.("aria-valuetext") ?? slider.attrs["aria-valuetext"], "3");
    assert.equal(results.hidden, false);
    let stopped = false;
    slider.dispatch("keydown", { key: "ArrowRight", stopPropagation() { stopped = true; } });
    assert.equal(stopped, true);
    for (const [slots, message, a, b] of [[4, "Only the fixed schedule queues.", 4, 0], [12, "Neither schedule queues.", 0, 0]]) {
      slider.value = String(slots);
      slider.dispatch("input");
      await until(() => status.textContent === message);
      assert.equal(ex.value().textContent, String(slots));
      assert.equal(ticks.children[slots - 3].selected, true);
      assert.equal(results.children[0].children[2].value, a);
      assert.equal(results.children[1].children[2].value, b);
    }
    slide.leave();
    assert.equal(CracktroSim.find("sim-capacity/queue"), null);
    assert.equal(slider.disabled, true);
    assert.equal(slider.listeners.get("input")?.size ?? 0, 0);
    assert.equal(slider.listeners.get("keydown")?.size ?? 0, 0);
    await until(() => workers.every(worker => worker.exited));
    slide.enter();
    await until(() => status.textContent === "Both schedules queue.");
    assert.equal(ticks.children.length, 10);
  } finally {
    slide.leave();
    await until(() => workers.every(worker => worker.exited));
    ex.restore();
  }
});

test("slider-first example explains synchronous and asynchronous worker failures", async () => {
  for (const worker of [
    () => { throw new Error("unavailable"); },
    nodeWorker(new URL("./missing.js", import.meta.url)),
  ]) {
    const ex = example(worker);
    try {
      ex.slide.enter();
      await until(() => ex.status.textContent.includes("Could not load"));
      assert.equal(ex.slider(), undefined);
      assert.equal(ex.results.hidden, true);
      assert.match(ex.status.textContent, /restart its server before reloading/);
      ex.slide.leave();
    } finally { ex.restore(); }
  }
});

test("leaving during initialization prevents stale setup on re-entry", async () => {
  let first;
  const ex = example(model => {
    if (first) throw new Error("unavailable");
    first = nodeWorker(model)();
    return first;
  });
  try {
    ex.slide.enter();
    ex.slide.leave();
    ex.slide.enter();
    await until(() => first.exited);
    assert.equal(ex.slider(), undefined);
    assert.match(ex.status.textContent, /Could not load/);
  } finally {
    ex.slide.leave();
    ex.restore();
  }
});
