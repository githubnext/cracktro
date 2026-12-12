import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { CracktroSim, nodeWorker } from "../sim.mjs";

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

function example(create) {
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: tag => new Element(tag, {}) };
  const slides = [];
  const sim = { ...CracktroSim, create };
  runInNewContext(readFileSync(new URL("./example.js", import.meta.url), "utf8"), {
    window: { CracktroDeck: { slide: slide => slides.push(slide) } },
    document: { currentScript: { src: "https://example.test/sim/example.js" } },
    CracktroSim: sim, URL,
  });
  const slide = slides.find(s => s.id === "sim-capacity").build({ h: (tag, attrs, ...kids) => new Element(tag, attrs, ...kids) });
  const find = (node, predicate) => predicate(node) ? node : node.children.filter(child => child instanceof Element).map(child => find(child, predicate)).find(Boolean);
  return {
    slide,
    slider: () => find(slide.el, e => e.tagName === "INPUT"),
    value: () => find(slide.el, e => e.className === "cr-sim-slider-value"),
    ticks: () => find(slide.el, e => e.className === "cr-sim-slider-ticks"),
    status: find(slide.el, e => e.attrs.role === "status"),
    results: find(slide.el, e => e.attrs.class === "sim-capacity-results"),
    find,
    restore() { globalThis.document = previousDocument; },
  };
}

test("slider-first example uses declared bounds, updates the comparison, and closes on leave", async () => {
  const workers = [];
  const ex = example(opts => CracktroSim.create({ ...opts, worker: () => {
    const worker = nodeWorker(new URL(new URL(opts.model).pathname.replace(/^\/sim\//, ""), import.meta.url))();
    workers.push(worker);
    return worker;
  } }));
  const { slide, status, results } = ex;
  try {
    const opening = slide.enter();
    assert.equal(ex.slider(), undefined);
    assert.match(status.textContent, /Loading/);
    await opening;
    await until(() => status.textContent === "Both schedules queue.");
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
    assert.equal(slider.disabled, true);
    assert.equal(slider.listeners.get("input")?.size ?? 0, 0);
    assert.equal(slider.listeners.get("keydown")?.size ?? 0, 0);
    await until(() => workers.every(worker => worker.exited));
    await slide.enter();
    await until(() => status.textContent === "Both schedules queue.");
    assert.equal(ticks.children.length, 10);
  } finally {
    slide.leave();
    await until(() => workers.every(worker => worker.exited));
    ex.restore();
  }
});

test("slider-first example explains synchronous and asynchronous worker failures", async () => {
  for (const create of [
    () => { throw new Error("unavailable"); },
    () => ({ ready: Promise.reject(new Error("load failed")), close() {} }),
  ]) {
    const ex = example(create);
    try {
      await ex.slide.enter();
      assert.equal(ex.slider(), undefined);
      assert.equal(ex.results.hidden, true);
      assert.match(ex.status.textContent, /restart its server before reloading/);
      ex.slide.leave();
    } finally { ex.restore(); }
  }
});

test("leaving during initialization prevents stale setup on re-entry", async () => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  let closed = 0, calls = 0;
  const ex = example(() => {
    if (calls++) throw new Error("unavailable");
    return { ready: pending, close() { closed++; } };
  });
  const opening = ex.slide.enter();
  ex.slide.leave();
  await ex.slide.enter();
  resolve();
  await opening;
  assert.equal(closed, 1);
  assert.equal(ex.slider(), undefined);
  assert.match(ex.status.textContent, /Could not load/);
  ex.slide.leave();
  ex.restore();
});
