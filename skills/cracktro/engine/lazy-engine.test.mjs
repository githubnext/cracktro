import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as flush } from "node:timers/promises";

const scripts = [];
globalThis.window = new EventTarget();
globalThis.location = new URL("https://example.test/deck/");
globalThis.matchMedia = () => ({ matches: false });
globalThis.MutationObserver = class { observe() {} };
globalThis.document = {
  currentScript: { src: "https://example.test/engine/runtime.js" },
  createElement: () => Object.assign(new EventTarget(), { setAttribute() {}, append() {} }),
  head: { appendChild: script => scripts.push(script) },
};
await import("./runtime.js");
const { lazyEngine } = window.CracktroDeck;
const options = mount => ({ el: {}, wait: {}, steps: 3, mount, error: message => `Unavailable: ${message}` });
function register(file, name) {
  const script = scripts.shift();
  assert.equal(script.src, `https://example.test/engine/${file}`);
  window[name] = {};
  script.onload();
}

test("only built-in engine IDs can request scripts", () => {
  for (const id of ["toString", "__proto__", "https://example.test/code.js", "../graph.js", ["graph"]]) {
    assert.throws(() => lazyEngine(id, options(() => ({}))), /unknown engine/);
  }
  assert.equal(scripts.length, 0);
});

test("a cold 3D export waits for entry and forwards only the current visit's graph sample", async () => {
  const calls = [];
  const el = { append() {} };
  const hooks = window.CracktroDeck.scene3D(el, {});
  hooks.enter(1);
  hooks.tick(0, { t: 1 });
  const cancelled = hooks.still();
  hooks.leave(1);
  hooks.enter(1);
  assert.ok(hooks.remaining());
  hooks.tick(0, { t: 2 });
  const capture = hooks.still();
  register("cracktro3d.js", "Cracktro3D");
  window.Cracktro3D.slide = host => {
    assert.equal(host, el);
    return { tick: (_, frame) => calls.push(frame.t), still: () => calls.push("still") };
  };
  await Promise.all([cancelled, capture]);
  assert.deepEqual(calls, [2, "still"]);
  assert.equal(hooks.remaining(), 0);
});

test("scene3D.cad loads the CAD compiler as a module and keeps the 3D sampling lifecycle", async () => {
  const calls = [], el = { append() {} }, cad = { parts: [] };
  assert.throws(() => window.CracktroDeck.scene3D(el, { cad, camera: {}, objects: [] }), /cad replaces the native scene; remove camera, objects/);
  const hooks = window.CracktroDeck.scene3D(el, { cad });
  const entered = hooks.enter(1);
  hooks.tick(0, { t: 1 });
  hooks.tick(0, { t: 2 });
  assert.equal(scripts[0].type, "module");
  register("cracktrocad.js", "CracktroCAD");
  window.CracktroCAD.slide = (host, spec) => {
    assert.equal(host, el);
    assert.equal(spec, cad);
    return { tick: (_, frame) => calls.push(frame.t) };
  };
  await entered;
  assert.deepEqual(calls, [2]);
});

test("concurrent visits share one script, skip departed visits, and forward only the latest direction", async () => {
  const calls = [];
  const config = options(base => {
    calls.push(base);
    return {
      enter: dir => calls.push(["enter", dir]), leave: dir => calls.push(["leave", dir]),
      steps: () => [1, 3], onNext: () => true, onPrev: () => true,
      describe: step => `beat ${step}`, remaining: () => 72, still: () => calls.push("still"),
    };
  });
  const slide = lazyEngine("kinetic", config);
  const other = lazyEngine("kinetic", options(() => { calls.push("other"); return {}; }));
  assert.deepEqual(slide.steps(), [0, 3]);
  assert.equal(slide.onNext(), false);
  const first = slide.enter(1);
  slide.leave(1);
  const second = slide.enter(-1);
  const departed = other.enter(1);
  other.leave(-1);
  assert.equal(scripts.length, 1);
  register("kinetic.js", "CracktroKinetic");
  await Promise.all([first, second, departed]);
  assert.deepEqual(calls, ["https://example.test/engine/", ["enter", -1]]);
  assert.deepEqual(slide.steps(), [1, 3]);
  assert.equal(slide.onNext(), true);
  assert.equal(slide.onPrev(), true);
  assert.equal(slide.describe(2), "beat 2");
  assert.equal(slide.remaining(), 72);
  slide.still();
  slide.leave(-1);
  await slide.enter();
  assert.deepEqual(calls.slice(2), ["still", ["leave", -1], ["enter", 1]]);
});

test("UAS loads in order and retries only missing registrations and failed mounts", async () => {
  let attempts = 0;
  const config = options(() => {
    if (++attempts === 1) throw new Error("mount failed");
    return {};
  });
  const slide = lazyEngine("uas", config);
  assert.equal(scripts.length, 0);
  const first = slide.enter();
  register("sim.js", "CracktroSim");
  await flush();
  scripts.shift().onload();
  await first;
  assert.match(config.wait.textContent, /uas.js did not register/);
  const retry = slide.enter();
  register("uas.js", "CracktroUAS");
  await flush();
  register("uas-explorer.js", "CracktroUASExplorer");
  await flush();
  register("uas-modules.js", "CracktroUASModules");
  await retry;
  assert.equal(config.wait.textContent, "Unavailable: mount failed");
  await slide.enter();
  assert.equal(config.wait.hidden, true);
  assert.equal(attempts, 2);
});

test("neighbours prefetch graph data once but only load the city script; failed preload retries on approach", async () => {
  const calls = [];
  const approach = index => window.dispatchEvent(new CustomEvent("cracktro:slide", { detail: { index } }));
  const make = (id, prewarm) => {
    const config = options(() => {
      calls.push(id);
      return { prefetch: () => calls.push("prefetch"), enter: () => calls.push(`enter ${id}`) };
    });
    config.el.parentElement = { children: [{}, {}, config.el] };
    return lazyEngine(id, { ...config, prewarm });
  };
  const graph = make("graph", "mount");
  const city = make("repotown", "load");
  approach(0);
  assert.equal(scripts.length, 0);
  approach(1);
  approach(3);
  register("graph.js", "CracktroGraph");
  scripts.shift().onerror();
  await flush();
  assert.deepEqual(calls, ["graph", "prefetch"]);
  await graph.enter();
  approach(1);
  register("repotown.js", "CracktroRepotown");
  await flush();
  assert.deepEqual(calls, ["graph", "prefetch", "enter graph"]);
  await city.enter();
  assert.deepEqual(calls.slice(3), ["repotown", "enter repotown"]);
  assert.equal(scripts.length, 0);
});
