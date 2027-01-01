import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("./runtime.js", import.meta.url), "utf8");
const types = readFileSync(new URL("./runtime.d.ts", import.meta.url), "utf8");
const { createLearning, planCheckpoint } = new Function(`${source.slice(source.indexOf("  function createLearning("), source.indexOf("  // ---------- diagnostics"))} return { createLearning, planCheckpoint };`)();

test("the deck checkpoint includes concepts and relationships with no slide links", () => {
  const node = (id, ...slides) => ({ id, label: id, type: "T", slides, refs: [] });
  const edge = (source, target) => ({ source, target, label: "rel" });
  const graph = {
    nodes: [node("deck", "title"), node("band", "bands"), { ...node("map"), summary: "A quick navigation aid." }],
    edges: [edge("deck", "band"), edge("band", "band"), edge("map", "band"), edge("map", "missing")],
  };
  const plan = { edges: [0, 2], concepts: ["map"], known: ["deck", "band", "map"] };
  assert.deepEqual(planCheckpoint(graph), plan);
  assert.deepEqual(planCheckpoint({ ...graph, nodes: graph.nodes.map(n => ({ ...n, slides: [] })) }), plan);
});

test("the checkpoint can review summaries without relationships but skips an empty review", () => {
  const nodes = [{ id: "a", summary: "A navigation aid." }, { id: "b" }];
  assert.deepEqual(planCheckpoint({ nodes, edges: [] }), { edges: [], concepts: ["a"], known: ["a", "b"] });
  const edges = [{ source: "b", target: "b" }];
  assert.equal(planCheckpoint({ nodes: [nodes[1]], edges }), null);
});

test("live slide data ignores a departed visit and restores bundled rendering", async () => {
  const requests = [];
  const createLiveSlide = new Function("fetch", `${source.slice(source.indexOf("  function createLiveSlide("), source.indexOf("  function create(config"))} return createLiveSlide;`)(
    (url, options) => new Promise(resolve => requests.push({ url, options, resolve })),
  );
  const live = createLiveSlide("example-capability");
  let shown = "bundled";
  const binding = {
    query: "sample-runs",
    render(data) { shown = data.runs; },
    reset() { shown = "bundled"; },
  };
  const reply = (i, runs) => requests[i].resolve({ ok: true, json: async () => ({ asOf: "2026-12-17T00:00:00Z", data: { runs } }) });
  await createLiveSlide(null).start(binding);
  assert.equal(requests.length, 0);
  const first = live.start(binding);
  assert.equal(requests[0].url, "/.cracktro/live/sample-runs");
  assert.equal(requests[0].options.headers.Authorization, "Bearer example-capability");
  assert.equal(shown, "bundled");
  live.stop();
  assert.equal(requests[0].options.signal.aborted, true);
  const next = live.start(binding);
  reply(1, 23);
  await next;
  reply(0, 99);
  await first;
  assert.equal(shown, 23);
  live.stop();
  assert.equal(shown, "bundled");
});

test("learner state separates visits, completion and competency, and finds nonlinear activities", () => {
  const slides = [
    { id: "intro", learning: { teaches: ["basics"] } },
    { id: "quiz", learning: { requirement: "required", completion: "passed", assesses: ["safety"], requires: ["basics"] } },
    { id: "exercise", learning: { completion: "attempted", teaches: ["safety"], requires: ["basics"] } },
    { id: "plain" },
  ];
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const learner = createLearning(slides, storage, "deck");
  learner.visit("intro");
  learner.visit("plain");
  assert.deepEqual(learner.state(), { visited: ["intro", "plain"], completed: [], competencies: [] });
  assert.deepEqual(learner.activities("safety"), [
    { id: "quiz", learning: slides[1].learning, missing: ["basics"], ready: false },
    { id: "exercise", learning: slides[2].learning, missing: ["basics"], ready: false },
  ]);
  assert.deepEqual(learner.activities().filter(a => a.learning.requirement === "required").map(a => a.id), ["quiz"]);
  learner.activities("safety")[0].learning.requires.push("changed");
  assert.deepEqual(slides[1].learning.requires, ["basics"]);
  assert.throws(() => learner.complete("quiz", "attempted"), /invalid completion/);
  learner.complete("quiz", "passed");
  assert.deepEqual(learner.state().competencies, []);
  learner.demonstrate("basics");
  assert.ok(learner.activities("safety").every(activity => activity.ready));
  assert.throws(() => learner.demonstrate("unknown"), /unknown competency/);
  assert.deepEqual(createLearning(slides, storage, "deck").state(), learner.state());
  const snapshot = learner.state();
  snapshot.visited.length = 0;
  assert.deepEqual(learner.state().visited, ["intro", "plain"]);
  const offline = createLearning(slides, { getItem() { throw Error(); }, setItem() { throw Error(); } }, "deck");
  offline.visit("intro");
  assert.deepEqual(offline.state().visited, ["intro"]);
  const legacy = createLearning([{ id: "plain" }], storage, "other");
  legacy.visit("plain");
  assert.deepEqual(legacy.state().visited, []);
});
const helpers = new Function("h", `${source.slice(source.indexOf("  const chromeClass"), source.indexOf("  // Split text"))}
return { chromeClass, chromeClasses, chromeSelector, desktopViewport, desktopMedia, createSettler, slideTarget };`)(() => {});

const colors = new Function(`${source.slice(source.indexOf("  const DEFAULT_THEME"), source.indexOf("  // Built-in skins"))}
return { DEFAULT_THEME, VISION, visionRgb, visionTheme, luminance, hexRgb };`)();

test("color-vision themes derive dark colors without mutating sources or changing luminance", () => {
  const { DEFAULT_THEME, VISION, visionRgb, visionTheme, luminance } = colors;
  const original = JSON.stringify(DEFAULT_THEME);
  for (const family of Object.keys(VISION)) {
    const derived = visionTheme({ ...DEFAULT_THEME, wash: ["#ff000080", "#a123", "#000"] }, family);
    assert.notDeepEqual(derived.accent, DEFAULT_THEME.accent);
    assert.equal(derived.wash[0].slice(-2), "80");
    assert.equal(derived.wash[1].slice(-2), "33");
    assert.equal(derived.pattern, DEFAULT_THEME.pattern);
    assert.deepEqual(derived.grid.slice(3), DEFAULT_THEME.grid.slice(3));
    for (const rgb of [[0, 0, 0], [255, 255, 255], [128, 128, 128], [255, 0, 0], [0, 255, 0], [0, 0, 255], ...DEFAULT_THEME.pal.map(colors.hexRgb)]) {
      const adjusted = visionRgb(rgb, family);
      assert.ok(adjusted.every(c => Number.isInteger(c) && c >= 0 && c <= 255), `${family}: ${adjusted}`);
      assert.ok(Math.abs(luminance(rgb) - luminance(adjusted)) < 0.006, `${family}: luminance ${rgb} -> ${adjusted}`);
      if (rgb.every(c => c === rgb[0])) assert.deepEqual(adjusted, rgb, "neutral colors stay neutral");
    }
  }
  assert.equal(JSON.stringify(DEFAULT_THEME), original);
});

test("color-vision compensation increases separation of representative confusion pairs", () => {
  const { VISION, visionRgb } = colors;
  const simulate = (rgb, matrix) => {
    const linear = rgb.map(v => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return matrix.map(row => Math.max(0, Math.min(1, row.reduce((sum, n, j) => sum + n * linear[j], 0))));
  };
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (const [family, a, b] of [
    ["protan", [255, 0, 0], [0, 100, 0]],
    ["deutan", [255, 0, 0], [0, 170, 0]],
    ["tritan", [0, 180, 255], [0, 200, 150]],
  ]) {
    const matrix = VISION[family];
    const before = distance(simulate(a, matrix), simulate(b, matrix));
    const after = distance(simulate(visionRgb(a, family), matrix), simulate(visionRgb(b, family), matrix));
    assert.ok(after > before, `${family}: simulated separation ${before} -> ${after}`);
  }
});

test("protan compensation keeps violet, pink and status colors distinguishable under protanopia", () => {
  const { VISION, visionRgb, hexRgb } = colors;
  const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const lab = rgb => {
    const l = VISION.protan.map(row => row.reduce((sum, n, j) => sum + n * lin(rgb[j]), 0));
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const [x, y, z] = [f((0.4124 * l[0] + 0.3576 * l[1] + 0.1805 * l[2]) / 0.95047), f(0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]), f((0.0193 * l[0] + 0.1192 * l[1] + 0.9505 * l[2]) / 1.08883)];
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const apart = (a, b) => Math.hypot(...lab(visionRgb(hexRgb(a), "protan")).map((v, i) => v - lab(visionRgb(hexRgb(b), "protan"))[i]));
  // The orbital-loom series (violet iris and pink rose) merged into one blue before the weights were tuned (ΔE 6)
  assert.ok(apart("#b09aff", "#ff82ba") >= 20, "violet and pink series stay apart");
  assert.ok(apart("#71f6ff", "#ff82ba") >= 20 && apart("#71f6ff", "#b09aff") >= 20);
  for (const [a, b] of [["#3fb950", "#f85149"], ["#3fb950", "#d29922"], ["#f85149", "#d29922"]]) {
    assert.ok(apart(a, b) >= 20, `status ${a}/${b} stay apart`);
  }
});

const reveal = new Function(`${source.slice(source.indexOf("  const reveal ="), source.indexOf("  // Show evidence:"))} return reveal;`)();
function revealFixture(markers, litMarkers = [], dataset) {
  const node = marker => {
    const classes = new Set(["deck-card", "on"]);
    return {
      getAttribute: () => marker,
      classList: {
        add: name => classes.add(name),
        toggle(name, on) { on ? classes.add(name) : classes.delete(name); },
      },
      classes,
    };
  };
  const nodes = markers.map(node), lit = litMarkers.map(node);
  return {
    nodes,
    lit,
    dataset,
    querySelectorAll(selector) {
      assert.ok(["[data-step]", "[data-lit]"].includes(selector));
      return selector === "[data-step]" ? nodes : lit;
    },
  };
}
const revealStates = el => el.nodes.map(node =>
  ["future", "current", "previous"].filter(state => node.classes.has(`cr-reveal-${state}`)));

test("reveal walks forward/back, resets both directions and preserves author classes", () => {
  const el = revealFixture(["0", "1", "1", "2"]);
  const r = reveal(el, 2);
  assert.deepEqual(r.steps(), [0, 2]);
  assert.deepEqual(revealStates(el), [["current"], ["future"], ["future"], ["future"]]);
  assert.equal(r.onPrev(), false);
  assert.equal(r.onNext(), true);
  assert.deepEqual(r.steps(), [1, 2]);
  assert.deepEqual(revealStates(el), [["previous"], ["current"], ["current"], ["future"]]);
  assert.equal(r.onNext(), true);
  assert.equal(r.onNext(), false);
  assert.deepEqual(r.steps(), [2, 2]);
  assert.deepEqual(revealStates(el), [["previous"], ["previous"], ["previous"], ["current"]]);
  assert.equal(r.onPrev(), true);
  assert.deepEqual(revealStates(el), [["previous"], ["current"], ["current"], ["future"]]);
  r.reset();
  assert.deepEqual(r.steps(), [0, 2]);
  r.enter(-1);
  assert.deepEqual(r.steps(), [2, 2]);
  r.enter(1);
  assert.deepEqual(r.steps(), [0, 2]);
  r.reset(-1);
  assert.deepEqual(r.steps(), [2, 2]);
  for (const node of el.nodes) {
    assert.ok(node.classes.has("deck-card"));
    assert.ok(node.classes.has("on"));
    assert.ok(node.classes.has("cr-reveal-item"));
  }
});

test("reveal without consumable steps keeps all marked items current, including after resets", () => {
  for (const count of [undefined, 0]) {
    const el = revealFixture(["0", "1", "99"]), r = reveal(el, count);
    for (const reset of [() => {}, () => r.reset(), () => r.enter(-1)]) {
      reset();
      assert.deepEqual(revealStates(el), [["current"], ["current"], ["current"]]);
      assert.deepEqual(r.steps(), [0, 0]);
      assert.equal(r.onNext(), false);
      assert.equal(r.onPrev(), false);
    }
  }
  assert.deepEqual(reveal(revealFixture([])).steps(), [0, 0]);
});

test("reveal rejects invalid step counts and markers before changing classes", () => {
  for (const n of [-1, 1.5, NaN, Infinity, "2", null]) {
    assert.throws(() => reveal(revealFixture(["1"]), n), /step count/);
  }
  for (const marker of ["", " ", "-1", "1.5", "NaN", "Infinity", "3"]) {
    const el = revealFixture(["1", marker]);
    assert.throws(() => reveal(el, 2), /invalid data-step/);
    assert.deepEqual([...el.nodes[0].classes], ["deck-card", "on"]);
  }
});

test("reveal mirrors the step, lights data-lit lists and reports every change", () => {
  const el = revealFixture(["1", "2"], ["1 2", "2", "", "0"], {}), seen = [];
  const r = reveal(el, 2, { onStep: (step, total) => seen.push([step, total, el.dataset.step]) });
  const lit = () => el.lit.map(node => node.classes.has("cr-reveal-lit"));
  assert.deepEqual(seen, [[0, 2, "0"]]);
  assert.deepEqual(lit(), [false, false, false, true]);
  r.onNext();
  assert.deepEqual(lit(), [true, false, false, false]);
  r.onNext();
  assert.equal(r.onNext(), false);
  assert.deepEqual(lit(), [true, true, false, false]);
  r.onPrev();
  r.enter(-1);
  assert.deepEqual(seen.map(([step]) => step), [0, 1, 2, 1, 2]);
  assert.equal(el.dataset.step, "2");
  assert.ok(el.lit.every(node => node.classes.has("deck-card")));
});

test("reveal labels the figure before onStep independently of press announcements", () => {
  const attrs = {}, seen = [];
  const el = { setAttribute(name, value) { attrs[name] = value; } };
  const r = reveal(revealFixture([]), 2, {
    figure: { el, labels: ["Empty", "Queued", "Done"] },
    describe: ["Added job", "Finished job"],
    onStep: step => seen.push([step, attrs["aria-label"]]),
  });
  r.onNext();
  assert.equal(r.describe(1), "Added job");
  r.onPrev();
  r.enter(-1);
  r.reset();
  r.still();
  assert.deepEqual(seen, [[0, "Empty"], [1, "Queued"], [0, "Empty"], [2, "Done"], [0, "Empty"], [2, "Done"]]);
  const single = reveal(revealFixture([]), 0, { figure: { el, labels: ["Static"] } });
  assert.equal(attrs["aria-label"], "Static");
  assert.equal("describe" in single, false);
});

test("reveal rejects invalid figure bindings before painting", () => {
  const root = revealFixture(["1"], [], {});
  const el = { setAttribute() { assert.fail("unexpected label write"); } };
  assert.throws(() => reveal(root, 1, { figure: { labels: ["A", "B"] } }), /figure\.el/);
  for (const labels of [undefined, "AB", ["A"], ["A", "B", "C"], ["A", 1], [" ", "B"], [, "B"]]) {
    assert.throws(() => reveal(root, 1, { figure: { el, labels } }), /figure\.labels/);
  }
  assert.equal(root.dataset.step, undefined);
});

test("reveal rejects invalid data-lit lists and onStep before changing classes", () => {
  for (const marker of ["3", "1 x", "-1", "1.5"]) {
    const el = revealFixture(["1"], [marker]);
    assert.throws(() => reveal(el, 2), /invalid data-lit/);
    assert.deepEqual([...el.nodes[0].classes], ["deck-card", "on"]);
  }
  assert.throws(() => reveal(revealFixture(["1"]), 2, { onStep: "paint" }), /onStep must be a function/);
});

test("HTML and SVG builders append recursively nested children in order", () => {
  const element = tag => ({ tag, localName: tag, append(...children) { this.children = children; }, setAttribute() {}, replaceChildren() {}, remove() {} });
  const document = { createElement: element, createElementNS: (ns, tag) => ({ ...element(tag), ns }) };
  const html = source.slice(source.indexOf("  // ---------- helpers ----------"), source.indexOf("  // Only runtime chrome"));
  const svgBuilders = [...source.matchAll(/      const s = \(tag, attrs = \{\}, \.\.\.kids\) => \{[\s\S]*?\n      \};/g)];
  assert.equal(svgBuilders.length, 2);
  const publicBuilders = new Function("document", "DIAGNOSE", `${html} return [h, svgElement];`)(document, false);
  const builders = [
    ...publicBuilders,
    ...svgBuilders.map(([builder]) => new Function("document", "chromeClasses", `const NS = "svg"; ${builder} return s;`)(document, x => x)),
  ];
  for (const build of builders) {
    const first = { node: 1 }, second = { node: 2 };
    const result = build("div", {}, first, [[null, [second, [0, "", undefined]]]], "end");
    assert.deepEqual(result.children, [first, second, 0, "", "end"]);
  }
  for (const build of publicBuilders) for (const key of ["innerHTML", "outerHTML"]) {
    assert.throws(() => build("a", { [key]: "<b>ignored</b>" }), /Pass DOM children/);
    assert.doesNotThrow(() => build("a", { [key]: "" }));
  }
  const [h, svgElement] = publicBuilders;
  for (const markup of ['<rect width="4"/>', "<g>", ["x", ["<text x='1'>a</text>"]]])
    assert.throws(() => svgElement("svg", {}, markup), /Pass SVG DOM children built with s\(\)/);
  assert.deepEqual(svgElement("g", {}, "a < b", "x<1").children, ["a < b", "x<1"]);
  assert.deepEqual(svgElement("text", {}, "<tspan>hi</tspan>").children, ["<tspan>hi</tspan>"]);
  assert.deepEqual(h("code", {}, "<rect/>").children, ["<rect/>"]);
});

test("tile labels use a nonempty kicker only when the normalized heading exceeds 32 characters", () => {
  const section = source.slice(source.indexOf("    const headingNodeText ="), source.indexOf("    const slug = (/** @type {string} */ t) =>"));
  const { headingText, label } = new Function(`${section} return { headingText, label };`)();
  const slide = (heading, kicker) => ({
    el: { querySelector: selector => selector === ".kicker"
      ? kicker == null ? null : { textContent: kicker }
      : { textContent: typeof heading === "string" ? heading : "", childNodes: typeof heading === "string" ? [] : [heading], querySelectorAll: () => heading.lines || [] } },
  });
  assert.equal(label(slide("x".repeat(32), "kicker")), "x".repeat(32));
  assert.equal(label(slide("x".repeat(33), "  kicker  ")), "kicker");
  assert.equal(label(slide("x".repeat(33), "   ")), "x".repeat(33));
  const br = { tagName: "BR", childNodes: [], textContent: "" };
  const heading = { childNodes: [{ childNodes: [], textContent: "How many" }, br, { childNodes: [], textContent: "cubes?" }] };
  assert.equal(headingText(slide(heading, null)), "How many cubes?");
  const line = text => ({ childNodes: [{ childNodes: [], textContent: text }], textContent: text, matches: selector => selector === ".line" });
  const costLine = line("100");
  const mixedHeading = { childNodes: [{ childNodes: [], textContent: "Cost: " }, costLine], lines: [costLine] };
  assert.equal(headingText(slide(mixedHeading, null)), "Cost: 100");
  const lineNodes = [line("Build"), line("better")];
  const lineHeading = { childNodes: lineNodes, lines: lineNodes };
  assert.equal(headingText(slide(lineHeading, null)), "Build better");
  assert.equal(label(slide("x".repeat(33), null)), "x".repeat(33));
  assert.equal(label(slide(`  ${"x".repeat(31)}  y  `, "kicker")), "kicker");
});

test("kiosk mode enters the slide it wraps to forward, so its steps start unrevealed", () => {
  assert.match(source, /function go\(n, \{ restart = false, forward = false \} = \{\}\)/);
  assert.match(source, /go\(kioskNext\(\), \{ forward: true \}\)/);
  const go = source.slice(source.indexOf("    function go(n,"), source.indexOf("    const liveSlide ="));
  assert.equal(go.match(/show\(n, (?:true|false), restart \|\| forward \? 1 : undefined\)/g)?.length, 3);
});

test("search and slide map jumps push a history entry and list notes cut at a word with an ellipsis", () => {
  const pick = source.slice(source.indexOf("    function fzPick(i) {"), source.indexOf("    function openSearch() {"));
  assert.match(pick, /jumpTo\(hit\.r\.n\)/);
  const jump = source.slice(source.indexOf("    function jumpTo(n) {"), source.indexOf("    function openSearch() {"));
  assert.match(jump, /history\.pushState\(null, "", location\.href\);\n\s+go\(n\)/);
  assert.match(jump, /!EMBED/);
  assert.match(source, /smp\.close\(\);\s+jumpTo\(n\);/);
  const line = source.slice(source.indexOf("    const fzLine ="), source.indexOf("    const fzKeys ="));
  const fzLine = new Function("fzMark", `${line} return fzLine;`)(t => [t]);
  const notes = `What: ${"word ".repeat(60)}`.trim();
  const out = fzLine({ r: { summary: "", notes }, marks: {} });
  assert.ok(out.endsWith("\u2026") && out.length <= 221 && !/\s\u2026$/.test(out) && out.slice(0, -1).split(" ").every(w => w === "What:" || w === "word"));
  assert.equal(fzLine({ r: { summary: "", notes: "short note" }, marks: {} }), "short note");
});

test("chrome namespace leaves deck helper classes and public modes alone", () => {
  for (const name of ["dots", "notes", "progress", "arrows", "snd", "evb", "evd-code", "fz-list", "smp-col", "tmr-arc", "awd-ph", "ph-body", "kb-k"]) {
    assert.equal(helpers.chromeClass(name), `cr-${name}`);
    assert.equal(helpers.chromeClass(`cr-${name}`), `cr-${name}`);
  }
  for (const name of ["slide", "stage", "active", "on", "line", "ch", "kicker", "bh-row", "fm-pill", "fm-tooltip", "awi-on", "cn-vis", "hs-card", "ac", "cw-b", "light", "kiosk", "cc-on", "evd-hold", "tmr-vt", "tour-ret"]) {
    assert.equal(helpers.chromeClass(name), name);
  }
  assert.equal(helpers.chromeClasses("dots on"), "cr-dots on");
  assert.equal(helpers.chromeSelector(".dots .drow.on, .notes:not(.on), .slide .fm-pill { opacity: .8; }"),
    ".cr-dots .cr-drow.on, .cr-notes:not(.on), .slide .fm-pill { opacity: .8; }");
});

test("desktop opt-in validates viewport and preserves authoring coordinates", () => {
  assert.equal(helpers.desktopViewport({}, ""), null);
  assert.deepEqual(helpers.desktopViewport({ forceDesktop: true, width: 1600, height: 900 }, ""), { width: 1600, height: 900 });
  const config = { width: 1600, height: 900 };
  assert.deepEqual(helpers.desktopViewport(config, "?viewport=1920x1080"), { width: 1920, height: 1080 });
  assert.deepEqual(config, { width: 1600, height: 900 });
  for (const value of ["0x0", "319x1080", "99999x1080", "1920x0", "1920x1080;evil", "-1920x1080", "wat"]) {
    assert.equal(helpers.desktopViewport({}, `?viewport=${encodeURIComponent(value)}`), null);
  }
});

test("desktop CSS media handling changes only supported viewport features", () => {
  const viewport = { width: 1920, height: 1080 };
  const media = helpers.desktopMedia("(max-width: 640px), (min-width: 900px) and (prefers-reduced-motion: reduce)", viewport);
  assert.equal(media, "(max-width: 0px), (min-width: 0px) and (prefers-reduced-motion: reduce)");
  assert.equal(helpers.desktopMedia("(width <= 900px) and (height > 700px) and (orientation: landscape)", viewport),
    "(max-width: 0px) and (min-width: 0px) and (min-width: 0px)");
  assert.equal(helpers.desktopMedia("print and (max-width: 40em)", viewport), "print and (max-width: 40em)");
});

test("narrow dock keeps the step pips clear of the right-aligned arrows", () => {
  const narrow = source.slice(source.indexOf("@media (max-width: 640px) {\n    body:not(.kiosk) .cr-toolbar.separate") || source.indexOf("@media (max-width: 640px) {\n    body:not(.kiosk) .toolbar.separate"));
  const block = narrow.slice(0, narrow.indexOf("/* --- slide search"));
  assert.match(block, /\.arrows \{ transform: translateX\(/);
  assert.match(block, /\.stp \{ left: calc\(12px \+ var\(--sl\)\); bottom: calc\(66px \+ var\(--sb\)\); transform: none; \}/);
});

test("settlement waits for resources and two quiet frames, emitting one snapshot", async () => {
  let busy = true;
  const emitted = [];
  const current = { index: 0, id: "first", steps: [0, 2] };
  const settler = helpers.createSettler(() => ({ ...current }), () => busy, s => emitted.push(s));
  const waiting = settler.whenSettled({ timeout: 1000 });
  settler.frame();
  assert.equal(settler.state().settled, false);
  busy = false;
  settler.frame();
  assert.equal(settler.state().settled, false);
  settler.frame();
  const result = await waiting;
  assert.equal(result.settled, true);
  assert.deepEqual(result.steps, [0, 2]);
  settler.frame();
  assert.equal(emitted.length, 1);
  assert.deepEqual(await settler.whenSettled(), result);
  current.steps = [1, 2];
  assert.equal(settler.state().settled, false, "direct step changes cannot return a stale settled state");
  settler.frame();
  settler.frame();
  assert.equal(emitted.length, 2);
  assert.ok(emitted[1].revision > result.revision);
});

test("controller.go resolves stable ids, keeps clamped numeric navigation and rejects invalid targets", () => {
  const { slideTarget } = helpers;
  const slides = [{ id: "title" }, { id: "four-offline-apps" }, { id: "finale" }];
  assert.equal(slideTarget(slides, "four-offline-apps"), 1);
  assert.equal(slideTarget(slides, "#finale"), 2);
  assert.deepEqual([0, 2, -5, 99, Infinity].map(n => slideTarget(slides, n)), [0, 2, 0, 2, 2]);
  assert.throws(() => slideTarget(slides, "missing"), /unknown slide id "missing".*deck\(\)\.list\(\)/);
  assert.throws(() => slideTarget(slides, "#"), /unknown slide id ""/);
  for (const bad of [NaN, 1.5, undefined, null, {}]) assert.throws(() => slideTarget(slides, bad), TypeError);
  assert.match(source, /go: \(target, options\) => go\(slideTarget\(slides, target\), options\)/);
});

test("diagnose() results stay actionable when JSON-serialized, with and without ?diagnose", () => {
  const ctx = vm.createContext({ location: { href: "http://127.0.0.1/deck/" } });
  ctx.window = ctx;
  vm.runInContext(readFileSync(new URL("./diagnose.js", import.meta.url), "utf8"), ctx);
  for (const enabled of [false, true]) {
    const api = ctx.CracktroDiagnose.attach({ controller: {}, stage: {}, enabled, errors: [] });
    const json = JSON.parse(JSON.stringify(api));
    assert.equal(json.version, 1);
    assert.equal(json.instrumented, enabled);
    assert.deepEqual(json.methods.sort(), Object.keys(api).filter(k => typeof api[k] === "function").sort());
    assert.match(json.hint, /diagnose\(\)\)\.scan/);
    assert.equal(/\?diagnose/.test(json.hint), !enabled);
  }
});

test("navigation invalidates settlement immediately and pending callers see the new slide", async () => {
  let index = 0;
  const settler = helpers.createSettler(() => ({ index, id: String(index), steps: null }), () => false, () => {});
  settler.frame();
  settler.frame();
  settler.invalidate();
  index++;
  const pending = settler.whenSettled();
  assert.equal(settler.state().settled, false);
  settler.frame();
  settler.frame();
  assert.equal((await pending).id, "1");
});

test("settled frame loop does not repeatedly scan animations or images", async () => {
  let calls = 0, busy = false;
  const settler = helpers.createSettler(() => ({ index: 0, id: "a", steps: null }), () => { calls++; return busy; }, () => {});
  settler.frame();
  settler.frame();
  const before = calls;
  for (let i = 0; i < 120; i++) settler.frame();
  assert.equal(calls, before);
  busy = true;
  const waiting = settler.whenSettled();
  settler.frame();
  busy = false;
  settler.frame();
  settler.frame();
  assert.equal((await waiting).settled, true);
});

test("settlement timeout is bounded and does not prevent later callers", async () => {
  let busy = true;
  const settler = helpers.createSettler(() => ({ index: 0, id: "a", steps: null }), () => busy, () => {});
  await assert.rejects(settler.whenSettled({ timeout: 5 }), /did not settle/);
  await assert.rejects(settler.whenSettled({ timeout: 0 }), /must be positive/);
  busy = false;
  const later = settler.whenSettled();
  settler.frame();
  settler.frame();
  assert.equal((await later).settled, true);
});

test("AwIconName matches every runtime icon exactly and icon APIs use it", () => {
  const iconsSource = source.slice(source.indexOf("  const AW_ICONS"), source.indexOf("  const AW_GRID"));
  const names = [...iconsSource.matchAll(/^    (\w+):/gm)].map(m => m[1]).sort();
  const union = types.match(/type AwIconName =([\s\S]*?);/)[1];
  const declared = [...union.matchAll(/"([^"]+)"/g)].map(m => m[1]).sort();
  assert.equal(names.length, 28);
  assert.deepEqual(declared, names);
  const runtimeIcons = new Function(`${iconsSource}\nreturn AW_ICONS;`)();
  const exportedIcons = new Function("AW_ICONS", `return ${source.match(/^    icons: (.*),$/m)[1]};`)(runtimeIcons);
  assert.deepEqual(Object.keys(exportedIcons).sort(), declared);
  assert.ok(Object.isFrozen(exportedIcons));
  for (const name of names) {
    assert.deepEqual(exportedIcons[name], runtimeIcons[name]);
    assert.notEqual(exportedIcons[name], runtimeIcons[name]);
    assert.ok(Object.isFrozen(exportedIcons[name]));
  }
  assert.match(types, /icon\(name: AwIconName,/);
  assert.match(types, /iconSvg\(name: AwIconName,/);
  const paths = source.slice(source.indexOf("  const awPaths ="), source.indexOf("  const awIcon ="));
  const awPaths = new Function("AW_ICONS", "path", `${paths}\nreturn awPaths;`)({ repo: ["M0 0"] }, d => ({ d }));
  assert.deepEqual(awPaths("repo"), [{ d: "M0 0" }]);
  for (const name of ["not-an-icon", "constructor", "toString"]) assert.throws(() => awPaths(name), /unknown icon/);
});

test("a tour's fixed engine overrides pickEngine in workflow and random modes", () => {
  const policy = source.slice(source.indexOf("  /** @type {CracktroDeck.EnginesMode | \"\"} */"), source.indexOf("  const awGrid ="));
  const make = mode =>
    new Function("document", "AW_ENGINES", `${policy}\nreturn { awPickEngine, fix: e => { awTourEngine = e; } };`)(
      { querySelector: () => ({ getAttribute: () => mode }) },
      ["codex", "claude", "copilot", "pi", "agy"]
    );
  for (const mode of ["workflow", "random"]) {
    const free = make(mode).awPickEngine(),
      fixed = make(mode);
    fixed.fix("claude");
    const pick = fixed.awPickEngine();
    assert.deepEqual([pick("codex"), pick(), pick("pi")], ["claude", "claude", "claude"]);
    // the sequence still advances, so clearing the tour engine resumes the same draws as an unfixed deck
    fixed.fix("");
    const expected = [free("codex"), free(), free("pi"), free("agy")];
    assert.equal(pick("agy"), expected[3]);
  }
});

test("slide modules register once in load order and build with the deck kit", () => {
  const { slide, buildModules, MODULES } = new Function("DIAGNOSE", `${source.slice(source.indexOf("  // ---------- slide modules"), source.indexOf("  // ---------- create"))}
return { slide, buildModules, MODULES };`)(false);
  assert.throws(() => slide({ build() {} }), /id is required/);
  assert.throws(() => slide({ id: "a" }), /#a needs build/);
  slide({ id: "a", css: ".a{}", build: ({ h, mark }) => ({ group: "g", el: h(mark) }) });
  slide({ id: "b", build: () => ({ id: "b", group: "g", el: {} }) });
  assert.throws(() => slide({ id: "a", build() {} }), /#a is registered twice/);
  const built = buildModules(MODULES, { h: x => `<${x}>`, mark: "a" });
  assert.deepEqual(built.map(s => [s.id, s.el]), [["a", "<a>"], ["b", {}]]);
  assert.throws(() => buildModules([{ id: "c", build: () => ({ id: "d", el: {} }) }], {}), /#c build\(\) returned #d/);
  assert.throws(() => buildModules([{ id: "e", build: () => ({}) }], {}), /#e build\(\) must return a slide/);
});

test("load hands fetched content to the deck's parser and creates the deck from its result", async () => {
  const section = source.slice(source.indexOf("  // ---------- slide modules"), source.indexOf("  // ---------- create"));
  const events = [], created = [], warned = [];
  const files = { "a.md": "# A", "b.json": '{"n":2}' };
  const env = {
    DIAGNOSE: false,
    location: { protocol: "https:" },
    console: { warn: m => warned.push(m) },
    CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } },
    window: { dispatchEvent: e => events.push(e) },
    fetch: async url => {
      if (url === "down") throw new Error("offline");
      return { ok: url in files, status: 404, text: async () => files[url], json: async () => JSON.parse(files[url]) };
    },
    create: c => (created.push(c), { config: c }),
  };
  const { load, slide, MODULES } = new Function(...Object.keys(env), `${section}\nreturn { load, slide, MODULES };`)(...Object.values(env));
  // the parser owns the format: the engine passes the raw text and the registered module ids
  slide({ id: "x", build: () => ({}) });
  slide({ id: "y", build: () => ({}) });
  slide({ id: "z", build: () => ({}) });
  const seen = [];
  await load({ content: "a.md", width: 800, parse: (text, ctx) => (seen.push([text, ctx.modules]), { order: ["z", "x"], css: "c" }) });
  assert.deepEqual(seen, [["# A", ["x", "y", "z"]]]);
  assert.deepEqual(created.at(-1), { width: 800, css: "c" });
  assert.deepEqual(MODULES.map(m => m.id), ["z", "x"]);
  assert.match(warned[0], /leaves out .*#y/);
  // lists of URLs, json, async parsers, factories and content functions
  const factory = () => [];
  await load({ content: ["b.json", "b.json"], as: "json", parse: async v => (assert.deepEqual(v, [{ n: 2 }, { n: 2 }]), factory) });
  assert.equal(created.at(-1).slides, factory);
  await load({ content: async () => 42, parse: v => (assert.equal(v, 42), undefined), height: 5 });
  assert.deepEqual(created.at(-1), { height: 5 });
  // every failure rejects and is reported as cracktro:error
  await assert.rejects(load({ content: "a.md" }), /parse\(content, context\) is required/);
  await assert.rejects(load({ content: "a.md", as: "xml", parse() {} }), /as must be one of/);
  await assert.rejects(load({ content: "nope.md", parse() {} }), /nope\.md returned HTTP 404/);
  await assert.rejects(load({ content: "a.md", parse: () => ({ order: ["x", "q"] }) }), /unregistered slide module\(s\) #q/);
  await assert.rejects(load({ content: "a.md", parse: () => "slides" }), /must return slides, a config object or nothing/);
  env.location.protocol = "file:";
  await assert.rejects(load({ content: "down", parse() {} }), /could not fetch down \(a page opened from file:\/\/ cannot fetch; serve the deck over HTTP\): offline/);
  assert.equal(events.length, 6);
  assert.ok(events.every(e => e.type === "cracktro:error" && e.detail.error instanceof Error));
});

test("runtime diagnostics stay a no-op until requested, then lazy-load debug.js and replay queued messages", () => {
  const section = source.slice(source.indexOf("  // ---------- diagnostics ----------"), source.indexOf("  // ---------- helpers ----------"));
  const boot = (search, storage = {}) => {
    const window = {}, scripts = [];
    const document = { createElement: () => ({}), head: { append: s => scripts.push(s) } };
    const localStorage = { getItem: k => storage[k] ?? null };
    const debugLog = new Function("window", "document", "location", "localStorage", "RUNTIME_SRC", `${section} return debugLog;`)(window, document, { search, href: "https://x.test/deck/" }, localStorage, "https://x.test/deck/runtime.js");
    return { window, scripts, debugLog };
  };
  const off = boot("");
  const a = off.debugLog("cracktro:a");
  assert.equal(a.enabled, false);
  assert.equal(a, off.debugLog("cracktro:b"));
  a("ignored");
  assert.equal(off.scripts.length, 0);

  const on = boot("?debug=cracktro:*");
  const nav = on.debugLog("cracktro:nav");
  nav("go %d", 1);
  on.debugLog("cracktro:pdf")("load");
  assert.equal(on.scripts.length, 1);
  assert.equal(on.scripts[0].src, "https://x.test/deck/debug.js");
  const seen = [];
  on.window.CracktroDebug = ns => (...args) => seen.push([ns, ...args]);
  on.scripts[0].onload();
  nav("go %d", 2);
  assert.deepEqual(seen, [["cracktro:nav", "go %d", 1], ["cracktro:pdf", "load"], ["cracktro:nav", "go %d", 2]]);
  assert.equal(boot("", { debug: "cracktro:*" }).debugLog("x").enabled, true);
});

test("slide parts build key caps, a heading and a card, omitting empty optional parts", () => {
  const h = (tag, attrs, ...kids) => ({ tag, class: attrs.class, kids: kids.flat(Infinity).filter(k => k != null) });
  const { kbd, keys, head, card } = new Function("h", `${source.slice(source.indexOf("  // Slide parts:"), source.indexOf("  /** @param {HTMLElement} el @param {number} [n]"))} return { kbd, keys, head, card };`)(h);
  assert.deepEqual(kbd("G"), { tag: "kbd", class: "cr-kbd", kids: ["G"] });
  assert.deepEqual(keys("Ctrl", ["Shift", "P"]).kids.map(k => k.kids[0]), ["Ctrl", "Shift", "P"]);
  assert.deepEqual(head("Kicker", ["A ", "title"], "Lede").kids.map(k => [k.tag, k.class]), [["div", "kicker"], ["h2", undefined], ["p", "cr-lede"]]);
  assert.deepEqual(head("", "Title").kids.map(k => k.tag), ["h2"]);
  const c = card("Label", "Title", "body");
  assert.equal(c.class, "cr-card");
  assert.deepEqual(c.kids.map(k => k.class ?? k.tag ?? k), ["cr-card-label", "h3", "body"]);
  assert.deepEqual(card(null, null, "only").kids, ["only"]);
  assert.match(source, /:where\(\.cr-card\) \{/);
});

const ansiKit = new Function("h", `${source.slice(source.indexOf("  // ANSI highlighting:"), source.indexOf("  // Slide parts:"))} return { ansi, ansiParse, ansiRuns, ansiStrip };`)(
  (tag, attrs, ...kids) => ({ tag, attrs, kids: kids.flat(Infinity).filter(k => k != null) })
);

test("ansi parses SGR colours and styles into runs that carry across lines and drops other escapes", () => {
  const { ansiParse, ansiStrip } = ansiKit;
  const E = "\x1b";
  assert.deepEqual(ansiParse(`${E}[1;34mconst${E}[22m x = ${E}[38;5;208m1${E}[0m;${E}[2K`), [
    [{ text: "const", bold: true, fg: 4 }, { text: " x = ", fg: 4 }, { text: "1", fg: "#ff8700" }, { text: ";" }],
  ]);
  assert.deepEqual(ansiParse([`${E}[3;92m// a`, `b${E}[23;39m c`, ""]), [[{ text: "// a", italic: true, fg: 10 }], [{ text: "b", italic: true, fg: 10 }, { text: " c" }], []]);
  assert.deepEqual(ansiParse(`${E}[48;2;1;2;3;7mx${E}[49;27;38;5;244my${E}]0;title${E}\\z`), [[{ text: "x", bg: "#010203", inverse: true }, { text: "yz", fg: "#808080" }]]);
  assert.deepEqual(ansiParse(`${E}[31ma${E}[mb`), [[{ text: "a", fg: 1 }, { text: "b" }]]);
  assert.equal(ansiStrip(`${E}[1;31mif${E}[0m (ok) ${E}[2Kgo`), "if (ok) go");
});

test("ansi renders styled spans via CSS variables, numbers and marks lines, and validates its options", () => {
  const { ansi, ansiRuns } = ansiKit;
  assert.deepEqual(ansiRuns([{ text: "k", fg: 1, bold: true }, { text: "-" }, { text: "v", fg: "#123456", inverse: true }]), [
    { tag: "span", attrs: { class: "cr-ansi-fg cr-ansi-b", "--f": "var(--cr-ansi-1)" }, kids: ["k"] },
    "-",
    { tag: "span", attrs: { class: "cr-ansi-fg cr-ansi-bg", "--f": "var(--cr-ansi-bgd)", "--b": "#123456" }, kids: ["v"] },
  ]);
  const pre = ansi("\x1b[32mok\x1b[0m\n\nend", { first: 10, mark: [12], label: "a.js" });
  assert.equal(pre.attrs.class, "cr-ansi cr-ansi-num");
  assert.equal(pre.attrs["aria-label"], "a.js");
  assert.deepEqual(pre.kids.map(l => [l.tag, l.attrs["data-line"], l.kids[0].kids[0]]), [["span", 10, "10"], ["span", 11, "11"], ["mark", 12, "12"]]);
  assert.equal(pre.kids[1].kids[1], " ");
  assert.equal(ansi("plain").kids[0].kids[0], "plain");
  assert.throws(() => ansi(3), /src must be a string/);
  assert.throws(() => ansi("x", { first: 0 }), /first must be/);
  assert.throws(() => ansi("x", { mark: [2] }), /mark lines must lie in 1-1/);
  assert.match(source, /:where\(\.cr-ansi-fg\) \{ color: var\(--f\); \}/);
  // the panel stays dark in light bands, so auto-light light-dark() rewrites of inline colours keep their dark value
  assert.match(source, /:where\(\.cr-ansi\) \{ color-scheme: dark;/);
  assert.match(source, /window\.CracktroDeck = \{[^}]*\bansi,/);
});

const mathParse = new Function(`${source.slice(source.indexOf("  // Math: math(src)"), source.indexOf("  const mathNode"))} return mathParse;`)();
const mathLines = new Function(`${source.slice(source.indexOf("  const mathLines ="), source.indexOf("  // Explanations use"))} return mathLines;`)();
const explanationNodes = new Function("chromeElement", "mathLines", "mathParse", "math", `${source.slice(source.indexOf("  const evidenceText ="), source.indexOf("  /** @param {CracktroDeck.Explain} cfg"))} return { evidenceText, explainSteps, explainStepNodes };`)(
  (tag, attrs, ...children) => ({ tag, attrs, children: children.flat(Infinity).filter(child => child != null) }),
  mathLines,
  mathParse,
  (src, { display }) => ({ tag: "math", src, display })
);
const { evidenceText, explainSteps, explainStepNodes } = explanationNodes;

test("evidence explanations render backtick-delimited variable names as safe inline code", () => {
  assert.deepEqual(evidenceText("Use `arrivalRate` against `serviceRate`."), [
    "Use ",
    { tag: "code", attrs: { class: "evd-inline-code" }, children: ["arrivalRate"] },
    " against ",
    { tag: "code", attrs: { class: "evd-inline-code" }, children: ["serviceRate"] },
    ".",
  ]);
  assert.deepEqual(evidenceText("Show `<script>` safely."), [
    "Show ",
    { tag: "code", attrs: { class: "evd-inline-code" }, children: ["<script>"] },
    " safely.",
  ]);
  assert.deepEqual(evidenceText("An unmatched ` stays literal."), ["An unmatched ` stays literal."]);
});

test("math explanation steps validate formulas and preserve paragraph order without a list", () => {
  const steps = [
    { text: "Result: capacity is above arrivals.", math: "totalFixRate > arrivalRate" },
    { text: "Use the current agent count." },
    { text: "Calculate total capacity.", math: ["totalFixRate = agentCount * serviceRate", "totalFixRate = 4 * 1.25"] },
  ];
  assert.deepEqual(explainSteps(steps), steps);
  assert.deepEqual(explainSteps(() => steps), steps);
  assert.throws(() => explainSteps([]), /non-empty array/);
  assert.throws(() => explainSteps([{ text: "No formula here." }]), /at least one formula/);
  assert.throws(() => explainSteps([{ math: "x = 1" }]), /every step needs explanatory text/);
  assert.throws(() => explainSteps([{ text: "Broken formula.", math: "x / / y" }]), /CracktroDeck\.math/);

  const rendered = explainStepNodes(steps);
  assert.equal(rendered.tag, "div");
  assert.deepEqual(rendered.children.map(step => [step.tag, step.children[0].tag]), [["div", "p"], ["div", "p"], ["div", "p"]]);
  assert.deepEqual(rendered.children.map(step => step.children[0].children[0] ?? step.children[0]), [
    "Result: capacity is above arrivals.",
    "Use the current agent count.",
    "Calculate total capacity.",
  ]);
  assert.deepEqual(rendered.children.map(step => step.children[1]?.children.map(formula => formula.src) ?? []), [
    ["totalFixRate > arrivalRate"],
    [],
    ["totalFixRate = agentCount * serviceRate", "totalFixRate = 4 * 1.25"],
  ]);
});

test("math formulas parse to MathML trees with fractions, scripts, limits and glyphs", () => {
  assert.deepEqual(mathParse("rho = lambda/(c * mu)"), ["mrow", ["mi", "ρ"], ["mo", "="], ["mfrac", ["mi", "λ"], ["mrow", ["mi", "c"], ["mo", "⋅"], ["mi", "μ"]]]]);
  assert.deepEqual(mathParse("W_q^\"sim\" = (sum_(i=1)^n w_i)/n"), ["mrow",
    ["msubsup", ["mi", "W"], ["mi", "q"], ["mtext", "sim"]], ["mo", "="],
    ["mfrac", ["mrow", ["munderover", ["mo", "∑"], ["mrow", ["mi", "i"], ["mo", "="], ["mn", "1"]], ["mi", "n"]], ["msub", ["mi", "w"], ["mi", "i"]]], ["mi", "n"]]]);
  assert.deepEqual(mathParse("3 <= f(x) -> oo"), ["mrow", ["mn", "3"], ["mo", "≤"], ["mi", "f"], ["mrow", ["mo", "("], ["mi", "x"], ["mo", ")"]], ["mo", "→"], ["mi", "∞"]]);
  assert.deepEqual(mathParse("sqrt(a - 1.5)"), ["msqrt", ["mrow", ["mi", "a"], ["mo", "−"], ["mn", "1.5"]]]);
  for (const bad of ["(a", "a)", "x_", "", "a / / b"]) assert.throws(() => mathParse(bad), /CracktroDeck\.math/, bad);
});

const flock = new Function(`${source.slice(source.indexOf("  // mulberry32"), source.indexOf("  // Community grid fit:"))} return awFlock;`)();

test("aw.flock lands every agent on its target, deterministically and without a DOM", () => {
  const run = seed => {
    const targets = Array.from({ length: 60 }, (_, i) => ({ x: 100 + (i % 12) * 40, y: 100 + Math.floor(i / 12) * 40, at: i * 10 }));
    const seats = [];
    const f = flock({ targets, width: 800, height: 400, separation: 40, seed, onSeat: b => seats.push(b.i) });
    assert.equal(f.done, true);
    f.reset();
    assert.equal(f.seated, 0);
    assert.ok(f.boids.every(b => b.x < 0 || b.x > 800 || b.y > 400));
    for (let t = 0; !f.tick(t) && t < 20000; t += 1000 / 60);
    assert.equal(f.seated, 60);
    for (const b of f.boids) assert.deepEqual([b.x, b.y], [b.tx, b.ty]);
    return seats.join();
  };
  assert.equal(run(3), run(3));
  const f = flock({ targets: [{ x: 10, y: 10 }, { x: 50, y: 10 }], width: 100, height: 100 });
  f.reset();
  f.tick(0);
  assert.equal(f.tick(5000), true);
});

const communityFit = new Function(`${source.slice(source.indexOf("  // Community grid fit:"), source.indexOf("  // Community (`aw.crew`"))} return awCommunityFit;`)();

test("community wall grows avatars to fit, then keeps the minimum size and overlaps", () => {
  const base = { width: 1600, height: 560, head: 52, gap: 28, min: 40, max: 96 };
  const few = communityFit({ ...base, counts: [5, 3] });
  assert.equal(few.size, 96 - 1);
  assert.equal(few.overlap, false);
  assert.ok(few.step > few.size);
  const many = communityFit({ ...base, counts: [197, 252] });
  assert.equal(many.size, 40);
  assert.equal(many.overlap, true);
  assert.ok(many.step < 40);
  const rows = [197, 252].map(n => Math.ceil(n / many.cols));
  const used = rows.reduce((a, r) => a + base.head + (r - 1) * many.step + many.size, 0) + base.gap;
  assert.ok(used <= base.height, `wall of ${used}px overflows ${base.height}px`);
  assert.ok(communityFit({ ...base, counts: [2000] }).step < many.step);
});

test("aw.who accepts legacy GitHub logins with trailing hyphens but rejects URL characters", () => {
  const login = new RegExp(source.match(/const AW_LOGIN = \/(.+)\/;/)[1]);
  for (const ok of ["Artur-", "mona", "a--b", "x1"]) assert.ok(login.test(ok), ok);
  for (const bad of ["-mona", "mona/x", "a?b", "", "a".repeat(40)]) assert.ok(!login.test(bad), bad);
});

const stepper = new Function(`${source.slice(source.indexOf("  const reveal ="), source.indexOf("  // Show evidence:"))} return stepper;`)();

test("reveal.still and stepper manage instant still frames, step metadata, and describe hooks", () => {
  const classes = new Set();
  const el = {
    ...revealFixture(["0", "1", "2"], ["2"], {}),
    classList: { toggle(name, on) { on ? classes.add(name) : classes.delete(name); } },
  };
  const metas = [];
  const r = reveal(el, 2, {
    stillClass: "still",
    describe: ["First beat", "Second beat"],
    onStep: (step, total, meta) => metas.push([step, total, meta.direction, meta.instant]),
  });
  assert.equal(r.describe(1, 2, 1), "First beat");
  assert.equal(r.describe(2, 2, 1), "Second beat");
  assert.equal(classes.has("cr-still"), false);
  r.still();
  assert.deepEqual(r.steps(), [2, 2]);
  assert.equal(el.dataset.step, "2");
  assert.equal(classes.has("cr-still"), true);
  assert.equal(classes.has("still"), true);
  r.enter(1);
  assert.equal(classes.has("cr-still"), false);
  assert.equal(classes.has("still"), false);
  assert.deepEqual(metas, [
    [0, 2, 1, false],
    [2, 2, 1, true],
    [0, 2, 1, false],
  ]);

  const sClasses = new Set();
  const sEl = { dataset: {}, classList: { toggle(name, on) { on ? sClasses.add(name) : sClasses.delete(name); } } };
  const sSeen = [];
  const st = stepper(3, {
    el: sEl,
    onStep: (step, total, meta) => sSeen.push([step, total, meta.direction, meta.instant]),
  });
  assert.equal("describe" in st, false);
  assert.equal(st.current(), 0);
  assert.equal(st.onNext(), true);
  assert.equal(st.current(), 1);
  st.enter(-1);
  assert.deepEqual(st.steps(), [3, 3]);
  assert.equal(st.onPrev(), true);
  assert.equal(st.current(), 2);
  st.still();
  assert.equal(sClasses.has("cr-still"), true);
  assert.equal(sEl.dataset.step, "3");
  st.reset();
  assert.equal(sClasses.has("cr-still"), false);
  assert.deepEqual(sSeen, [
    [0, 3, 1, false],
    [1, 3, 1, false],
    [3, 3, -1, false],
    [2, 3, -1, false],
    [3, 3, 1, true],
    [0, 3, 1, false],
  ]);
  assert.throws(() => stepper(-1), /step count/);
  assert.throws(() => stepper(1, { describe: [123] }), /describe must be/);
  assert.throws(() => stepper(1, { stillClass: "a b" }), /stillClass/);
});

const compare = new Function("stepper", "h", `${source.slice(source.indexOf("  const compare ="), source.indexOf("  // Show evidence:"))} return compare;`)(stepper, (tag, attrs = {}, ...children) => {
  const classes = new Set(String(attrs.class ?? "").split(/\s+/).filter(Boolean));
  return {
    tag,
    attrs: { ...attrs },
    children: children.flat(Infinity).filter(child => child != null),
    dataset: {},
    classList: { toggle(name, on) { on ? classes.add(name) : classes.delete(name); } },
    classes,
    setAttribute(name, value) { this.attrs[name] = String(value); },
    removeAttribute(name) { delete this.attrs[name]; },
    append(...items) { this.children.push(...items.flat(Infinity).filter(item => item != null)); },
  };
});

test("compare keeps every side visible, advances focus, and leaves trailing beats to the deck", () => {
  const target = { children: [], append(...items) { this.children.push(...items); } };
  const seen = [];
  const comparison = compare(target, {
    sides: [
      { id: "before", label: "Before", summary: "The original behavior.", art: "Old art" },
      { id: "after", label: "After", summary: "The improved behavior.", art: "New art" },
    ],
    extra: ["Measured result from the deck."],
    onStep: (step, total, meta) => seen.push([step, total, meta.instant]),
  });
  const [group] = target.children;
  const [before, after] = group.children;
  assert.deepEqual(comparison.steps(), [0, 2]);
  assert.equal(group.attrs["aria-label"], "Before: The original behavior.");
  assert.equal(before.attrs["aria-current"], "step");
  assert.equal(after.attrs["aria-current"], undefined);
  assert.equal(comparison.describe(0, 2, 1), "Before: The original behavior.");

  assert.equal(comparison.onNext(), true);
  assert.equal(before.attrs["aria-current"], undefined);
  assert.equal(after.attrs["aria-current"], "step");
  assert.equal(group.attrs["aria-label"], "After: The improved behavior.");
  assert.equal(comparison.onNext(), true);
  assert.equal(group.attrs["aria-label"], "Measured result from the deck.");
  assert.equal(after.attrs["aria-current"], "step");
  assert.equal(group.children.length, 2);

  comparison.still();
  assert.equal(group.classes.has("cr-still"), true);
  assert.equal(group.attrs["aria-label"], "Measured result from the deck.");
  assert.deepEqual(seen, [[0, 2, false], [1, 2, false], [2, 2, false], [2, 2, true]]);
  comparison.enter();
  assert.deepEqual(comparison.steps(), [0, 2]);
  assert.equal(group.classes.has("cr-still"), false);
});

test("compare rejects invalid sides and options without appending partial markup", () => {
  const target = { children: [], append(...items) { this.children.push(...items); } };
  const side = { id: "before", label: "Before", summary: "A summary.", art: "Art" };
  assert.throws(() => compare(target, { sides: [side] }), /2 to 4 entries/);
  assert.throws(() => compare(target, { sides: [side, { ...side }] }), /unique nonempty id/);
  assert.throws(() => compare(target, { sides: [side, { ...side, id: "after", summary: "" }] }), /label, art, and summary/);
  assert.throws(() => compare(target, { sides: [side, { ...side, id: "after" }], layout: "diagonal" }), /layout/);
  assert.equal(target.children.length, 0);
});

test("scoped slide modules isolate selectors, keyframes, and per-slide SVG defs IDs", () => {
  const { slide, buildModules, moduleCss, MODULES } = new Function("DIAGNOSE", `${source.slice(source.indexOf("  // ---------- slide modules"), source.indexOf("  // ---------- create"))}
return { slide, buildModules, moduleCss, MODULES };`)(false);
  const attrs = new Map();
  slide({
    id: "flow-a",
    scope: true,
    css: `
      /* comment with { braces } */
      :scope { display: grid; padding: 72px; }
      .card, body.light .card::before { color: #f0f6fc; }
      body.light { --card-bg: #fff; }
      @keyframes pulse { 50% { opacity: .4; } }
      .dot { animation: pulse 1.2s ease infinite; }
      @media (prefers-reduced-motion: reduce) { .dot { animation: none; } }
    `,
    build: ({ uid, url }) => ({
      group: "g",
      clip: uid("avatar"),
      ref: url("avatar"),
      el: { setAttribute: (k, v) => attrs.set(k, v) },
    }),
  });
  const [built] = buildModules(MODULES, {});
  assert.equal(attrs.get("data-slide-scope"), "flow-a");
  assert.equal(built.clip, "cr-flow-a-avatar");
  assert.equal(built.ref, "url(#cr-flow-a-avatar)");
  const css = moduleCss(MODULES[0]);
  assert.match(css, /\[data-slide-scope="flow-a"\] \{\s*display: grid; padding: 72px;\s*\}/);
  assert.match(css, /:is\(\.card\):where\(\[data-slide-scope="flow-a"\], \[data-slide-scope="flow-a"\] \*\), :is\(body\.light \.card\):where\(\[data-slide-scope="flow-a"\], \[data-slide-scope="flow-a"\] \*\)::before/);
  assert.match(css, /body\.light :where\(\[data-slide-scope="flow-a"\]\) \{\s*--card-bg: #fff;\s*\}/);
  assert.match(css, /@keyframes cr-flow-a-pulse/);
  assert.match(css, /animation: cr-flow-a-pulse 1\.2s ease infinite/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*:is\(\.dot\):where\(\[data-slide-scope="flow-a"\], \[data-slide-scope="flow-a"\] \*\) \{\s*animation: none;\s*\}\s*\}/);
});


test("mascot people rotate through Mona, Ducky and the RepoTown residents", () => {
  const avatars = source.slice(source.indexOf("  // People are only mascots"), source.indexOf("  const AW_ROLES"));
  const people = source.slice(source.indexOf("  // People policy:"), source.indexOf("  // An HTML face"));
  const document = { querySelector: () => null };
  const awWho = new Function("document", "AW_NAMES", "RUNTIME_SRC", `${avatars}${people} return awWho;`)(document, {}, "https://example.test/shared/runtime.js");
  const ids = ["mona", "ducky", "waypoint", "tusk", "pip", "patch", "beacon", "howl"];
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => awWho({}, i).mascot), [...ids, "mona"]);
  assert.deepEqual(awWho({ mascot: "tusk", login: "octocat" }), { kind: "mascot", mascot: "tusk", label: "Professor Tusk", sub: "", src: "https://example.test/shared/assets/avatars/tusk.jpg" });
  assert.throws(() => awWho({ mascot: "clover" }), /unknown mascot "clover"/);
  for (const id of ids) {
    assert.deepEqual(readFileSync(new URL(`./assets/avatars/${id}.jpg`, import.meta.url)), readFileSync(new URL(`./repotown/assets/avatars/${id}.jpg`, import.meta.url)), id);
  }
});

test("CracktroDeck.create warns when top-level soundtrack, sounds, or music keys are passed directly", () => {
  const warned = [];
  const warnMisplacedAudioConfig = new Function(
    "console",
    `${source.slice(source.indexOf("  function warnMisplacedAudioConfig("), source.indexOf("  function create(config"))} return warnMisplacedAudioConfig;`,
  )({ warn: msg => warned.push(msg) });

  warnMisplacedAudioConfig({ sound: false });
  assert.deepEqual(warned, []);

  warnMisplacedAudioConfig({ soundtrack: { bpm: 96 }, sounds: {} });
  assert.equal(warned.length, 1);
  assert.match(warned[0], /"soundtrack", "sounds" are ignored; pass sound: CracktroDeck\.synth/);

  warnMisplacedAudioConfig({ music: {} });
  assert.equal(warned.length, 2);
  assert.match(warned[1], /"music" is ignored/);
  assert.match(source, /function create\(config = \{\}\) \{\s*warnMisplacedAudioConfig\(config\);/);
});

test("handleKey helpers distinguish text-editing targets from non-text form controls", () => {
  const snippet = source.slice(source.indexOf("  const NON_TEXT_INPUT"), source.indexOf("  function warnMisplacedAudioConfig("));
  const { isTextTarget, controlOwnsKey } = new Function(`${snippet} return { isTextTarget, controlOwnsKey };`)();
  const make = (tag, { type = "", editable } = {}) => ({
    isContentEditable: editable,
    closest(selector) {
      if (selector === tag) return this;
      if (selector.includes("contenteditable") && editable) return this;
      return null;
    },
    type,
  });

  for (const type of ["", "text", "search", "email", "url", "tel", "password", "number", "date"]) {
    assert.equal(isTextTarget(make("input", { type })), true, `input[type=${type || "(default)"}] is a text target`);
  }
  assert.equal(isTextTarget(make("textarea")), true);
  assert.equal(isTextTarget(make("div", { editable: true })), true);
  assert.equal(isTextTarget(make("div", { editable: false })), false);

  for (const type of ["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image"]) {
    assert.equal(isTextTarget(make("input", { type })), false, `input[type=${type}] is not a text target`);
  }
  assert.equal(isTextTarget(make("select")), false);
  assert.equal(isTextTarget(make("button")), false);

  const range = make("input", { type: "range" });
  assert.equal(controlOwnsKey(range, "ArrowRight"), true);
  assert.equal(controlOwnsKey(range, "ArrowLeft"), true);
  assert.equal(controlOwnsKey(range, "Home"), true);
  assert.equal(controlOwnsKey(range, "Escape"), false);

  const select = make("select");
  assert.equal(controlOwnsKey(select, "ArrowDown"), true);
  assert.equal(controlOwnsKey(select, "ArrowUp"), true);
  assert.equal(controlOwnsKey(select, "ArrowRight"), false);
  assert.equal(controlOwnsKey(select, "ArrowLeft"), false);

  const checkbox = make("input", { type: "checkbox" });
  assert.equal(controlOwnsKey(checkbox, "ArrowRight"), false);
  const radio = make("input", { type: "radio" });
  assert.equal(controlOwnsKey(radio, "ArrowRight"), true);
});


