import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFile, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { lintDeck, lintDeckTests, parseSlides, runLint } from "./index.js";
import { renderCaptions, renderReading, splitSlidesFile } from "./slides.js";

const HERE = dirname(fileURLToPath(import.meta.url));
// --permission children must not inherit host preloads (for example a sandbox TLS trust hook) they cannot read
const { NODE_OPTIONS: _hostNodeOptions, ...PERMISSION_ENV } = process.env;
const SKILL_DIR = join(HERE, "..");

function makeWorkspace(t) {
  const root = join(HERE, "fixtures", `.lint-${randomUUID()}`);
  mkdirSync(root, { recursive: true });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (rel, body) => {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, body);
    return full;
  };
  return { root, write };
}

test("legacy data scripts are warned on while JSON-only sources are not", t => {
  const ws = makeWorkspace(t);
  for (const [file, global] of [
    ["captions.js", "CracktroCaptions"], ["reading.js", "CracktroReading"],
    ["images.js", "CracktroImages"], ["voice/index.js", "CracktroVoice"],
  ]) ws.write(`deck/${file}`, `window.${global} = {};\n`);
  const warnings = lintDeck(join(ws.root, "deck"), []).findings.filter(f => f.rule === "data/legacy-javascript");
  assert.equal(warnings.length, 4);
  assert.ok(warnings.every(f => f.severity === "warning" && /migration/.test(f.message)));
  for (const file of ["captions.js", "reading.js", "images.js", "voice/index.js"])
    rmSync(join(ws.root, "deck", file));
  ws.write("deck/captions.json", '{"scripts":{},"reading":{}}\n');
  assert.equal(lintDeck(join(ws.root, "deck"), []).findings.filter(f => f.rule === "data/legacy-javascript").length, 0);
});

test("lintDeck warns on 1- and 2-slide bands but exempts solo bands and the starter favicon", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `
const BANDS = {
  title: { title: "Title", solo: true, id: "title" },
  small: { title: "Small", id: "small-a" },
  two: { title: "Two", id: "two-a" },
};
CracktroDeck.create({ bands: BANDS });
CracktroDeck.slide({ id: "small-a", group: "small", build: () => ({ el: null }) });
CracktroDeck.slide({ id: "two-a", group: "two", build: () => ({ el: null }) });
CracktroDeck.slide({ id: "two-b", group: "two", build: () => ({ el: null }) });
`);
  copyFileSync(join(SKILL_DIR, "starter/favicon.svg"), join(ws.root, "deck/favicon.svg"));
  const slides = parseSlides(`### Title {#title}

#### Summary

Title.

#### Keywords

title

#### Captions

- Title.
- Continue.

### Small {#small-a}

#### Summary

Small.

#### Keywords

small

#### Captions

- Small.
- Continue.

### One Two {#two-a}

#### Summary

One.

#### Keywords

two

#### Captions

- One.
- Continue.

### One Three {#two-b}

#### Summary

Two.

#### Keywords

two

#### Captions

- Two.
- Continue.
`);
  const { findings } = lintDeck(join(ws.root, "deck"), slides);
  assert.ok(findings.some(f => f.rule === "deck/band-size" && /small has 1 slide/.test(f.message)));
  assert.ok(findings.some(f => f.rule === "deck/band-size" && /two has 2 slide/.test(f.message)));
  assert.doesNotMatch(findings.filter(f => f.rule === "deck/band-size").map(f => f.message).join("\n"), /band solo/);
  assert.ok(findings.some(f => f.rule === "deck/starter-favicon"));
  ws.write("deck/stories/deck.json", JSON.stringify({ bands: [
    { id: "small-a", arc: "Pose the question" }, { id: "two", arc: "Compare before and after" },
  ] }));
  const planned = lintDeck(join(ws.root, "deck"), slides);
  assert.ok(!planned.findings.some(f => f.rule === "deck/band-size"));
});

test("band-size lint exempts story-inventory and runtime-configured solo bands", t => {
  const ws = makeWorkspace(t);
  ws.write(".github/cracktro.md", `---
deck: deck
stories: stories
---
`);
  ws.write("deck/deck.js", `
const solo = { runtimeSolo: "Runtime solo" };
CracktroDeck.create({ solo });
CracktroDeck.slide({ id: "inventory-slide", group: "inventorySolo" });
CracktroDeck.slide({ id: "runtime-slide", group: "runtimeSolo" });
`);
  ws.write("stories/deck.json", JSON.stringify({
    thesis: "A test.",
    bands: [
      { id: "inventorySolo", solo: true, slides: ["inventory-slide"] },
      { id: "runtimeSolo", slides: ["runtime-slide"] },
    ],
  }));
  ws.write("deck/slides.md", `### Inventory solo {#inventory-slide}

#### Summary

Inventory band.

#### Keywords

inventory

#### Captions

- Inventory.
- Done.

### Runtime solo {#runtime-slide}

#### Summary

Runtime band.

#### Keywords

runtime

#### Captions

- Runtime.
- Done.
`);

  const findings = runLint({ root: ws.root }).findings.filter(f => f.rule === "deck/band-size");
  assert.deepEqual(findings, []);
});

test("starter variants and gallery demos are clean under strict animation lint", () => {
  const gallery = join(SKILL_DIR, "../../demos");
  const demos = readdirSync(gallery).map(name => join(gallery, name)).filter(dir => existsSync(join(dir, ".github/cracktro.md")));
  for (const deck of [join(SKILL_DIR, "starter"), join(SKILL_DIR, "starter/light"), join(SKILL_DIR, "starter/minimal"),
    ...demos]) {
    assert.deepEqual(lintDeck(deck, undefined, { animations: true }).findings.filter(f => f.rule !== "css/slide-canvas-theme"), []);
  }
});

test("reference and example decks keep one file per slide", () => {
  assert.deepEqual(lintDeck(join(SKILL_DIR, "brand-grid/reference")).findings, []);
  for (const rel of ["kinetic/examples", "room/examples", "room/examples/quiz"]) {
    const deckDir = join(SKILL_DIR, rel);
    const result = lintDeck(deckDir);
    assert.deepEqual(
      result.findings.filter(f => f.rule === "deck/one-file-per-slide"),
      [],
      `unexpected one-file-per-slide findings in ${rel}`,
    );
  }
});

test("lintDeck catches unsafe DOM sinks, dynamic code evaluation, and DOM stringification", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/index.html", `<!doctype html>
<html><body>
  <button onclick="go()">Bad</button>
  <script src="./runtime.js"></script>
  <script src="./deck/bad.js"></script>
  <script src="./deck.js"></script>
  <script>eval("1 + 1");</script>
</body></html>`);
  ws.write("deck/deck.js", `CracktroDeck.create({});`);
  ws.write("deck/deck/bad.js", `
CracktroDeck.slide({
  id: "bad",
  css: ".bad { color: #1f2328; }",
  build: ({ h, s, aw }) => {
    const el = h("section", { class: "slide bad" });
    el.innerHTML = "";
    el.innerHTML = "<b>no</b>";
    let m = "";
    m += aw.box(0, 0, 100, 50, {});
    const label = \`card: \${h("span", {}, "hi")} \${aw.esc("raw")}\`;
    setTimeout("tick()", 50);
    new Worker(URL.createObjectURL(new Blob(["self.onmessage = () => {}"], { type: "text/javascript" })));
    import(window.nextModule);
    return {
      id: "bad",
      group: "intro",
      notes: "What: One slide.\\nWhy: Checks safety.\\nWhen: Right now.",
      el,
    };
  },
});
`);
  const slides = parseSlides(`# Talk\n\n### Bad {#bad}\n\n#### Summary\n\nSafety check.\n\n#### Keywords\n\nsafety\n\n#### Captions\n\n- Checking.\n- Verified.\n`);
  const { findings } = lintDeck(join(ws.root, "deck"), slides);
  const rules = findings.map(f => f.rule);
  assert.ok(rules.includes("deck/no-unsafe-dom"));
  assert.equal(findings.filter(f => f.rule === "deck/no-unsafe-dom").length, 1, "el.innerHTML = '' clear remains allowed");
  assert.equal(findings.filter(f => f.rule === "deck/no-dom-stringification").length, 3, "catches += aw.box(), ${h()}, and aw.esc()");
  assert.ok(findings.filter(f => f.rule === "deck/no-eval").length >= 5, "catches onclick=, inline eval, string timer, Blob Worker, dynamic import");
});

test("lintDeck requires the Cracktro formatter for displayed numbers", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/index.html", `<!doctype html><html><body>
  <script src="./runtime.js"></script>
  <script src="./measurements.js"></script>
  <script src="./kit.js"></script>
  <script src="./deck.js"></script>
</body></html>`);
  copyFileSync(join(SKILL_DIR, "engine/measurements.js"), join(ws.root, "deck/measurements.js"));
  ws.write("deck/kit.js", `window.fmt = n => n.toLocaleString("en-US");`);
  ws.write("deck/deck.js", `CracktroDeck.create({});`);
  ws.write("deck/deck/nums.js", `
CracktroDeck.slide({
  id: "nums",
  css: ".nums { display: grid; }",
  build: ({ h }) => {
    const nf = new Intl.NumberFormat("en-US");
    const runs = 1234, rate = 2.5;
    const when = new Date(Date.UTC(2026, 0, 1)).toLocaleString("en-US", { timeZone: "UTC" });
    const ok = window.CracktroMeasurements.format({ value: rate, unit: "%", digits: 1 });
    return {
      id: "nums",
      group: "main",
      notes: "What: Numbers.\\nWhy: Formatting.\\nWhen: Now.",
      el: h("section", { class: "slide nums" }, \`\${nf.format(runs)} \${runs?.toLocaleString()} \${ok} \${when}\`),
    };
  },
});
`);
  const { findings } = lintDeck(join(ws.root, "deck"));
  const formatter = findings.filter(f => f.rule === "deck/use-cracktro-formatter");
  assert.deepEqual(formatter.map(f => [f.file.split(/[\\/]/).at(-1), f.line, f.severity]), [
    ["kit.js", 1, "error"],
    ["nums.js", 6, "error"],
    ["nums.js", 14, "error"],
  ], "flags Intl.NumberFormat and number toLocaleString(), not new Date().toLocaleString() or the engine's measurements.js");
  assert.match(formatter[0].message, /CracktroMeasurements\.format/);
});

test("lintDeck enforces stepped-slide contracts, managed timers, and unique SVG <defs> IDs across slides", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `CracktroDeck.create({});`);
  ws.write("deck/deck/s1.js", `
CracktroDeck.slide({
  id: "s1",
  css: ".s1 { display: grid; }",
  build: ({ h, s, aw }) => {
    let step = 0;
    setInterval(() => {}, 1000);
    aw.arrows("flow");
    const defs = s("defs", {}, s("marker", { id: "arrow-tip" }));
    return {
      id: "s1",
      group: "main",
      notes: "What: Step slide.\\nWhy: Show order.\\nWhen: Press next.",
      el: h("section", { class: "slide s1" }, defs),
      enter() { step = 0; },
      steps: () => [step, 2],
      onNext() { step++; return true; },
      onPrev() { step--; return true; },
    };
  },
});
`);
  ws.write("deck/deck/s2.js", `
CracktroDeck.slide({
  id: "s2",
  css: ".s2 { display: grid; }",
  build: ({ h, s, aw }) => {
    aw.arrows("flow");
    const defs = s("defs", {}, s("marker", { id: "arrow-tip" }), s("radialGradient", { id: "orb" }));
    return {
      id: "s2",
      group: "main",
      notes: "What: Second slide.\\nWhy: Collides defs.\\nWhen: Press next.",
      el: h("section", { class: "slide s2" }, defs),
      onNext: () => false,
    };
  },
});
`);
  const slides = parseSlides(`# Talk\n\n### One {#s1}\n\n#### Summary\n\nFirst.\n\n#### Keywords\n\na\n\n#### Captions\n\n- A1.\n- A2.\n\n### Two {#s2}\n\n#### Summary\n\nSecond.\n\n#### Keywords\n\nb\n\n#### Captions\n\n- B1.\n- B2.\n`);
  const { findings } = lintDeck(join(ws.root, "deck"), slides);
  assert.ok(findings.some(f => f.rule === "deck/no-unmanaged-timers" && f.slideId === "s1"));
  assert.ok(findings.some(f => f.rule === "deck/stepped-slide-contract" && f.severity === "warning" && f.slideId === "s1"));
  assert.ok(findings.some(f => f.rule === "deck/stepped-slide-contract" && f.severity === "error" && f.slideId === "s2"));
  assert.equal(findings.filter(f => f.rule === "deck/unique-dom-ids" && f.slideId === "s2").length, 2, "flags duplicate marker id and aw.arrows prefix");
  assert.ok(findings.some(f => f.rule === "css/no-3d-sphere-gradients" && f.slideId === "s2"));
});

test("lintDeck accepts an explicit zero-step slide and rejects a conflicting step count", t => {
  const ws = makeWorkspace(t);
  const slides = `### Playback {#playback}

#### Summary

The pulse fades on its own.

#### Keywords

playback

#### Captions

- Watch the pulse.
- It fades automatically.

#### Steps

none
`;
  ws.write("deck/slides.md", slides);
  const slideSource = hooks => `
CracktroDeck.slide({
  id: "playback",
  scope: true,
  build: ({ h, stepper }) => {
    const el = h("section", { class: "slide" });
    return { el, enter() { el.classList.remove("finished"); },
      tick() { el.classList.add("finished"); }, still() { el.classList.add("finished"); },
      ${hooks}
    };
  },
});
`;
  const deck = join(ws.root, "deck");
  ws.write("deck/deck/playback.js", slideSource(""));
  assert.deepEqual(lintDeck(deck).findings, []);
  const parsed = parseSlides(slides);
  const omitted = parseSlides(slides.split("#### Steps")[0]);
  assert.deepEqual(parsed[0].steps, []);
  assert.equal(renderCaptions(parsed), renderCaptions(omitted));
  assert.equal(renderReading(parsed), renderReading(omitted));
  assert.throws(() => parseSlides(`${slides}- A presenter step.\n`), /Steps for "Playback" must be/);

  ws.write("deck/deck/playback.js", slideSource("...stepper(2)"));
  const { findings } = lintDeck(deck);
  assert.deepEqual(findings.map(({ rule, slideId }) => [rule, slideId]), [
    ["slides/step-count-sync", "playback"],
  ]);
});

test("animation-clock catches independent clocks even alongside a graph and managed timers", t => {
  const ws = makeWorkspace(t);
  ws.write("index.html", '<script src="./scene.js"></script>');
  ws.write("scene.js", `const id = requestAnimationFrame(draw); cancelAnimationFrame(id);
    const start = performance.now();`);
  ws.write("deck.js", 'const css = ".marker { transition: transform .4s; }";');
  ws.write("deck/mixed.js", `CracktroDeck.slide({
    id: "mixed", scope: true,
    css: \`.bar { animation: rise 1s; }
      .still .bar { animation: none; transition: opacity 0ms !important; }\`,
    build() {
      const id = setInterval(draw, 16); clearInterval(id);
      el.animate(keys, 500);
      return { el, graph, tick(ms, frame) { draw(ms, frame.values); } };
    }
  });`);
  ws.write("deck/legacy.js", `CracktroDeck.slide({ id: "legacy", build() {
    return { el, tick: time => draw(time) };
  }});`);
  const warnings = lintDeck(ws.root, [], { animations: true }).warnings.filter(f => f.rule === "deck/animation-clock");
  assert.deepEqual(warnings.map(f => [f.slideId, f.line]), [
    [undefined, 1], [undefined, 1], [undefined, 2], ["legacy", 2], ["mixed", 3], ["mixed", 6], ["mixed", 7], ["mixed", 8],
  ]);
  const cli = spawnSync(process.execPath, [join(HERE, "cli.mjs"), "--deck", ws.root, "--lint-animations", "--strict"], { encoding: "utf8" });
  assert.equal(cli.status, 1);
  assert.match(cli.stderr, /scene\.js:2: warning: \[deck\/animation-clock\] performance\.now/);
});

test("animation-clock accepts graph sampling, expression bindings and motion resets", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/sample.js", `CracktroDeck.slide({
    id: "sample", scope: true, graph: { signals: { angle: "t * 90" } },
    css: \`.arm { transform: rotate(calc(var(--angle) * 1deg)); transition: none; }\`,
    build() {
      // requestAnimationFrame(draw)
      const label = "performance.now()";
      return { el, tick(t, frame) { draw(frame.t); view.tick(t, frame); } };
    }
  });`);
  ws.write("deck/chart.js", `CracktroDeck.slide({ id: "chart", graph, build() {
    return { el, tick: (_, sample) => draw(sample.values["--x"]) };
  }});`);
  assert.deepEqual(lintDeck(ws.root, [], { animations: true }).findings.filter(f => f.rule === "deck/animation-clock"), []);
});

test("animation-clock distinguishes paused effects from mixed and resumed CSS clocks", t => {
  const ws = makeWorkspace(t);
  ws.write("deck.js", `const css = \`
    .sample { animation: rise 1s cubic-bezier(.1,.2,.3,1) paused, fade 1s paused; }
    .mixed { animation: rise 1s, fade 1s paused; }
    .resume { animation: rise 1s paused; animation-play-state: running; }
  \`;`);
  const { warnings } = lintDeck(ws.root, [], { animations: true });
  assert.deepEqual(warnings.filter(f => f.rule === "deck/animation-clock").map(f => f.line), [3, 4]);
});

test("lintDeck checks CSS scoping, .still transition resets, reduced-motion, light contrast, and tiny fonts", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `
CracktroDeck.create({
  scheme: "light",
  css: ".shared { color: #1f2328; }",
});
`);
  ws.write("deck/deck/visual.js", `
CracktroDeck.slide({
  id: "visual",
  css: \`
    svg { overflow: visible; }
    .vis-title { color: #f0f6fc; font-size: 10px; }
    .vis-swap { color: light-dark(#e6edf3, #1f2328); }
    .vis-orb { border-radius: 50%; background: radial-gradient(circle at 30% 30%, #fff, #0969da); }
    .vis-pulse { animation: vis-spin 2s linear infinite; }
    .vis-row { opacity: 0; transition: opacity .4s ease; }
    .vis-tally { opacity: 0; transition: opacity .5s ease; }
    .vis.still .vis-row { transition: none; }
    @keyframes vis-spin { to { transform: rotate(360deg); } }
  \`,
  build: ({ h }) => {
    const el = h("section", { class: "slide vis" });
    el.style.color = "#ffffff";
    return {
      id: "visual",
      group: "main",
      notes: "What: Visuals.\\nWhy: Styling checks.\\nWhen: Advance.",
      el,
    };
  },
});
`);
  const slides = parseSlides(`# Talk\n\n### Visual {#visual}\n\n#### Summary\n\nVisual check.\n\n#### Keywords\n\ncss\n\n#### Captions\n\n- Check.\n- Done.\n`);
  const { findings } = lintDeck(join(ws.root, "deck"), slides);
  const byRule = rule => findings.filter(f => f.rule === rule);
  assert.equal(byRule("css/scoped-selectors").length, 1, "flags bare svg selector");
  assert.equal(byRule("css/still-transitions").length, 1, "flags .vis-tally omitted from .vis.still reset");
  assert.equal(byRule("css/reduced-motion").length, 1, "flags infinite animation without prefers-reduced-motion");
  assert.equal(byRule("css/light-scheme-contrast").length, 3, "flags pale color in scheme:light CSS, reversed light-dark(), and inline style.color");
  assert.equal(byRule("css/min-stage-font-size").length, 1, "flags 10px stage font");
  assert.equal(byRule("css/no-3d-sphere-gradients").length, 1, "flags radial-gradient sphere");
});

test("css/light-scheme-contrast flags same-prefix siblings outside a dark surface", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `CracktroDeck.create({ scheme: "light" });`);
  ws.write("deck/deck/scoped.js", `
CracktroDeck.slide({
  id: "scoped",
  scope: true,
  css: \`
    .ct-card { background: #111; color: #fff; }
    .ct-title { color: #fff; }
    .ct { color: #fff; }
    .ct-card .ct-heading { color: #fff; }
    .ct-card .ct-sub, .ct-outside { color: #fff; }
  \`,
  build({ h }) {
    return {
      group: "main",
      notes: "What: Contrast.\\nWhy: Sibling prefix check.\\nWhen: Opening.",
      el: h("section", { class: "slide" },
        h("div", { class: "ct-card" }, h("h3", { class: "ct-heading" }, "Dark")),
        h("h2", { class: "ct-title" }, "Pale on light"),
        h("p", { class: "ct" }, "Prefix pale"),
        h("p", { class: "ct-outside" }, "Comma pale")),
    };
  },
});
`);
  const slides = parseSlides(`# Talk\n\n### Scoped {#scoped}\n\n#### Summary\n\nScoped.\n\n#### Keywords\n\ncontrast\n\n#### Captions\n\n- One.\n- Two.\n`);
  const contrast = lintDeck(join(ws.root, "deck"), slides).findings.filter(f => f.rule === "css/light-scheme-contrast");
  assert.equal(contrast.length, 3, "flags .ct-title, .ct, and comma-listed .ct-outside while allowing .ct-card .ct-heading");
});

test("lintDeck warns when a full slide background can hide an inherited dark canvas", t => {
  const ws = makeWorkspace(t);
  const source = dark => `
const deck = window.CracktroDeck;
const css = \`
  .slide.lab-frame { background: var(--paper); }
  .slide .panel { background: white; }
\`;
deck.create({
  skins: { academic: { ...deck.skins.academic, scheme: undefined, ${dark} } },
  skin: "academic", scheme: "auto", css,
});
`;
  const file = ws.write("deck.js", source(""));
  const warnings = lintDeck(ws.root).warnings.filter(f => f.rule === "css/slide-canvas-theme");
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].file, file);
  assert.equal(warnings[0].line, 4);
  assert.match(warnings[0].message, /non-16:9/);

  ws.write("deck.js", source('dark: { base: [35, 24, 40], pattern: "none", glow: 0 },'));
  assert.deepEqual(lintDeck(ws.root).warnings.filter(f => f.rule === "css/slide-canvas-theme"), []);
  ws.write("deck.js", source("").replace('scheme: "auto"', 'scheme: "light"'));
  assert.deepEqual(lintDeck(ws.root).warnings.filter(f => f.rule === "css/slide-canvas-theme"), []);
  ws.write("deck.js", source("").replace("var(--paper)", "transparent"));
  assert.deepEqual(lintDeck(ws.root).warnings.filter(f => f.rule === "css/slide-canvas-theme"), []);
});

test("lintDeck rejects deck CSS that restyles a reserved runtime class", t => {
  const ws = makeWorkspace(t);
  ws.write("deck.js", `
const css = \`
  .stage { display: grid; }
  .presenter .lab-stage, .stage-note, .notes-panel .lab-cell { color: red; }
  .lab .progress:hover { opacity: 1; }
  .bh-row { display: grid; }
  .bh .bh-head { color: red; }
\`;
window.CracktroDeck.create({ css });
`);
  const hits = lintDeck(ws.root).findings.filter(f => f.rule === "css/reserved-runtime-class");
  assert.deepEqual(hits.map(f => [f.line, f.message.match(/\.([\w-]+);/)[1]]), [[3, "stage"], [5, "progress"], [6, "bh-row"]]);
});

test("lintDeck validates slides.md speaker-note cues, illustrative parity, step counts, copy hygiene, and stubs", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `CracktroDeck.create({});`);
  ws.write("deck/deck/chart.js", `
CracktroDeck.slide({
  id: "chart",
  css: ".ch { display: grid; }",
  build: ({ h, reveal }) => {
    const el = h("section", { class: "slide ch" }, h("span", {}, "MEASURED · 42ms"));
    const st = reveal(el, 3);
    stub({ title: "leftover" });
    return {
      id: "chart",
      group: "main",
      notes: "Why: Wrong order.\\nWhat: A chart.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
`);
  ws.write("deck/deck/orphan.js", `
CracktroDeck.slide({
  id: "orphan",
  css: ".or { display: grid; }",
  build: ({ h }) => ({
    id: "orphan",
    group: "main",
    notes: "What: Orphan.\\nWhy: Unlisted.\\nWhen: Never.",
    el: h("section", { class: "slide or" }),
  }),
});
`);
  const slidesMd = `# Talk

### Chart {#chart}

#### Notes

illustrative

#### Summary

See https://example.com/run and commit 0123456789abcdef0123456789abcdef01234567 by @octocat.

#### Keywords

chart

#### Captions

- As we saw on slide 3, @octocat shipped it.
- Right, let us inspect the numbers.

#### Steps

- First step
- Second step
`;
  const slides = parseSlides(slidesMd);
  const slidesFile = ws.write("deck/slides.md", slidesMd);
  const mascotsReport = lintDeck(join(ws.root, "deck"), slides, { slidesFile, people: "mascots" });
  const rules = new Set(mascotsReport.findings.map(f => f.rule));
  assert.ok(rules.has("slides/speaker-notes-cues"));
  assert.ok(rules.has("slides/illustrative-parity"));
  assert.ok(rules.has("slides/step-count-sync"));
  assert.ok(rules.has("slides/public-copy-hygiene"));
  assert.ok(rules.has("slides/no-shipped-stubs"));
  assert.ok(rules.has("slides/deck-id-parity"));

  // In people: "github" mode, @octocat mentions are permitted while URLs/SHAs/slide numbers remain flagged.
  const githubReport = lintDeck(join(ws.root, "deck"), slides, { slidesFile, people: "github" });
  assert.ok(!githubReport.findings.some(f => f.message.includes("@octocat")));
  assert.ok(githubReport.findings.some(f => f.message.includes("raw URL")));
  splitSlidesFile(slidesFile);
  const split = lintDeck(join(ws.root, "deck"));
  const finding = split.findings.find(f => f.rule === "slides/step-count-sync");
  assert.equal(finding.file, join(ws.root, "deck/slides/chart.md"));
  assert.equal(finding.line, 1);
});

test("lintDeckTests catches positional slide hashes, string eval, unsafe DOM, and wall-clock sleeps", t => {
  const ws = makeWorkspace(t);
  const specFile = ws.write("tests/deck.spec.js", `
import { test, expect } from "@playwright/test";

test("renders architecture slide", async ({ page }) => {
  await page.goto("http://127.0.0.1:4329/talk/#3");
  await page.waitForTimeout(500);
  await page.evaluate("window.CracktroDeck.deck().state()");
  await expect(page).toHaveURL(/\\/#4$/);
});

test("redirects legacy numeric hash to stable slide id", async ({ page }) => {
  await page.goto("http://127.0.0.1:4329/talk/#0");
  await expect(page).toHaveURL(/\\/#opening$/);
});
`);
  const result = lintDeckTests(join(ws.root, "tests"));
  assert.deepEqual(result.files, [specFile]);
  assert.equal(result.findings.filter(f => f.rule === "test/no-positional-slide-hashes").length, 2, "flags #3 and #4 but allows legacy numeric redirect test");
  assert.equal(result.findings.filter(f => f.rule === "test/no-wall-clock-waits").length, 1);
  assert.equal(result.findings.filter(f => f.rule === "test/no-eval").length, 1);
});

test("vendored cli.mjs --lint exits non-zero on errors and honors --strict on warnings", t => {
  const ws = makeWorkspace(t);
  const skillDir = join(ws.root, ".agents/skills/cracktro");
  const vendorDir = join(skillDir, "build");
  mkdirSync(vendorDir, { recursive: true });
  const pkg = JSON.parse(readFileSync(join(HERE, "package.json"), "utf8"));
  for (const name of [...pkg.files, "package.json"]) {
    copyFileSync(join(HERE, name), join(vendorDir, name));
  }
  const starterFavicon = join(skillDir, "starter/favicon.svg");
  mkdirSync(dirname(starterFavicon), { recursive: true });
  copyFileSync(join(SKILL_DIR, "starter/favicon.svg"), starterFavicon);
  ws.write("public/cracktro/deck.js", `CracktroDeck.create({});`);
  copyFileSync(starterFavicon, ws.write("public/cracktro/favicon.svg", ""));
  ws.write("public/cracktro/deck/intro.js", `
CracktroDeck.slide({
  id: "intro",
  scope: true,
  build: ({ h }) => ({
    group: "intro",
    notes: "What: Intro.\\nWhy: Setup.\\nWhen: Opening.",
    el: h("section", { class: "slide" }, h("h1", {}, "Intro")),
  }),
});
`);
  ws.write("public/cracktro/slides.md", `# Talk\n\n### Intro {#intro}\n\n#### Summary\n\nClean.\n\n#### Keywords\n\nintro\n\n#### Captions\n\n- Hello.\n- Welcome.\n`);
  ws.write("tests/smoke.test.mjs", `
import { test } from "node:test";
test("waits", async () => { await page.waitForTimeout(100); });
`);

  const cli = join(vendorDir, "cli.mjs");
  const warnRun = spawnSync(process.execPath, [cli, "--lint", "--deck", "public/cracktro", "--tests", "tests"], {
    cwd: ws.root,
    encoding: "utf8",
  });
  assert.equal(warnRun.status, 0, warnRun.stderr);
  assert.match(warnRun.stderr, /test\/no-wall-clock-waits/);
  assert.match(warnRun.stdout, /0 error\(s\), 3 warning\(s\)/);

  const permissionArgs = [
    "--permission",
    `--allow-fs-read=${vendorDir}`,
    `--allow-fs-read=${join(ws.root, "public/cracktro")}`,
  ];
  const lintArgs = [cli, "--lint", "--deck", "public/cracktro", "--tests", "tests"];
  const runRestricted = (...flags) => spawnSync(process.execPath, [...permissionArgs, ...flags, ...lintArgs], {
    cwd: ws.root,
    env: PERMISSION_ENV,
    encoding: "utf8",
  });
  const denied = runRestricted();
  assert.equal(denied.status, 1, denied.stderr);
  assert.match(denied.stderr, /--allow-fs-read/);
  const missingFaviconGrant = runRestricted(`--allow-fs-read=${join(ws.root, "tests")}`);
  assert.equal(missingFaviconGrant.status, 1, missingFaviconGrant.stderr);
  assert.match(missingFaviconGrant.stderr, /--allow-fs-read/);
  const restricted = runRestricted(
    `--allow-fs-read=${join(ws.root, "tests")}`,
    `--allow-fs-read=${starterFavicon}`,
  );
  assert.equal(restricted.status, 0, restricted.stderr);
  assert.equal(restricted.stdout, warnRun.stdout);
  assert.equal(restricted.stderr, warnRun.stderr);
  assert.match(restricted.stdout, /linted [1-9]\d* slides/);
  assert.match(restricted.stderr, /deck\/starter-favicon/);

  const strictRun = spawnSync(process.execPath, [cli, "--lint", "--strict", "--deck", "public/cracktro", "--tests", "tests"], {
    cwd: ws.root,
    encoding: "utf8",
  });
  assert.equal(strictRun.status, 1);

  const apiReport = runLint({ root: ws.root, deck: "public/cracktro", tests: ["tests"] });
  assert.equal(apiReport.warnings.length, 3);
});

test("the offline Node permission profile denies loopback HTTP", async t => {
  const server = createServer((_request, response) => response.end("local fixture"));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const client = join(HERE, "fixtures", "loopback-http.mjs");
  const url = `http://127.0.0.1:${server.address().port}/`;
  const run = (...flags) => promisify(execFile)(process.execPath, [...flags, client, url], { env: PERMISSION_ENV, timeout: 5000 });

  const allowed = await run("--permission", "--allow-net");
  assert.equal(allowed.stdout.trim(), "local fixture");
  await assert.rejects(run("--permission"), { code: 1, stderr: "ERR_ACCESS_DENIED\n" });
});

test("lintDeck recognizes CracktroDeck.slide scope: true and stepper(N) contracts", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `CracktroDeck.create({ kit: () => ({}) });\n`);
  ws.write("deck/deck/alpha.js", `
CracktroDeck.slide({
  id: "alpha",
  scope: true,
  css: \`
    h2 { color: var(--ac); }
    @keyframes pulse { from { opacity: .6; } to { opacity: 1; } }
  \`,
  build: ({ h, stepper }) => {
    const step = stepper(2);
    return {
      group: "story",
      notes: "What: Alpha slide.\\nWhy: Checks scoped CSS and stepper.\\nWhen: First beat.",
      el: h("section", {}, h("h2", {}, "Alpha")),
      ...step,
      onNext() { return step.onNext(); },
    };
  },
});
`);
  ws.write("deck/deck/beta.js", `
CracktroDeck.slide({
  id: "beta",
  scope: true,
  css: \`
    h2 { color: var(--ac); }
    @keyframes pulse { from { opacity: .4; } to { opacity: 1; } }
  \`,
  build: ({ h, stepper }) => {
    const TOTAL = 3;
    const step = stepper(TOTAL);
    return {
      group: "story",
      notes: "What: Beta slide.\\nWhy: Detects mismatched step count.\\nWhen: Second beat.",
      el: h("section", {}, h("h2", {}, "Beta")),
      ...step,
    };
  },
});
`);
  const slidesFile = ws.write("deck/slides.md", `# Talk

### Alpha {#alpha}

#### Summary

Alpha summary.

#### Keywords

alpha

#### Captions

- Let us look at alpha.
- It steps cleanly.

#### Steps

- First step.
- Second step.

### Beta {#beta}

#### Summary

Beta summary.

#### Keywords

beta

#### Captions

- Now beta.
- It mismatches step count.

#### Steps

- Only one step listed.
`);
  const report = lintDeck(join(ws.root, "deck"), undefined, { slidesFile });
  assert.equal(report.findings.some(f => f.rule === "css/scoped-selectors"), false, "scope: true suppresses selector/keyframe collision findings");
  assert.equal(report.findings.some(f => f.rule === "deck/stepped-slide-contract"), false, "...step spread satisfies stepped slide contract");
  const stepSync = report.findings.filter(f => f.rule === "slides/step-count-sync");
  assert.equal(stepSync.length, 1);
  assert.equal(stepSync[0].slideId, "beta");
});

test("lintDeck enforces deck/one-file-per-slide on monolithic deck.js and multi-slide deck/*.js modules", t => {
  const ws = makeWorkspace(t);
  ws.write("monolith/deck.js", `
const K = window.CracktroKinetic;
K.slide({ id: "direct", build: () => ({}) });
window.CracktroDeck.create({
  slides: ({ h }) => [
    { id: "one", group: "intro", notes: "What: One.\\nWhy: Test.\\nWhen: First.", el: h("section", { class: "slide" }) },
    { id: "two", group: "intro", notes: "What: Two.\\nWhy: Test.\\nWhen: Second.", el: h("section", { class: "slide" }) },
  ],
});
`);
  const monoFindings = lintDeck(join(ws.root, "monolith")).findings.filter(f => f.rule === "deck/one-file-per-slide");
  assert.equal(monoFindings.length, 2, "flags both direct slide registration in deck.js and inline slides in CracktroDeck.create");
  assert.ok(monoFindings.every(f => f.severity === "error" && f.message.includes("split-deck.mjs")));

  ws.write("multi/deck.js", `window.CracktroDeck.create({});`);
  ws.write("multi/deck/shared-helper.js", `window.DeckHelpers = { answer: 42 };`);
  ws.write("multi/deck/single-brand.js", `
window.CracktroDeck.slide({
  id: "single-brand",
  build: () => window.CracktroBrandGrid.slide({
    brands: [],
    group: "intro",
    notes: "What: Brand grid.\\nWhy: Slide builder inside build() is allowed.\\nWhen: Opening.",
  }),
});
`);
  ws.write("multi/deck/bundled-quiz.js", `
(() => {
  const Q = window.CracktroQuiz;
  Q.slide({ id: "q1", prompt: "First?", choices: ["A", "B"], correct: 0, notes: "What: Q1.\\nWhy: Check.\\nWhen: Now." });
  Q.vote({ id: "q2", prompt: "Second?", choices: ["A", "B"], notes: "What: Q2.\\nWhy: Check.\\nWhen: Next." });
  Q.leaderboard({ notes: "What: Board.\\nWhy: Scores.\\nWhen: End." });
})();
`);
  const multiFindings = lintDeck(join(ws.root, "multi")).findings.filter(f => f.rule === "deck/one-file-per-slide");
  assert.equal(multiFindings.length, 2, "flags the 2nd and 3rd slide registrations in bundled-quiz.js while allowing 0-slide helpers and 1-slide builders");
  assert.ok(multiFindings.every(f => f.file.endsWith("bundled-quiz.js") && f.severity === "error"));
});

test("lintDeck catches missing JS step hooks, misplaced audio keys, 3-arg Cracktro3D vector .set(), and unfiltered keydown stopPropagation()", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `
const { create } = window.CracktroDeck;
create({
  soundtrack: { bpm: 96 },
  sounds: { click: {} },
});
`);
  ws.write("deck/deck/hookless.js", `
CracktroDeck.slide({
  id: "hookless",
  scope: true,
  build: ({ h }) => {
    const btn = h("button", { type: "button" }, "Run");
    btn.addEventListener("keydown", event => event.stopPropagation());
    const slider = h("input", { type: "range" });
    slider.addEventListener("keydown", event => {
      if (!event.altKey && !event.metaKey && /^(Arrow|Home|End|Page)/.test(event.key)) event.stopPropagation();
    });
    const crate = { position: new Float32Array(3), target: new Float32Array(3) };
    crate.position.set(1, 2, 3);
    crate.target.set([0, 1, 0]);
    return {
      group: "story",
      notes: "What: Hookless slide.\\nWhy: Tests missing step hooks.\\nWhen: Opening.",
      el: h("section", { class: "slide" }, btn, slider),
    };
  },
});
`);
  const slidesFile = ws.write("deck/slides.md", `# Talk

### Hookless {#hookless}

#### Summary

Hookless summary.

#### Keywords

hookless

#### Captions

- First caption.
- Second caption.

#### Steps

- Scenario A.
- Scenario B.
`);

  const report = lintDeck(join(ws.root, "deck"), undefined, { slidesFile });
  const byRule = rule => report.findings.filter(f => f.rule === rule);

  const audioFindings = byRule("deck/create-sound-config");
  assert.equal(audioFindings.length, 2);
  assert.ok(audioFindings.every(f => f.severity === "error" && f.message.includes("CracktroDeck.synth")));

  const vecFindings = byRule("deck/cracktro3d-vector-set");
  assert.equal(vecFindings.length, 1, "flags 3-arg .position.set(1, 2, 3) while allowing 1-arg .target.set([0, 1, 0])");
  assert.equal(vecFindings[0].severity, "error");
  assert.match(vecFindings[0].message, /Float32Array\(3\)/);

  const keydownFindings = byRule("deck/keydown-stop-propagation");
  assert.equal(keydownFindings.length, 1, "flags unconditional keydown stopPropagation() while allowing key-filtered range handler");
  assert.equal(keydownFindings[0].severity, "warning");

  const stepSync = byRule("slides/step-count-sync");
  assert.equal(stepSync.length, 1);
  assert.equal(stepSync[0].slideId, "hookless");
  assert.match(stepSync[0].message, /returns no step hooks/);
});

test("lintDeck inspects shorthand build() methods, parenthesized returns, Cracktro3D receivers, and keydown control flow", t => {
  const ws = makeWorkspace(t);
  ws.write("deck/deck.js", `CracktroDeck.create({});`);
  ws.write("deck/deck/method-zero.js", `
CracktroDeck.slide({
  id: "method-zero",
  scope: true,
  build() {
    return {
      group: "story",
      notes: "Missing cues only.",
      onNext() {},
      el: document.createElement("section"),
    };
  },
});
`);
  ws.write("deck/deck/method-paren.js", `
CracktroDeck.slide({
  id: "method-paren",
  scope: true,
  build({ h, scene3D }) {
    const el = h("section", { class: "slide" });
    const mesh = new THREE.Mesh();
    mesh.position.set(1, 2, 3);
    const custom = { position: { set(x, y, z) { return x + y + z; } } };
    custom.position.set(1, 2, 3);
    scene3D(el, {
      update({ camera, nodes }) {
        camera.position.set(1, 2, 3);
        nodes.get("box").rotation.set(0, 1, 0);
        const cube = nodes.get("cube");
        cube.scale.set(2, 2, 2);
      },
    });
    const sc = new Cracktro3D.Scene({});
    sc.camera.target.set(0, 0, 0);
    el.addEventListener("keydown", e => { return e.stopPropagation(); });
    el.addEventListener("keydown", e => { if (e.key === " ") el.click(); e.stopPropagation(); });
    el.addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") return; e.stopPropagation(); });
    el.addEventListener("keydown", e => { if (e.key === " ") return e.stopPropagation(); });
    el.addEventListener("keydown", e => e.key === " " && e.stopPropagation());
    return ({
      group: "story",
      notes: "What: Paren return.\\nWhy: Checks unwrap and methods.\\nWhen: Advance.",
      el,
    });
  },
});
`);
  const slidesFile = ws.write("deck/slides.md", `# Talk

### Method Zero {#method-zero}

#### Summary

Method zero summary.

#### Keywords

method

#### Captions

- One.
- Two.

### Method Paren {#method-paren}

#### Summary

Method paren summary.

#### Keywords

paren

#### Captions

- One.
- Two.

#### Steps

- Step one.
- Step two.
`);

  const report = lintDeck(join(ws.root, "deck"), undefined, { slidesFile });
  const byRule = rule => report.findings.filter(f => f.rule === rule);

  const cues = byRule("slides/speaker-notes-cues");
  assert.equal(cues.length, 1, "shorthand build() method runs speaker-notes cue validation");
  assert.equal(cues[0].slideId, "method-zero");

  const contract = byRule("deck/stepped-slide-contract");
  assert.equal(contract.length, 1, "shorthand build() method runs stepped-slide contract validation");
  assert.equal(contract[0].slideId, "method-zero");

  const stepSync = byRule("slides/step-count-sync");
  assert.equal(stepSync.length, 1, "parenthesized return ({ ... }) inside build({ h }) method is inspected for missing step hooks");
  assert.equal(stepSync[0].slideId, "method-paren");
  assert.match(stepSync[0].message, /returns no step hooks/);

  const vecFindings = byRule("deck/cracktro3d-vector-set");
  assert.equal(vecFindings.length, 4, "flags Cracktro3D camera/nodes receivers while allowing Three.js mesh.position.set and custom .position.set");

  const keydownFindings = byRule("deck/keydown-stop-propagation");
  assert.equal(keydownFindings.length, 2, "flags return e.stopPropagation() and post-if unconditional stopPropagation() while allowing real guards");
});

test("runLint resolves --tests relative to --root with cwd fallback and clarifies missing paths", t => {
  const ws = makeWorkspace(t);
  ws.write("demos/sample/.github/cracktro.md", "---\ndeck: .\nslides: slides.md\n---\n");
  ws.write("demos/sample/deck.js", `CracktroDeck.create({});`);
  ws.write("demos/sample/deck/intro.js", `
CracktroDeck.slide({
  id: "intro",
  scope: true,
  build: ({ h }) => ({
    group: "intro",
    notes: "What: Intro.\\nWhy: Setup.\\nWhen: Opening.",
    el: h("section", { class: "slide" }),
  }),
});
`);
  ws.write("demos/sample/slides.md", `# Sample\n\n### Intro {#intro}\n\n#### Summary\n\nIntro.\n\n#### Keywords\n\nintro\n\n#### Captions\n\n- One.\n- Two.\n`);
  const spec = ws.write("demos/sample/tests/smoke.test.mjs", `import { test } from "node:test";\ntest("ok", () => {});\n`);

  const prevCwd = process.cwd();
  process.chdir(ws.root);
  t.after(() => process.chdir(prevCwd));

  const fromCwdRel = runLint({ root: "demos/sample", tests: ["demos/sample/tests"] });
  assert.deepEqual(fromCwdRel.testFiles, [spec]);
  assert.deepEqual(fromCwdRel.findings.filter(f => f.rule === "test/no-matching-files"), []);

  const missing = runLint({ root: "demos/sample", tests: ["nonexistent-tests"] });
  const noMatch = missing.findings.filter(f => f.rule === "test/no-matching-files");
  assert.equal(noMatch.length, 1);
  assert.match(noMatch[0].message, /resolved against/);

  const lintScript = fileURLToPath(new URL("./lint.js", import.meta.url));
  const helpRun = spawnSync(process.execPath, [lintScript, "--help"], { encoding: "utf8" });
  assert.equal(helpRun.status, 0);
  assert.match(helpRun.stdout, /Usage: node <build>\/lint\.js/);
  assert.match(helpRun.stdout, /--root DIR/);

  const badRun = spawnSync(process.execPath, [lintScript, "--unknown-flag"], { encoding: "utf8" });
  assert.equal(badRun.status, 1);
  assert.match(badRun.stderr, /unknown option "--unknown-flag"/);

  const rootRun = spawnSync(process.execPath, [lintScript, "--root", join(ws.root, "demos/sample"), "--tests", "demos/sample/tests"], {
    cwd: ws.root,
    encoding: "utf8",
  });
  assert.equal(rootRun.status, 0, rootRun.stderr);
  assert.match(rootRun.stdout, /linted 1 slides \+ 1 test file\(s\): 0 error\(s\)/);
});

