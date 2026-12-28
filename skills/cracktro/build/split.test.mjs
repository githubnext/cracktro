import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { lintDeck, splitDeck } from "./index.js";
import { readSlidesMarkdown } from "./slides.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const SPLIT_CLI = join(HERE, "..", "split-deck.mjs");
const BUILD_CLI = join(HERE, "cli.mjs");

function makeWorkspace(t) {
  const root = join(HERE, "fixtures", `.split-${randomUUID()}`);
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

function fakeH(tag, attrs, ...children) {
  return {
    tag,
    attrs: attrs || {},
    children: children.flat(),
    get textContent() {
      return this.children.map(c => (typeof c === "string" ? c : c?.textContent || "")).join("");
    },
  };
}

test("splitDeck splits monolithic slides() deck.js, lifts shared helpers into kit, and updates index.html", t => {
  const ws = makeWorkspace(t);
  ws.write("talk/index.html", `<!doctype html>
<html>
  <body>
    <script defer src="./engine/runtime.js"></script>
    <script defer src="./deck.js"></script>
  </body>
</html>
`);
  ws.write("talk/deck.js", `(() => {
  const TITLE = "Big Talk";
  function pill(h, label) {
    return h("span", { class: "pill" }, label);
  }

  window.CracktroDeck.create({
    width: 1920,
    height: 1080,
    kit: ({ h }) => ({ badge: text => h("em", {}, text) }),
    slides: ({ h, badge }) => {
      const TAGLINE = badge("Modular by default").textContent;
      return [
        {
          id: "opening",
          group: "intro",
          notes: "What: Opening.\\nWhy: Sets context.\\nWhen: Start.",
          el: h("section", { class: "slide" }, h("h1", {}, TITLE), pill(h, TAGLINE), badge("live")),
        },
        (() => {
          let step = 0;
          return {
            id: "deep-dive",
            group: "story",
            notes: "What: Deep dive.\\nWhy: Walks steps.\\nWhen: Middle.",
            el: h("section", { class: "slide" }, pill(h, TITLE)),
            enter(dir) { step = dir < 0 ? 1 : 0; },
            steps: () => [step, 1],
            onNext() { if (step >= 1) return false; step++; return true; },
            onPrev() { if (step <= 0) return false; step--; return true; },
          };
        })(),
      ];
    },
  });
})();
`);

  const deckDir = join(ws.root, "talk");
  assert.equal(lintDeck(deckDir).findings.filter(f => f.rule === "deck/one-file-per-slide").length, 1);

  const dry = splitDeck(deckDir, { dryRun: true });
  assert.equal(dry.ok, true);
  assert.equal(dry.changed, true);
  assert.equal(existsSync(join(deckDir, "deck/opening.js")), false, "dryRun writes no files");

  const res = splitDeck(deckDir);
  assert.equal(res.ok, true);
  assert.equal(res.changed, true);
  assert.deepEqual(res.created.map(p => p.slice(deckDir.length + 1)), ["deck/opening.js", "deck/deep-dive.js"]);

  const html = readFileSync(join(deckDir, "index.html"), "utf8");
  assert.match(
    html,
    /<script defer src="\.\/deck\/opening\.js"><\/script>\n    <script defer src="\.\/deck\/deep-dive\.js"><\/script>\n    <script defer src="\.\/deck\.js"><\/script>/,
  );

  // Execute the split modules + deck.js in a clean VM and verify shared kit helpers + IIFE state work.
  const registered = [];
  let config;
  const sandbox = {
    window: {
      CracktroDeck: {
        slide: mod => registered.push(mod),
        create: cfg => (config = cfg),
      },
    },
  };
  runInNewContext(readFileSync(join(deckDir, "deck/opening.js"), "utf8"), sandbox);
  runInNewContext(readFileSync(join(deckDir, "deck/deep-dive.js"), "utf8"), sandbox);
  runInNewContext(readFileSync(join(deckDir, "deck.js"), "utf8"), sandbox);

  assert.equal(config.slides, undefined);
  const services = { h: fakeH };
  const kit = { ...services, ...config.kit(services) };
  const built = registered.map(m => ({ id: m.id, scope: m.scope, ...m.build(kit) }));
  assert.deepEqual(built.map(s => s.id), ["opening", "deep-dive"]);
  assert.deepEqual(built.map(s => s.scope), [true, true]);
  assert.equal(built[0].el.textContent, "Big TalkModular by defaultlive");
  assert.equal(built[1].el.textContent, "Big Talk");
  assert.deepEqual(Array.from(built[1].steps()), [0, 1]);
  assert.equal(built[1].onNext(), true);
  assert.deepEqual(Array.from(built[1].steps()), [1, 1]);

  assert.deepEqual(lintDeck(deckDir).findings, [], "split deck passes lintDeck cleanly");
  assert.equal(splitDeck(deckDir).changed, false, "idempotent on already-split deck");
});

test("splitDeck splits method shorthand slides(ctx) and const slides = [...] variable references", t => {
  const ws = makeWorkspace(t);
  ws.write("method/deck.js", `
window.CracktroDeck.create({
  slides({ h }) {
    const LABEL = "Method";
    return [
      { id: "m1", group: "intro", notes: "What: M1.\\nWhy: Test.\\nWhen: Now.", el: h("section", { class: "slide" }, LABEL) },
    ];
  },
});
`);
  const mRes = splitDeck(join(ws.root, "method"), { scope: false });
  assert.equal(mRes.ok, true);
  assert.doesNotMatch(readFileSync(join(ws.root, "method/deck/m1.js"), "utf8"), /scope:\s*true/);
  assert.deepEqual(lintDeck(join(ws.root, "method")).findings, []);

  ws.write("varref/deck.js", `
(() => {
  const { h } = window.CracktroDeck;
  const slides = [
    { id: "v1", group: "intro", notes: "What: V1.\\nWhy: Test.\\nWhen: Now.", el: h("section", { class: "slide" }, "One") },
    { id: "v2", group: "intro", notes: "What: V2.\\nWhy: Test.\\nWhen: Next.", el: h("section", { class: "slide" }, "Two") },
  ];
  window.CracktroDeck.create({ width: 1920, height: 1080, slides });
})();
`);
  const vRes = splitDeck(join(ws.root, "varref"));
  assert.equal(vRes.ok, true);
  assert.equal(vRes.created.length, 2);
  assert.deepEqual(lintDeck(join(ws.root, "varref")).findings, []);
});

test("splitDeck preserves the merged services argument for an existing kit", t => {
  const ws = makeWorkspace(t);
  ws.write("talk/deck.js", `(() => {
  const TITLE = "Hello ";
  window.CracktroDeck.create({
    kit: () => ({ suffix: "world" }),
    slides: services => {
      const greeting = TITLE + services.suffix;
      return [{ id: "opening", el: services.h("div", {}, greeting) }];
    },
  });
})();\n`);
  const dir = join(ws.root, "talk");
  splitDeck(dir);
  let config;
  const registered = [];
  const sandbox = { window: { CracktroDeck: {
    slide: mod => registered.push(mod),
    create: cfg => { config = cfg; },
  } } };
  runInNewContext(readFileSync(join(dir, "deck/opening.js"), "utf8"), sandbox);
  runInNewContext(readFileSync(join(dir, "deck.js"), "utf8"), sandbox);
  const services = { h: fakeH };
  const kit = { ...services, ...config.kit(services) };
  assert.equal(registered[0].build(kit).el.textContent, "Hello world");
});

test("splitDeck preserves slide comments and resolves only top-level IIFE returns", t => {
  const ws = makeWorkspace(t);
  ws.write("talk/deck.js", `window.CracktroDeck.create({
    slides: ({ h }) => [
      // First section
      { id: "opening", el: h("div", {}, "Opening") } /* opening tail */,
      // History section
      (() => {
        // Explain the helper.
        function helper() { return { id: "the-story", value: 42 }; }
        return {
          id: /* stable id */ "history" /* retain, comma */,
          el: h("div", {}, String(helper().value)),
        };
        // Body tail
      })() /* history tail */,
      // Last section
      (() => {
        const helper = () => ({ id: "nested" });
        return { el: h("h1", {}, "A heading") };
      })(),
      // Array tail
    ],
  });\n`);
  const dir = join(ws.root, "talk");
  const result = splitDeck(dir);
  assert.deepEqual(result.slidesCreated, ["opening", "history", "a-heading"]);
  const opening = readFileSync(join(dir, "deck/opening.js"), "utf8");
  const history = readFileSync(join(dir, "deck/history.js"), "utf8");
  const heading = readFileSync(join(dir, "deck/a-heading.js"), "utf8");
  for (const comment of ["First section", "opening tail"]) assert.ok(opening.includes(comment));
  for (const comment of ["History section", "Explain the helper.", "stable id", "retain, comma", "Body tail", "history tail"]) assert.ok(history.includes(comment));
  for (const comment of ["Last section", "Array tail"]) assert.ok(heading.includes(comment));
  assert.match(history, /id: "the-story"/);
  assert.doesNotMatch(history, /return\s*{\s*id: "history"/);
  const registered = [];
  const sandbox = { window: { CracktroDeck: { slide: slide => registered.push(slide) } } };
  for (const file of [opening, history, heading]) runInNewContext(file, sandbox);
  assert.equal(registered[1].build({ h: fakeH }).el.textContent, "42");
});

test("splitDeck uses authored canonical ids and reports inferred fallbacks", t => {
  const ws = makeWorkspace(t);
  const slide = (heading, id, summary) => `### ${heading} {#${id}}

#### Summary

${summary}

#### Keywords

${id}

#### Captions

- One.
- Two.
`;
  ws.write("talk/slides.md", [
    slide("Intro", "intro", "Intro summary."),
    slide("Band", "band", "Band header (story): A section."),
    slide("Customers", "customers", "Customers summary."),
    slide("Other band", "other-band", "Another section."),
    slide("End", "end", "End summary."),
  ].join("\n"));
  ws.write("talk/deck.js", `const BANDS = { other: ["Other", "", "other-band"] };
window.CracktroDeck.create({ bands: BANDS, slides: ({ h }) => [
  { id: "intro" },
  (() => { function nested() { return { id: "wrong" }; } return makeSlide(); })(),
  { id: "end" },
] });\n`);
  const dir = join(ws.root, "talk");
  const result = splitDeck(dir, { dryRun: true });
  assert.deepEqual(result.slidesCreated, ["intro", "customers", "end"]);
  const cli = spawnSync(process.execPath, [SPLIT_CLI, "--deck", "talk", "--dry-run"], { cwd: ws.root, encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stdout, /customers.*canonical/);

  ws.write("fallback/deck.js", `window.CracktroDeck.create({ slides: ({ h }) => [
    { el: h("h1", {}, "Named heading") }, { el: h("div") }
  ] });\n`);
  for (const args of [[SPLIT_CLI], [BUILD_CLI, "--split"]]) {
    const output = spawnSync(process.execPath, [...args, "--deck", "fallback", "--dry-run"], { cwd: ws.root, encoding: "utf8" });
    assert.equal(output.status, 0, output.stderr);
    assert.match(output.stdout, /named-heading.*heading.*fallback/i);
    assert.match(output.stdout, /slide-2.*fallback/i);
  }
});

test("split-deck.mjs and build/cli.mjs --split split multi-slide deck/*.js modules and support --check", t => {
  const ws = makeWorkspace(t);
  ws.write("quiz/index.html", `<!doctype html>
<html>
  <body>
    <script src="./engine/runtime.js"></script>
    <script src="./engine/quiz.js"></script>
    <script src="./deck/lobby.js"></script>
    <script src="./deck/questions.js"></script>
    <script src="./deck.js"></script>
  </body>
</html>
`);
  ws.write("quiz/deck/lobby.js", `
window.CracktroDeck.slide({
  id: "lobby",
  scope: true,
  build: ({ h }) => ({
    group: "quiz",
    notes: "What: Lobby.\\nWhy: Join.\\nWhen: First.",
    el: h("section", { class: "slide" }, "Lobby"),
  }),
});
`);
  ws.write("quiz/deck/questions.js", `(() => {
  const Q = window.CracktroQuiz;
  const ROUND = "Round 1";
  Q.slide({ id: "q-one", group: "quiz", prompt: ROUND + ": Q1?", choices: ["A", "B"], correct: 0, notes: "What: Q1.\\nWhy: Ask.\\nWhen: Step 1." });
  Q.vote({ id: "q-poll", group: "quiz", prompt: "Favourite?", choices: ["X", "Y"], notes: "What: Poll.\\nWhy: Vote.\\nWhen: Step 2." });
  Q.leaderboard({ group: "quiz", notes: "What: Leaders.\\nWhy: Totals.\\nWhen: End." });
})();
`);
  ws.write("quiz/deck.js", `window.CracktroDeck.create({ width: 1920, height: 1080 });\n`);

  const checkBefore = spawnSync(process.execPath, [SPLIT_CLI, "--deck", "quiz", "--check"], {
    cwd: ws.root,
    encoding: "utf8",
  });
  assert.equal(checkBefore.status, 1);

  const runSplit = spawnSync(process.execPath, [BUILD_CLI, "--split", "--deck", "quiz"], {
    cwd: ws.root,
    encoding: "utf8",
  });
  assert.equal(runSplit.status, 0, runSplit.stderr);
  assert.match(runSplit.stdout, /leaderboard \(built-in\)/);
  assert.equal(existsSync(join(ws.root, "quiz/deck/questions.js")), false, "removed bundled multi-slide module");
  for (const id of ["q-one", "q-poll", "leaderboard"]) {
    assert.equal(existsSync(join(ws.root, `quiz/deck/${id}.js`)), true, `created deck/${id}.js`);
  }

  const html = readFileSync(join(ws.root, "quiz/index.html"), "utf8");
  assert.match(
    html,
    /<script src="\.\/deck\/lobby\.js"><\/script>\n    <script src="\.\/deck\/q-one\.js"><\/script>\n    <script src="\.\/deck\/q-poll\.js"><\/script>\n    <script src="\.\/deck\/leaderboard\.js"><\/script>\n    <script src="\.\/deck\.js"><\/script>/,
  );
  assert.match(readFileSync(join(ws.root, "quiz/deck/q-one.js"), "utf8"), /const ROUND = "Round 1"/, "keeps module-load preamble only in slides that use it");
  assert.doesNotMatch(readFileSync(join(ws.root, "quiz/deck/q-poll.js"), "utf8"), /ROUND/);
  assert.deepEqual(lintDeck(join(ws.root, "quiz")).findings, []);

  const checkAfter = spawnSync(process.execPath, [SPLIT_CLI, "--deck", "quiz", "--check"], {
    cwd: ws.root,
    encoding: "utf8",
  });
  assert.equal(checkAfter.status, 0, checkAfter.stderr);
});

test("splitDeck refuses imperative slides.push loops without modifying files", t => {
  const ws = makeWorkspace(t);
  const deckPath = ws.write("loop/deck.js", `
const slides = [];
for (const n of [1, 2, 3]) slides.push({ id: "s-" + n });
window.CracktroDeck.create({ slides });
`);
  const before = readFileSync(deckPath, "utf8");
  assert.throws(
    () => splitDeck(join(ws.root, "loop")),
    /imperative "slides\.push\(\.\.\.\)"/,
  );
  assert.equal(readFileSync(deckPath, "utf8"), before);
});

test("splitDeck preserves slide registration order even when metadata differs", t => {
  const ws = makeWorkspace(t);
  ws.write("talk/index.html", '<script defer src="./deck.js"></script>\n');
  ws.write("talk/slides.md", readSlidesMarkdown(join(HERE, "../starter/slides.md")));
  cpSync(join(HERE, "../starter/references"), join(ws.root, "talk/references"), { recursive: true });
  ws.write("talk/deck.js", `window.CracktroDeck.create({
    slides: () => [{ id: "feature-stage" }, { id: "title" }],
  });\n`);
  splitDeck(join(ws.root, "talk"));
  const html = readFileSync(join(ws.root, "talk/index.html"), "utf8");
  assert.ok(html.indexOf("deck/feature-stage.js") < html.indexOf("deck/title.js"));
});

test("splitDeck keeps classic script scheduling and defers registrations before a module shell", t => {
  const ws = makeWorkspace(t);
  const cases = [
    { name: "module", tag: '<script type="module" src="./deck.js"></script>', deferred: false },
    { name: "deferred-classic", tag: '<script defer src="./deck.js"></script>', deferred: true },
    { name: "sync-classic", tag: '<script src="./deck.js"></script>', deferred: false },
    { name: "data-type-classic", tag: '<script data-type="module" src="./deck.js"></script>', deferred: false },
  ];

  for (const { name, tag, deferred } of cases) {
    const dir = join(ws.root, name);
    ws.write(`${name}/index.html`, `${tag}\n`);
    ws.write(`${name}/deck.js`, `window.CracktroDeck.create({ slides: [
      { id: "first" },
      { id: "second" },
    ] });\n`);

    assert.equal(splitDeck(dir).changed, true);
    const html = readFileSync(join(dir, "index.html"), "utf8");
    const registrations = [...html.matchAll(/<script\b[^>]*src=["']\.\/deck\/(first|second)\.js["'][^>]*><\/script>/g)];
    assert.deepEqual(registrations.map(match => match[1]), ["first", "second"]);
    for (const [script] of registrations) assert.equal(script.includes(' type="module"'), name === "module");
    assert.deepEqual(registrations.map(([tagText]) => /\bdefer\b/i.test(tagText)), [deferred, deferred]);
    assert.equal(splitDeck(dir).changed, false, "a second split is a no-op");
  }
});

test("splitDeck refuses unsafe targets and missing script anchors before writing", t => {
  const ws = makeWorkspace(t);
  const badId = ws.write("bad/deck.js", 'window.CracktroDeck.create({ slides: [{ id: "../escape" }] });\n');
  assert.throws(() => splitDeck(join(ws.root, "bad")), /invalid id/);
  assert.match(readFileSync(badId, "utf8"), /slides:/);
  assert.equal(existsSync(join(ws.root, "escape.js")), false);

  const missing = ws.write("missing/deck.js", 'window.CracktroDeck.create({ slides: [{ id: "first" }] });\n');
  ws.write("missing/index.html", "<html></html>\n");
  assert.throws(() => splitDeck(join(ws.root, "missing")), /script tag for deck\.js not found/);
  assert.match(readFileSync(missing, "utf8"), /slides:/);
  assert.equal(existsSync(join(ws.root, "missing/deck/first.js")), false);

  ws.write("duplicate/deck.js", 'window.CracktroDeck.create({ slides: [{ id: "same" }] });\n');
  ws.write("duplicate/deck/bundle.js", 'window.CracktroDeck.slide({ id: "same" });\nwindow.CracktroDeck.slide({ id: "second" });\n');
  assert.throws(() => splitDeck(join(ws.root, "duplicate")), /multiple slides target/);
  assert.equal(existsSync(join(ws.root, "duplicate/deck/same.js")), false);

  ws.write("unloaded/deck/bundle.js", 'window.CracktroDeck.slide({ id: "one" });\nwindow.CracktroDeck.slide({ id: "two" });\n');
  ws.write("unloaded/index.html", '<script src="./deck.js"></script>\n');
  assert.throws(() => splitDeck(join(ws.root, "unloaded")), /script tag for deck\/bundle\.js not found/);
  assert.equal(existsSync(join(ws.root, "unloaded/deck/bundle.js")), true);
});
