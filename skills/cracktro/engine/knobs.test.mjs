import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { CracktroSim, nodeWorker } from "../sim.mjs";

const SRC = readFileSync(fileURLToPath(new URL("knobs.js", import.meta.url)), "utf8");
const until = async (/** @type {() => any} */ fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise(r => setTimeout(r, 5));
  }
};

/** Just enough DOM for the kit: elements, attributes, styles, events and a [tabindex] query. */
class Element {
  constructor(/** @type {string} */ tag) {
    this.tagName = tag.toUpperCase();
    this.className = "";
    /** @type {Record<string, string>} */ this.attrs = {};
    /** @type {any[]} */ this.children = [];
    /** @type {any} */ this.parent = null;
    /** @type {Record<string, any[]>} */ this.listeners = {};
    /** @type {Record<string, string>} */ this.vars = {};
    const vars = this.vars;
    this.style = { setProperty: (/** @type {string} */ k, /** @type {string} */ v) => { vars[k] = v; } };
    this.textContent = "";
    this.disabled = false;
  }
  setAttribute(/** @type {string} */ k, /** @type {any} */ v) { this.attrs[k] = String(v); if (k === "class") this.className = String(v); }
  getAttribute(/** @type {string} */ k) { return k === "class" ? this.className : this.attrs[k] ?? null; }
  append(/** @type {any[]} */ ...els) { for (const e of els) { e.parent = this; this.children.push(e); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((/** @type {any} */ c) => c !== this); }
  addEventListener(/** @type {string} */ t, /** @type {any} */ f) { (this.listeners[t] ||= []).push(f); }
  removeEventListener(/** @type {string} */ t, /** @type {any} */ f) { this.listeners[t] = (this.listeners[t] || []).filter(x => x !== f); }
  focus() {}
  setPointerCapture() {}
  releasePointerCapture() {}
  getBoundingClientRect() { return { left: 0, width: 200 }; }
  /** Dispatches to this element and its ancestors (bubbling); returns the event. */
  fire(/** @type {string} */ type, /** @type {any} */ props = {}) {
    const e = { type, stopped: false, prevented: false, stopPropagation() { this.stopped = true; }, preventDefault() { this.prevented = true; }, ...props };
    for (let n = /** @type {any} */ (this); n && !e.stopped; n = n.parent) for (const f of n.listeners[type] || []) f(e);
    return e;
  }
  /** @returns {any[]} */
  all() { return this.children.flatMap((/** @type {any} */ c) => [c, ...c.all()]); }
  querySelectorAll(/** @type {string} */ sel) { return sel === "[tabindex]" ? this.all().filter(c => "tabindex" in c.attrs) : []; }
  find(/** @type {string} */ cls) { return this.all().find(c => ` ${c.className} `.includes(` ${cls} `)); }
  findAll(/** @type {string} */ cls) { return this.all().filter(c => ` ${c.className} `.includes(` ${cls} `)); }
  byRole(/** @type {string} */ role) { return this.all().filter(c => c.attrs.role === role); }
}

const load = () => {
  const head = new Element("head");
  /** @type {any} */
  const ctx = {
    console, performance, queueMicrotask,
    document: { head, createElement: (/** @type {string} */ t) => new Element(t), createElementNS: (/** @type {string} */ _ns, /** @type {string} */ t) => new Element(t) },
  };
  runInNewContext(SRC, ctx, { filename: "knobs.js" });
  return { K: ctx.CracktroKnobs, head, ctx };
};
const key = (/** @type {any} */ el, /** @type {string} */ k) => el.fire("keydown", { key: k });

test("knob: keys step the value, keep their keys from deck navigation, and publish ARIA; silent sets do not notify", () => {
  const { K, head } = load();
  const k = K.knob({ label: "Clouds", min: 0, max: 10, step: 1, value: 3 });
  assert.equal(head.children.length, 1, "the stylesheet is injected once");
  K.fader({});
  assert.equal(head.children.length, 1);
  const dial = k.el.byRole("slider")[0];
  /** @type {any[]} */
  const seen = [];
  k.on((/** @type {any} */ v) => seen.push(v));
  assert.equal(key(dial, "ArrowRight").stopped, true);
  assert.equal(key(dial, "PageUp").stopped, true);
  assert.equal(k.value, 5);
  assert.equal(key(dial, "n").stopped, false, "unrelated keys still reach the deck");
  key(dial, "End");
  assert.deepEqual(seen, [4, 5, 10]);
  assert.equal(dial.attrs["aria-valuenow"], "10");
  assert.equal(dial.find("crk-cap").vars["--crk-rot"], "135.0deg");
  assert.equal(dial.findAll("on").length, 21, "every tick is lit at max");
  k.set(0, { silent: true });
  assert.equal(seen.length, 3);
  assert.equal(dial.findAll("on").length, 1);
  dial.fire("dblclick");
  assert.equal(k.value, 3, "double-click restores the initial value");
});

test("stepped knob: choices click through detents with end labels; the pointer turns it", () => {
  const { K } = load();
  const k = K.knob({ label: "Style", choices: ["PIXAR", "STYLE", "REAL"], value: "STYLE" });
  assert.deepEqual([...k.el.find("crk-ends").children].map((/** @type {any} */ c) => c.textContent), ["PIXAR", "REAL"]);
  const dial = k.el.byRole("slider")[0];
  key(dial, "ArrowRight");
  assert.equal(k.value, "REAL");
  key(dial, "ArrowRight");
  assert.equal(k.value, "REAL", "clamped at the last detent");
  assert.equal(dial.attrs["aria-valuetext"], "REAL");
  dial.fire("pointerdown", { pointerId: 1, clientX: 0, clientY: 0, button: 0 });
  dial.fire("pointermove", { pointerId: 1, clientX: 0, clientY: 200 });
  assert.equal(k.value, "PIXAR", "pointing the knob at the lower left turns it to the first detent");
  assert.equal(k.editing(), true, "a drag in progress counts as editing");
  dial.fire("pointerup", { pointerId: 1 });
});

test("dial, fader, band and switch paint and constrain their values", () => {
  const { K } = load();
  const d = K.dial({ min: 0, max: 360, ring: "spectrum", value: 180 });
  assert.ok(d.el.find("crk-spectrum"));
  assert.match(d.el.vars["--crk-pick"], /^hsl\(180 /);

  const f = K.fader({ label: "Stars", min: 0, max: 100, step: 1, value: 25 });
  const track = f.el.byRole("slider")[0];
  assert.equal(f.el.find("crk-meter").vars["--crk-f"], "0.2500");
  track.fire("pointerdown", { pointerId: 2, clientX: 0, clientY: 0, button: 0 });
  track.fire("pointermove", { pointerId: 2, clientX: 110, clientY: 0 });
  assert.equal(f.value, 75, "jogging 110px of 220 scrubs half the range");
  const rate = K.fader({ min: 0.5, max: 2.5, step: 0.25, value: 1.25, unit: "/h" });
  assert.match(rate.el.byRole("slider")[0].attrs["aria-valuetext"], /^1\.25\b/, "readouts keep the step's decimals");

  const b = K.band({ label: "Spectrum", min: 380, max: 750, step: 1, value: [450, 600] });
  const [lo, hi] = b.el.byRole("slider");
  key(lo, "End");
  assert.deepEqual([...b.value], [600, 600], "the low thumb stops at the high one");
  key(hi, "Home");
  assert.deepEqual([...b.value], [600, 600]);
  b.set([700, 400]);
  assert.deepEqual([...b.value], [400, 700], "values stay ordered");
  assert.equal(lo.attrs["aria-valuemax"], "700");
  b.el.find("crk-track").fire("pointerdown", { pointerId: 3, clientX: 190, clientY: 0, button: 0 });
  assert.deepEqual([...b.value], [400, 732], "pressing the track moves the nearer thumb there");

  const s = K.switch({ label: "Day/Night", options: [{ value: false, label: "day", icon: "sun" }, { value: true, label: "night", icon: "moon" }] });
  const radios = s.el.byRole("radio");
  assert.equal(radios[0].attrs["aria-checked"], "true");
  radios[1].fire("click");
  assert.equal(s.value, true);
  assert.deepEqual(s.el.findAll("crk-led").map((/** @type {any} */ l) => l.className.includes("on")), [false, true]);
  assert.equal(key(radios[1], "ArrowLeft").stopped, true);
  assert.equal(s.value, false);
  assert.throws(() => K.button({ icon: "nope" }), /unknown icon/);
});

test("knob pointer: dragging aims the pointer at the mouse, a click steps one tick left or right of centre", () => {
  const { K } = load();
  const k = K.knob({ label: "Agents", min: 0, max: 10, step: 1, value: 3 });
  const dial = k.el.byRole("slider")[0];
  const click = (/** @type {number} */ x) => {
    dial.fire("pointerdown", { pointerId: 4, clientX: x, clientY: 100, button: 0 });
    dial.fire("pointerup", { type: "pointerup", pointerId: 4, clientX: x, clientY: 100 });
  };
  click(150);
  assert.equal(k.value, 4, "a click right of centre steps up");
  click(40);
  click(40);
  assert.equal(k.value, 2, "a click left of centre steps down");
  dial.fire("pointerdown", { pointerId: 5, clientX: 100, clientY: 20, button: 0 });
  dial.fire("pointermove", { pointerId: 5, clientX: 100, clientY: 10 });
  assert.equal(k.value, 5, "pointing straight up is mid-sweep");
  dial.fire("pointermove", { pointerId: 5, clientX: 190, clientY: 100 });
  assert.equal(k.value, 8, "pointing right is three quarters of the 270° sweep");
  dial.fire("pointermove", { pointerId: 5, clientX: 0, clientY: 190 });
  assert.equal(k.value, 10, "swinging through the dead zone at the bottom pins the near end instead of jumping across");
  dial.fire("pointerup", { type: "pointerup", pointerId: 5, clientX: 0, clientY: 190 });
  assert.equal(k.value, 10, "releasing after a drag does not also step");
});

test("sounds: each control asks the deck for its own mechanical voice on user edits, never on model reflection", () => {
  const { K, ctx } = load();
  /** @type {any[]} */
  const heard = [];
  const last = () => JSON.parse(JSON.stringify(heard.pop()));
  ctx.CracktroDeck = { uiSound: (/** @type {string} */ k, /** @type {any} */ o) => heard.push([k, o]) };
  const k = K.knob({ min: 0, max: 10, step: 1, value: 3 });
  key(k.el.byRole("slider")[0], "ArrowRight");
  assert.deepEqual(last(), ["knob", { kind: "knob", dir: 1, f: 0.4 }]);
  const sel = K.knob({ choices: ["A", "B"], value: "B" });
  key(sel.el.byRole("slider")[0], "ArrowLeft");
  assert.equal(heard.pop()[0], "dial", "a stepped selector ratchets");
  key(sel.el.byRole("slider")[0], "Home");
  assert.equal(heard.pop()[0], "stop", "pushing past the end bumps the stop");
  const f = K.fader({ min: 0, max: 100, step: 1, value: 50 });
  key(f.el.byRole("slider")[0], "ArrowLeft");
  assert.deepEqual(last(), ["fader", { kind: "fader", dir: -1, f: 0.49 }]);
  const s = K.switch({});
  s.el.byRole("radio")[1].fire("click");
  assert.deepEqual(last(), ["switch", { kind: "switch", on: true, dir: 1 }]);
  const b = K.button({ label: "Go" });
  b.button.fire("click");
  assert.equal(heard.pop()[0], "button");
  k.set(9, { silent: true });
  b.press();
  assert.equal(heard.length, 0, "silent sets and programmatic presses stay quiet");
  const quiet = K.knob({ sound: false });
  key(quiet.el.byRole("slider")[0], "ArrowRight");
  assert.equal(heard.length, 0, "sound: false opts out");
});

/** A sky toy: clouds, style, hue, a visible band, stars, day/night and a gust trigger. */
const SKY = (/** @type {any} */ Sim) => Sim.simulator({
  service: "t.v1.Sky", capabilities: { deterministic: true, replay: true, backwardSeek: true },
  types: { State: { gusts: [1, "uint32"] }, Input: { clouds: [1, "double"], style: [2, "Style"], hue: [3, "double"], lo: [4, "double"],
    hi: [5, "double"], stars: [6, "double"], night: [7, "bool"], gust: [8, "bool"] } },
  enums: { Style: ["PIXAR", "STYLE", "REAL", "NOIR"] },
  state: "State", input: "Input",
  inputs: { clouds: { label: "Clouds", min: 0, max: 1, default: 0.5 }, style: { label: "Style", control: "knob" },
    hue: { label: "Colour", min: 0, max: 360, step: 1, default: 200, control: "dial" }, lo: { label: "Spectrum", min: 380, max: 750, step: 1, default: 400 },
    hi: { label: "High", min: 380, max: 750, step: 1, default: 700 }, stars: { label: "Stars", min: 0, max: 100, step: 1, default: 40, control: "fader" },
    night: { label: "Day/Night", default: false }, gust: { label: "Gust", trigger: true } },
  init: () => ({ gusts: 0 }),
  onInput(/** @type {any} */ s, /** @type {any} */ v) { if (v.gust) s.gusts++; },
  step() {},
  publicState: (/** @type {any} */ s) => ({ gusts: s.gusts }),
});

test("simulator wiring: descriptor hints pick controls, edits become Input RPCs, snapshots flow back, reset restores defaults", async () => {
  const { K } = load();
  const sim = CracktroSim.create({ name: "sky", worker: nodeWorker(SKY) });
  await sim.ready;
  try {
    await wiring(K, sim);
  } finally {
    await sim.close();
  }
});

async function wiring(/** @type {any} */ K, /** @type {any} */ sim) {
  const p = K.simPanel(sim, [["clouds", "style", "hue"], [{ band: ["lo", "hi"] }, "stars"], ["night", "gust"]], { title: "Sky" });
  const kinds = [...p.controls].map((/** @type {any} */ c) => c.el.className.split(" ")[1]);
  assert.deepEqual(kinds, ["crk-knob", "crk-knob", "crk-knob", "crk-band", "crk-fader", "crk-switch", "crk-button", "crk-button"]);
  assert.ok(p.controls[2].el.find("crk-level"), "the dial hint renders a level ring");
  assert.equal(p.el.findAll("crk-row").length, 3);

  const [clouds, style, , band, stars, night, gust, reset] = p.controls;
  key(clouds.el.byRole("slider")[0], "End");
  key(style.el.byRole("slider")[0], "End");
  band.set([450, 650]);
  night.el.byRole("radio")[1].fire("click");
  await until(() => sim.latest()?.inputs.night === true && sim.latest()?.inputs.style === "NOIR");
  assert.deepEqual(sim.latest()?.inputs, { clouds: 1, style: "NOIR", hue: 200, lo: 450, hi: 650, stars: 40, night: true });

  gust.button.fire("click");
  await until(() => sim.latest()?.state.gusts === 1);

  await sim.input({ stars: 90 });
  await until(() => stars.value === 90);
  assert.equal(stars.value, 90, "model-side changes are reflected into the control");

  reset.button.fire("click");
  await until(() => sim.latest()?.inputs.clouds === 0.5 && sim.latest()?.inputs.night === false);
  assert.deepEqual(sim.latest()?.inputs, { clouds: 0.5, style: "PIXAR", hue: 200, lo: 400, hi: 700, stars: 40, night: false });
  assert.equal(clouds.value, 0.5);
  assert.deepEqual([...band.value], [400, 700]);

  assert.throws(() => K.bind(sim, "night", { as: "knob" }), /toggle night renders as a switch/);
  assert.throws(() => K.bind(sim, "nope"), /declares no input nope/);
  p.close();
  assert.equal(p.controls.length, 0);
}
