import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { extractErrors, flags } from "./rank.mjs";

const source = readFileSync(new URL("./rank-extract.js", import.meta.url), "utf8");

// A fake page: one four-step slide whose text depends on reduced motion, as a reducedMotion() variant would. Each
// repaint queues a DOM mutation; `el.pending()`, when set, adds the mutations script makes by the next sample.
const swap = () => ({ type: "childList", addedNodes: [{}], removedNodes: [{}] });
class FakeMutationObserver {
  observe(el) { this.el = el; }
  takeRecords() { return [...this.el.mutations.splice(0), ...(this.el.pending?.() ?? [])]; }
  disconnect() {}
}
function page({ reduced = false, source: why = reduced ? "system" : "none", capture = true, finals = {}, flip = false, evidenceButton = null, sourceLocale, deferred = false } = {}) {
  let cur = -1, motion = { reduced, animationsOff: why === "deck", prefersReduced: why === "system", source: why };
  let locale = "fr";
  let settledFrames = 0;
  const slide = id => {
    const s = { id, step: 0, el: { innerText: "", mutations: [], querySelectorAll: sel => ({ length: sel === "li" ? 2 : 0 }), querySelector: sel => id === "a" && evidenceButton && sel.split(",").some(part => part.trim() === `.${evidenceButton.className}`) ? evidenceButton : null } };
    s.paint = () => (s.el.mutations.push(swap()), (s.el.innerText = motion.reduced ? `${id} reduced` : `${id} step ${s.step}`));
    s.enter = () => ((s.step = 0), s.paint());
    s.onNext = () => s.step < 4 && (s.step++, s.paint(), true);
    return s;
  };
  const slides = [slide("a"), slide("b")];
  // a preview-route shell: the runtime swaps in the built slide when go() arrives
  const built = new Map();
  if (deferred) {
    built.set(1, slides[1]);
    slides[1] = { id: "b", el: { innerText: "", mutations: [], querySelectorAll: () => ({ length: 0 }), querySelector: () => null } };
  }
  const posts = [];
  const deck = {
    slides,
    list: () => slides.map((s, index) => ({
      index, id: s.id, heading: sourceLocale
        ? locale === sourceLocale && settledFrames >= 2 ? "How many cubes?" : "Combien de cubes?"
        : s.id.toUpperCase(), group: "dark",
    })),
    localization: Promise.resolve(sourceLocale ? {
      sourceLocale,
      language(value) { if (value !== undefined) locale = value; return locale; },
    } : null),
    current: () => cur,
    go: i => {
      if (built.has(i)) (slides[i] = built.get(i)), built.delete(i);
      if (i !== cur) (cur = i), slides[i].enter();
    },
    motionState: () => {
      const m = { ...motion };
      if (flip) motion = { reduced: true, animationsOff: true, prefersReduced: false, source: "deck" };
      return m;
    },
  };
  if (capture)
    deck.capture = async (i, opts = {}) => {
      const s = slides[i];
      while (s.onNext());
      const final = finals[s.id] || "steps";
      const res = { id: s.id, index: i, final, text: `${s.el.innerText}  final\n12% of 3 runs` };
      if (opts.image !== false && final !== "indeterminate") res.image = `data:image/jpeg;base64,${s.id}`;
      s.enter();
      return res;
    };
  const window = { CracktroDeck: { deck: () => deck } };
  const context = vm.createContext({
    window, setTimeout, Promise, Error, Set, Map, Array, String, RegExp, Math, MutationObserver: FakeMutationObserver,
    requestAnimationFrame: callback => (settledFrames++, callback(), settledFrames),
    fetch: async (url, init) => (posts.push([url, init.body]), { ok: true }),
  });
  vm.runInContext(source, context);
  return { rank: window.CracktroRank, posts, slides };
}

const fast = { settle: 0, step: 0 };
// results come from the page realm: compare them as plain data
const plain = async p => JSON.parse(JSON.stringify(await p));

test("an image visible only at an intermediate step still needs review", async () => {
  const { rank, slides: [a] } = page();
  const query = a.el.querySelectorAll;
  a.el.querySelectorAll = sel => sel === "[data-ct-image]" && a.step === 2 ? [{ dataset: { ctImage: "art" } }] : query(sel);
  a.el.getAnimations = () => [{ playState: "running", effect: { target: { closest: selector => selector.includes("[data-ct-image]") } } }];
  const [first, second] = await plain(rank.extract(fast));
  assert.deepEqual(first.images, ["art"]);
  assert.equal(first.animated, false);
  assert.equal(second.images, undefined);
});

test("the built-in bibliography and ontology do not count as authored story slides", async () => {
  for (const name of ["cr-bib-auto", "cr-ontology"]) {
    const { rank, slides } = page();
    slides[1].el.classList = { contains: c => c === name };
    assert.deepEqual((await plain(rank.extract(fast))).map(r => r.id), ["a"]);
  }
});

test("extract measures a deferred slide after navigation builds it, not its shell", async () => {
  const { rank } = page({ deferred: true });
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => [r.id, r.steps, r.text.first]), [["a", 4, "a step 0"], ["b", 4, "b step 0"]]);
});

test("extract records the runtime's final frame, step count and motion state", async () => {
  const { rank } = page({ finals: { b: "indeterminate" } });
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => [r.id, r.steps, r.final, r.text.first, r.text.last]), [
    ["a", 4, "steps", "a step 0", "a step 4 final 12% of 3 runs"],
    ["b", 4, "indeterminate", "b step 0", "b step 4 final 12% of 3 runs"],
  ]);
  assert.deepEqual(records[0].motion, { reduced: false, animationsOff: false, prefersReduced: false, source: "none" });
  assert.deepEqual(records[0].numbers, ["4", "12%", "3"]);
});

test("extract selects the source locale and waits for it before reading headings", async () => {
  const { rank } = page({ sourceLocale: "en" });
  const [record] = await plain(rank.extract(fast));
  assert.equal(record.heading, "How many cubes?");
});

test("extract distinguishes attached simulations and brief step animations from slide transitions", async () => {
  const { rank, slides: [a, b] } = page();
  a.sims = {};
  const effect = { target: { closest: () => null } };
  a.el.getAnimations = () => [
    { playState: "running", effect: { target: a.el } },
    { playState: "running", effect: { target: { closest: selector => selector.includes(".kicker") } } },
    { playState: "running", effect, transitionProperty: "opacity" },
  ];
  b.el.getAnimations = () => b.step === 2 ? [{ playState: "running", effect }] : [];
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => [r.simulation, r.animated]), [[true, false], [false, true]]);
  assert.ok(!flags({ ...records[0], steps: 0 }).includes("static"));
});

test("extract recognizes runtime and legacy evidence buttons when flagging numbers", async () => {
  const element = () => ({
    attributes: new Set(),
    setAttribute(name, value) {
      this.attributes.add(name);
      if (name === "class") this.className = value;
    },
    hasAttribute(name) { return this.attributes.has(name); },
    append() {},
    addEventListener() {},
  });
  globalThis.window = {};
  globalThis.document = { createElement: element, createElementNS: element };
  globalThis.location = { search: "", hash: "" };
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.MutationObserver = class { observe() {} };
  await import("../engine/runtime.js");
  const button = window.CracktroDeck.evidence({ kind: "issue", title: "Evidence", href: "https://github.com/acme/demo/issues/1", first: 1, lines: ["Source"] });
  assert.equal(button.className, "cr-evb");
  for (const evidenceButton of [button, { className: "evb" }, { className: "fm-evidence" }, null]) {
    const [record] = await plain(page({ evidenceButton }).rank.extract(fast));
    assert.equal(record.evidence, evidenceButton !== null);
    assert.equal(flags(record).includes("unlabelled-numbers"), evidenceButton === null);
  }
});

test("extract refuses reduced motion unless an accessibility review asks for it", async () => {
  await assert.rejects(page({ reduced: true }).rank.extract(fast), /reduced motion is on \(the system/);
  await assert.rejects(page({ reduced: true, source: "deck" }).rank.extract(fast), /\?motion=1/);
  const records = await plain(page({ reduced: true }).rank.extract({ ...fast, accessibility: true }));
  assert.equal(records[0].text.last, "a reduced final 12% of 3 runs");
  assert.equal(records[0].motion.reduced, true);
});

test("extract stops when motion changes mid-run and when the runtime predates capture", async () => {
  await assert.rejects(page({ flip: true }).rank.extract(fast), /motion changed during the run/);
  await assert.rejects(page({ capture: false }).rank.extract(fast), /no controller\.capture\(\)\/motionState\(\)/);
});

test("capture posts only known final frames and lists the rest", async () => {
  const { rank, posts } = page({ finals: { a: "still", b: "indeterminate" } });
  assert.deepEqual(await plain(rank.capture(["a", "b"], { post: "http://x" })), { saved: ["a"], indeterminate: ["b"] });
  assert.deepEqual(posts, [["http://x/a.jpg", "data:image/jpeg;base64,a"]]);
  await assert.rejects(page({ reduced: true }).rank.capture(["a"]), /reduced motion/);
});

test("extract separates steps that switch still states from steps that move", async () => {
  const { rank, slides: [a, b] } = page();
  // b: each step drives scripted motion for a few samples, as a worker graph or tick writing styles would
  let frames = 0;
  const style = { value: "--x: 0" };
  const target = { getAttribute: () => style.value };
  b.el.pending = () => (frames > 0 ? [{ type: "attributes", attributeName: "style", target, oldValue: `--x: ${frames--}` }] : []);
  // a: a tick rewrites the same inline style every frame, which changes nothing
  a.el.pending = () => [{ type: "attributes", attributeName: "style", target, oldValue: style.value }];
  const next = b.onNext;
  b.onNext = () => { const ok = next(); if (ok) frames = 3; return ok; };
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => r.stepMotion), [{ changed: 4, moving: 0 }, { changed: 4, moving: 4 }]);
  assert.ok(flags({ ...records[0], kind: "slide" }).includes("still-switch"));
  assert.ok(!flags(records[1]).includes("still-switch"));
});

test("sampled chart motion needs repeated visible mark changes in one timed step", async () => {
  const { rank, slides: [a, b] } = page();
  for (const slide of [a, b]) {
    slide.graph = { stepMs: slide === a ? 480 : 100 };
    const charts = [{}, {}, {}, {}];
    const marks = charts.map((chart, i) => ({
      closest: () => chart, matches: sel => sel === "[data-cr-chart-mark]",
      checkVisibility: () => i !== 1, getAttribute: () => "10,10 20,20",
    }));
    const query = slide.el.querySelectorAll;
    slide.el.querySelectorAll = sel => sel === "[data-cr-chart]" ? charts : query(sel);
    let frame = 0;
    const next = slide.onNext;
    slide.onNext = () => { frame = 0; return next(); };
    slide.el.pending = () => {
      if (!slide.step || !frame++) return [];
      return marks.flatMap((target, i) => i === 2 && frame > 2 ? [] : [{
        type: "attributes", attributeName: i === 3 ? "fill" : "points", target, oldValue: "0,0 5,5",
      }]);
    };
  }
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => r.chartMotion), [{ total: 4, animated: 1 }, { total: 4, animated: 0 }]);
});

test("only advancing visible runtime tweens earn chart and step motion", async () => {
  const { rank, slides: [a, b] } = page();
  for (const slide of [a, b]) {
    const clocks = ["frozen", "hidden", "short", "delay", "instant", "static"];
    if (slide === a) clocks.push("advancing");
    const charts = clocks.map(() => ({}));
    const query = slide.el.querySelectorAll;
    slide.el.querySelectorAll = sel => sel === "[data-cr-chart]" ? charts : query(sel);
    const effects = clocks.map((clock, i) => ({
      playState: "paused", currentTime: 0,
      effect: {
        target: {
          closest: sel => sel === "[data-cr-chart]" ? charts[i] : null,
          matches: sel => sel === "[data-cr-chart-mark]",
          checkVisibility: () => clock !== "hidden",
        },
        getComputedTiming: () => ({
          duration: clock === "short" ? 100 : 420, iterations: 1,
          progress: clock === "delay" ? null : effects[i].currentTime / 420,
        }),
        getKeyframes: () => [{ transform: "scaleX(0)" }, { transform: clock === "static" ? "scaleX(0)" : "scaleX(1)" }],
      },
    }));
    slide.el.getAnimations = () => slide.step === 1 ? effects : [];
    slide.el.pending = () => {
      if (slide.step === 1) effects.forEach((effect, i) => {
        if (clocks[i] !== "frozen") effect.currentTime = clocks[i] === "instant" ? 420 : effect.currentTime + 60;
      });
      return [];
    };
  }
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => r.chartMotion), [{ total: 7, animated: 1 }, { total: 6, animated: 0 }]);
  assert.deepEqual(records.map(r => r.stepMotion), [{ changed: 4, moving: 1 }, { changed: 4, moving: 0 }]);
  assert.equal(records[1].animated, false);
});

test("a step's geometric animation is motion; an opacity crossfade is still a switch", async () => {
  const { rank, slides: [a, b] } = page();
  const anim = (key, values) => ({
    playState: "running",
    effect: { target: { closest: () => null }, getComputedTiming: () => ({ duration: 300 }), getKeyframes: () => values.map(v => ({ [key]: v })) },
  });
  const slide = anim("transform", ["translateX(0)", "translateX(40px)"]);
  const fade = anim("opacity", ["0", "1"]);
  a.el.getAnimations = () => (a.step === 2 ? [slide] : []);
  b.el.getAnimations = () => (b.step >= 1 ? [fade] : []);
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => r.stepMotion), [{ changed: 4, moving: 1 }, { changed: 4, moving: 0 }]);
  assert.ok(!flags(records[0]).includes("still-switch"));
});

test("a custom-property animation is motion only while the boxes it drives move", async () => {
  const { rank, slides: [a, b] } = page();
  const anim = (key, values, rects) => ({
    playState: "running",
    effect: {
      target: { closest: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ x: rects(), y: 0, width: 10, height: 10 }) },
      getComputedTiming: () => ({ duration: 400 }),
      getKeyframes: () => values.map(v => ({ [key]: v })),
    },
  });
  let x = 0;
  const glide = anim("--x", ["0px", "40px"], () => (x += 8));
  const tint = anim("--tone", ["#0d1117", "#2f81f7"], () => 0);
  a.el.getAnimations = () => (a.step === 2 ? [glide] : []);
  b.el.getAnimations = () => (b.step >= 1 ? [tint] : []);
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => r.stepMotion), [{ changed: 4, moving: 1 }, { changed: 4, moving: 0 }]);
  assert.ok(flags({ ...records[1], kind: "slide" }).includes("still-switch"));
});

test("step motion is not judged under reduced motion, in an accessibility review or on a canvas", async () => {
  const [reduced] = await plain(page({ reduced: true }).rank.extract({ ...fast, accessibility: true }));
  assert.equal(reduced.stepMotion, null);
  const review = await plain(page().rank.extract({ ...fast, accessibility: true }));
  assert.deepEqual(review.map(r => [r.motion.reduced, r.motion.accessibility, r.stepMotion]), [[false, true, null], [false, true, null]]);
  assert.match(extractErrors(review).join(), /accessibility review/);
  const { rank, slides: [a] } = page();
  a.el.querySelectorAll = sel => ({ length: sel.includes("canvas") ? 1 : 0 });
  const [canvas] = await plain(rank.extract(fast));
  assert.equal(canvas.stepMotion, null);
  assert.ok(!flags(canvas).includes("still-switch"));
});
