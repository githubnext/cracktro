import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { RUBRIC, deckBlocks, extractErrors, extractURL, flags, liveness, main, merge, overlap, rank, rankingURL, reviewIds, signals, sourceOf, staleRecords, topicLabel, total, validate, worst, writeRanks } from "./rank.mjs";
import { parseSlides, splitSlidesFile } from "../build/slides.js";
import { deckSource } from "../build/layout.js";
import { summarizeRanks } from "../build/rank.js";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gradeImage, IMAGE_BLOCKERS } from "./image-quality.mjs";

const rec = (over = {}) => ({
  index: 1,
  id: "s",
  group: "cost",
  header: false,
  steps: 3,
  animated: false,
  evidence: false,
  notesIllustrative: false,
  labelIllustrative: false,
  words: { first: 10, last: 40 },
  marks: { svg: 100, canvas: 0, img: 0, code: 0, list: 0 },
  numbers: [],
  text: { first: "", last: "budget meter turns orange at ninety percent" },
  final: "steps",
  stepMotion: null,
  motion: { reduced: false, animationsOff: false, prefersReduced: false, source: "none" },
  ...over,
  heading: over.heading ?? String(over.id ?? "s").slice(0, 1).toUpperCase(),
});
const full = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };

test("a declared simulation on artwork needs an attached model", () => {
  const record = { ...rec(), kind: "slide", images: ["depot"], visualization: { techniques: ["custom:live-simulation"] } };
  assert.equal(liveness([record]).simulations, 0);
  assert.equal(liveness([{ ...record, simulation: true }]).simulations, 1);
});

test("rank caches follow the provenance of the rendered image, not unrelated art", () => {
  const asset = { id: "belt", slides: ["s"], rights: "licensed" };
  const run = assets => signals([rec({ images: ["belt"] })], [], "", { assets }).records[0];
  const original = run([asset]);
  assert.notEqual(run([{ ...asset, rights: "new terms" }]).fingerprint, original.fingerprint);
  assert.equal(run([asset, { id: "other" }]).fingerprint, original.fingerprint);
  assert.equal(run([]).unresolved, true);
});

test("Story Rank requires an independent, rendered pass per image, not a high story score", () => {
  const review = {
    id: "gate", producer: "art", reviewer: "editor", rendered: ["s-1.png"], why: "Queue reads at a glance.",
    blockers: [], scores: { relevance: 3, originality: 3, composition: 3, craft: 3, hierarchy: 2,
      narrative: 2, consistency: 2, integration: 2, integrity: 2, accessibility: 2 },
  };
  const { records } = signals([rec({ images: ["gate"] })], []);
  const entry = { id: "s", scores: full };
  assert.match(validate(records, [entry]).join(), /gate: missing independent/);
  const errors = changes => validate(records, [{ ...entry, imageReviews: [{ ...review, ...changes }] }]);
  assert.deepEqual(gradeImage(review), { total: 80, pass: true, errors: [] });
  assert.deepEqual(errors({}), []);
  assert.match(errors({ reviewer: " Art " }).join(), /independent/);
  assert.match(errors({ rendered: [] }).join(), /captures/);
  assert.match(errors({ scores: { ...review.scores, craft: 2 } }).join(), /below 80/);
  assert.match(errors({ scores: { ...review.scores, integrity: 1, hierarchy: 3 } }).join(), /integrity below 2/);
  for (const blocker of IMAGE_BLOCKERS) assert.ok(errors({ blockers: [blocker] }).length);
  assert.match(errors({ id: "other" }).join(), /missing independent/);
  assert.deepEqual(validate([rec()], [entry]), []);
});

test("rank signals depend on cited versions and claim links but not display or deck order", () => {
  const entry = { ref: "code", role: "implementation", record: { id: "code", version: "1" } };
  const other = { ref: "paper", role: "supporting" };
  const target = bibliography => ({ id: "s", summary: "Example", captions: [], bibliography });
  const fp = slides => signals([rec()], slides).records[0].fingerprint;
  const initial = fp([target([entry, other])]);
  assert.equal(fp([{ id: "other" }, target([other, { ...entry, display: "footer" }])]), initial);
  assert.notEqual(fp([target([{ ...entry, record: { id: "code", version: "2" } }, other])]), initial);
  assert.notEqual(fp([target([entry, { ...other, claim: "Changed" }])]), initial);
});

test("topic labels are short and verbless; action titles are not", () => {
  assert.equal(topicLabel("Cost controls"), true);
  assert.equal(topicLabel("Budgets stop runaway runs"), false);
  assert.equal(topicLabel("Agentic Workflows"), true);
});

test("ranking URLs force full motion and remove conflicting presentation modes", () => {
  assert.equal(rankingURL("https://example.test/talk/?motion=0&kiosk=1#slide&motion=0&voice=1"), "https://example.test/talk/?motion=1#slide");
  assert.throws(() => rankingURL("javascript:alert(1)"), /Deck URL must use http:, https: or file:/);
});

test("headless URL extraction loads the rank script with full-motion browser settings", async () => {
  const calls = [];
  const records = [{ id: "slide" }];
  let modulePending = false;
  const page = {
    on(name) { calls.push(name); },
    setDefaultTimeout(value) { calls.push(value); },
    async goto(url, options) { calls.push([url, options]); return { ok: () => true }; },
    async waitForFunction(ready) {
      if (modulePending) {
        assert.match(ready.toString(), /CracktroRank.*extract/);
        modulePending = false;
      }
    },
    async addScriptTag(options) { calls.push(options.path); modulePending = true; },
    async evaluate() {
      assert.equal(modulePending, false, "extraction must wait for asynchronous module registration");
      return records;
    },
  };
  const browser = {
    async newPage(options) { calls.push(options); return page; },
    async close() { calls.push("closed"); },
  };
  const chromium = { async launch() { return browser; } };
  assert.deepEqual(await extractURL({ url: "https://example.test/talk/?motion=0", chromium }), records);
  assert.equal(calls.find(x => x && typeof x === "object" && "reducedMotion" in x).reducedMotion, "no-preference");
  assert.equal(calls.find(x => Array.isArray(x) && typeof x[0] === "string")[0], "https://example.test/talk/?motion=1");
  assert.match(calls.find(x => typeof x === "string" && x.endsWith("rank-extract.js")), /story\/rank-extract\.js$/);
  assert.equal(calls.at(-1), "closed");
});

test("extract command writes reusable raw records and exposes failing deck initialization", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-capture-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, "extract.json");
  const records = [rec()];
  let pageError;
  let fail = false;
  const page = {
    on(name, callback) { if (name === "pageerror") pageError = callback; },
    setDefaultTimeout() {},
    async goto() {},
    async waitForFunction() {
      if (!fail) return;
      pageError(new Error("steps must include at least one formula"));
      throw new Error("deck readiness timed out");
    },
    async addScriptTag() {},
    async evaluate() { return records; },
    async close() {},
  };
  const host = { browser: { async newPage() { return page; } } };
  const args = ["extract", "--url", "http://localhost:8000/deck/", "--out", out];
  assert.equal(await main(args, () => assert.fail("unexpected stdout"), host), 0);
  assert.deepEqual(JSON.parse(readFileSync(out, "utf8")), JSON.parse(JSON.stringify(records)));
  fail = true;
  await assert.rejects(main(args, () => {}, host), /Deck did not initialize[\s\S]*at least one formula/);
});

test("flags name static, unlabelled-number and caption-reading slides", () => {
  const f = flags(rec({ heading: "Safe outputs", steps: 0, numbers: ["12", "40%", "3×"], text: { last: "alpha bravo charlie delta" } }), { captions: ["alpha bravo charlie delta"] });
  assert.deepEqual(f, ["topic-title", "static", "unlabelled-numbers", "captions-read-slide", "unclassified-visual"]);
  assert.deepEqual(flags(rec({ header: true, steps: 0 })), []);
  assert.equal(flags(rec({ evidence: true, numbers: ["12", "40%", "3×"] })).includes("unlabelled-numbers"), false);
  assert.equal(overlap(["nothing shared here"], "other words only"), 0);
});

test("signals join slides.md fields and mark the title and band headers", () => {
  const slides = [
    { id: "title", heading: "T", captions: ["a", "b"], summary: "x" },
    { id: "s", heading: "S", captions: ["c", "d"], summary: "y" },
    { id: "gone", heading: "G", captions: ["e", "f"], summary: "z" },
    { id: "ice", heading: "I", captions: ["g", "h"], summary: "w", frozen: "measured record" },
  ];
  const { records, missing } = signals([rec({ id: "title", index: 0 }), rec({ id: "band", header: true }), rec(), rec({ id: "ice" })], slides);
  assert.deepEqual(
    records.map(r => r.kind),
    ["title", "header", "slide", "slide"]
  );
  assert.equal(records[2].summary, "y");
  assert.deepEqual(
    records.map(r => r.frozen),
    [false, false, false, true]
  );
  assert.deepEqual(missing, ["gone"]);
  const opener = [{ ...slides[0], visualization: { techniques: ["bar-chart"] } }, ...slides.slice(1)];
  assert.equal(signals([rec({ id: "title", index: 0 })], opener).records[0].kind, "slide");
  const scoped = signals([rec({ id: "title", index: 0 }), rec(), rec({ id: "ice" })], slides, "", { ids: ["s"] });
  assert.deepEqual(scoped.records.map(r => r.id), ["s"]);
  assert.equal(scoped.records[0].kind, "slide");
  assert.deepEqual(scoped.missing, []);
  assert.throws(() => signals([rec()], slides, "", { ids: ["nope"] }), /unknown slide id\(s\): nope/);
});

test("definition slides are exempt from Story Rank: no flags, judging, liveness, scores or stored Rank", async t => {
  const definition = { "slide-type": "definition", status: "classified", missing: [] };
  const slides = [
    { id: "title", heading: "T", captions: [], summary: "x" },
    { id: "term", heading: "cracktro", captions: [], summary: "y", visualization: definition },
    { id: "s", heading: "S", captions: [], summary: "z" },
  ];
  const { records } = signals([rec({ id: "title", index: 0 }), rec({ id: "term", definition: true, steps: 0, heading: "cracktro" }), rec({ animated: true })], slides);
  assert.deepEqual(records.map(r => r.kind), ["title", "definition", "slide"]);
  assert.deepEqual(records[1].flags, []);
  assert.equal(liveness(records).content, 1, "a definition neither counts as content nor breaks a quiet run");
  assert.match(validate(records, [{ id: "term", scores: full }]).join(), /term: definition slides are exempt from Story Rank/);
  assert.deepEqual(worst(rank(records, ["term", "s"].map(id => ({ id, scores: full }))), 5).map(r => r.id), ["s"]);
  assert.throws(() => signals([rec({ id: "term", definition: true, heading: "cracktro" })], [{ ...slides[1], visualization: undefined }]), /needs "slide-type: definition"/);

  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-definition-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "slides.md"), recordsFile = join(dir, "records.json"), scores = join(dir, "scores.json");
  writeFileSync(file, `${MD}\n#### Visualization\n\nslide-type: definition\n`);
  writeFileSync(recordsFile, JSON.stringify([{ id: "s", kind: "definition", fingerprint: "0123456789ab" }]));
  writeFileSync(scores, JSON.stringify([]));
  const lines = [];
  assert.equal(await main(["rank", "--records", recordsFile, "--slides", file, "--scores", scores, "--summary"], line => lines.push(line)), 0);
  assert.deepEqual(JSON.parse(lines[0]).missing, []);
  writeFileSync(scores, JSON.stringify([{ id: "s", scores: full }]));
  assert.equal(await main(["store", "--records", recordsFile, "--slides", file, "--scores", scores], line => lines.push(line)), 1);
  assert.match(lines.at(-1), /definition slides are exempt/);
});

test("validate rejects unknown ids, bad scores, nulls outside evidence and unexplained low scores", () => {
  const records = [{ id: "s" }];
  assert.deepEqual(validate(records, [{ id: "s", scores: { ...full, evidence: null } }]), []);
  const errs = validate(records, [
    { id: "x", scores: full },
    { id: "s", scores: { ...full, thesis: null, arc: 4, focus: 1 } },
  ]);
  assert.ok(errs.some(e => e.startsWith("x: unknown slide id")));
  assert.ok(errs.some(e => e.startsWith("s: thesis must be")));
  assert.ok(errs.some(e => e.startsWith("s: arc must be")));
  assert.ok(errs.some(e => e.includes('needs a "why"')));
});

test("the 85+ target distribution allows at most a 20% minority at the 70 floor", () => {
  const allowed = summarizeRanks([
    { id: "target-1", total: 100 }, { id: "target-2", total: 100 },
    { id: "target-3", total: 100 }, { id: "target-4", total: 100 },
    { id: "minority", total: 70 },
  ]);
  assert.deepEqual({
    below: allowed.below,
    belowTarget: allowed.belowTarget,
    targetCount: allowed.targetCount,
    targetRequired: allowed.targetRequired,
    targetShare: allowed.targetShare,
    distributionPass: allowed.distributionPass,
  }, {
    below: [],
    belowTarget: ["minority"],
    targetCount: 4,
    targetRequired: 4,
    targetShare: 0.8,
    distributionPass: true,
  });
  const rejected = summarizeRanks([
    { id: "target-1", total: 100 }, { id: "target-2", total: 100 },
    { id: "target-3", total: 100 }, { id: "minority-1", total: 70 },
    { id: "minority-2", total: 70 },
  ]);
  assert.equal(rejected.distributionPass, false);
  assert.deepEqual(rejected.below, []);
  const belowFloor = summarizeRanks([{ id: "too-low", total: 69.9 }]);
  assert.deepEqual(belowFloor.below, ["too-low"]);
});

test("summary identifies boringness failures independently from floor and distribution", () => {
  const summary = summarizeRanks([{ id: "boring", total: 79, boringness: 2 }]);
  assert.deepEqual(summary.boringnessFailures, ["boring"]);
});

test("boring visuals cannot clear the floor even with otherwise perfect scores", () => {
  const rows = rank([], [0, 1, 2, 3].map(memorability => ({
    id: `slide-${memorability}`, scores: { ...full, memorability },
  })));
  assert.deepEqual(rows.map(r => [r.boringness, r.total]), [[3, 79], [2, 79], [1, 97], [0, 100]]);
  assert.equal(total({ ...full, evidence: null, memorability: 1 }), 79);
});

test("total weights criteria and drops null evidence from the denominator", () => {
  assert.equal(total(full), 100);
  assert.equal(total({ ...full, evidence: null }), 100);
  assert.equal(total({ thesis: 0, arc: 0, focus: 0, encoding: 0, evidence: 0, voice: 0, memorability: 0 }), 0);
  assert.equal(total({ ...full, thesis: 0 }), 81.8);
});

test("static stays visible but only other flags break ties", () => {
  const records = [{ id: "z", flags: ["static"] }, { id: "a", flags: [] }, { id: "b", flags: ["topic-title"] }];
  const ranked = rank(records, records.map(({ id }) => ({ id, scores: full })));
  assert.deepEqual(ranked.map(r => r.id), ["b", "a", "z"]);
  assert.deepEqual(ranked[2].flags, ["static"]);
});

test("review brief lists title and headers but never frozen, cached or definition slides", () => {
  assert.deepEqual(reviewIds([
    { id: "title", kind: "title" },
    { id: "band", kind: "header" },
    { id: "body", kind: "slide" },
    { id: "ice", kind: "slide", frozen: true },
    { id: "pic", kind: "header", frozen: true, images: ["a"] },
    { id: "def", kind: "definition" },
    { id: "kept", kind: "slide", cached: true },
  ]), ["title", "band", "body"]);
});

test("rank sorts worst first, breaks ties on thesis + arc, and worst skips headers and frozen slides", () => {
  const records = [
    { id: "a", kind: "slide", flags: [] },
    { id: "b", kind: "slide", flags: [] },
    { id: "h", kind: "header", flags: [] },
    { id: "f", kind: "slide", frozen: true, flags: [] },
  ];
  const ranked = rank(records, [
    { id: "a", scores: { ...full, thesis: 3, arc: 1, encoding: 1 } },
    { id: "b", scores: { ...full, thesis: 1, arc: 1, encoding: 3 } },
    { id: "h", scores: { ...full, thesis: 0, arc: 0 } },
    { id: "f", scores: { ...full, thesis: 0, arc: 1 } },
  ]);
  assert.deepEqual(
    ranked.map(r => r.id),
    ["h", "f", "b", "a"]
  );
  assert.deepEqual(
    worst(ranked, 1).map(r => r.id),
    ["b"]
  );
});

const DECK = ["const x = 1;", "  // A", "  {", "    slides.push({ enter() { a(); } });", "  }", "  // B", "  {", "    slides.push({ enter() { b(); } });", "  }", ""].join("\n");
const MD = ["# Slides", "", "## Slides", "", "### S {#s}", "", "#### Summary", "", "One.", "", "#### Keywords", "", "k", "", "#### Captions", "", "- c", "- d", ""].join("\n");

test("signals rejects all in-scope heading mismatches before writing review records", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-headings-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md"), deck = join(dir, "deck.js");
  const extract = join(dir, "extract.json"), out = join(dir, "records.json");
  writeFileSync(slides, MD + MD.slice(MD.indexOf("### S")).replace("S {#s}", "Next {#next}").replace("One.", "Two."));
  writeFileSync(deck, 'CracktroDeck.slide({ id: "s" });\nCracktroDeck.slide({ id: "next" });\n');
  writeFileSync(extract, JSON.stringify([rec({ heading: "S." }), rec({ id: "next", heading: "Another" })]));
  const args = ["signals", "--slides", slides, "--deck", deck, "--extract", extract, "--out", out];
  const errors = [];
  assert.equal(await main([...args, "--fresh"], line => errors.push(line)), 1);
  assert.match(errors.join("\n"), /s: rendered heading "S\.".*Markdown.*"S"/);
  assert.match(errors.join("\n"), /next: rendered heading "Another".*Markdown.*"Next"/);
  assert.throws(() => signals([rec({ heading: "S." })], [{ id: "s", heading: "S", captions: [] }]), /rendered heading "S\.".*Markdown.*"S"/);
  assert.doesNotThrow(() => signals([rec({ heading: "S." })], [{ id: "s", heading: "S", captions: [] }], "", { livenessOnly: true }));
  assert.equal(existsSync(out), false);

  writeFileSync(extract, JSON.stringify([rec({ heading: "S" }), rec({ id: "next", heading: "Another" })]));
  assert.equal(await main([...args, "--ids", "s"], () => {}), 0);
  assert.deepEqual(JSON.parse(readFileSync(out, "utf8")).map(record => record.id), ["s"]);
});

test("fingerprints hash the slide's deck block and slides-file fields, not its animated text", () => {
  assert.equal(deckBlocks(DECK).length, 2);
  assert.match(sourceOf(deckBlocks(DECK), "enter() { b(); }"), /\/\/ B|b\(\)/);
  assert.equal(sourceOf(deckBlocks(DECK), "enter() {"), null);
  const twins = deckBlocks(DECK.replaceAll(/[ab]\(\);/g, "go();").replace("// B\n  {", '// B\n  {\n    kicker("Two");'));
  assert.match(sourceOf(twins, { methods: ["enter() { go(); }"], kicker: "Two" }), /kicker\("Two"\)/);
  // runtime-helper slides (aw.concept): methods come from runtime.js, so the kicker alone picks the block
  const helper = { methods: ["enter(dir) { vis.reset(); }"], kicker: "Two" };
  assert.match(sourceOf(twins, helper), /kicker\("Two"\)/);
  assert.equal(sourceOf(twins, { ...helper, kicker: "go();" }), null);
  assert.equal(sourceOf(twins, { ...helper, kicker: null }), null);
  const slides = [{ id: "s", heading: "S", captions: ["c", "d"], summary: "y" }];
  const fp = (over, deck = DECK, sl = slides) => signals([rec({ source: { methods: ["enter() { a(); }"], kicker: null }, ...over })], sl, deck).records[0].fingerprint;
  assert.match(fp(), /^[0-9a-f]{12}$/);
  assert.equal(fp({ text: { first: "x", last: "day 7 of 21" }, marks: { svg: 1 } }), fp());
  assert.notEqual(fp({}, DECK.replace("a();", "a(1);")), fp());
  assert.equal(fp({}, DECK.replace("b();", "b(1);")), fp());
  assert.notEqual(fp({}, DECK, [{ ...slides[0], captions: ["c", "e"] }]), fp());
});

test("nested builder blocks resolve by id literal, including static slides without methods", () => {
  const deck = [
    "const slides = () => {",
    "  const out = [];",
    "    {",
    "      const shared = () => 1;",
    "      out.push({",
    '        id: "lively",',
    "        enter() { go(); },",
    "      });",
    "    }",
    "    out.push({",
    '      id: "still",',
    '      html: "<p>plain</p>",',
    "    });",
    "  return out;",
    "};",
    "",
  ].join("\n");
  const blocks = deckBlocks(deck);
  assert.equal(blocks.length, 2);
  assert.match(sourceOf(blocks, { methods: ["enter() { go(); }"], kicker: null }, "lively"), /shared/);
  assert.match(sourceOf(blocks, null, "still"), /plain/);
  const slides = [{ id: "still", heading: "S", captions: [], summary: "y" }];
  const fp = d => signals([rec({ id: "still", source: null })], slides, d).records[0].fingerprint;
  assert.notEqual(fp(deck.replace("plain", "bolder")), fp(deck));
});

test("compact slide registrations resolve through nested callbacks and ignore comments", () => {
  const deck = [
    `window.CracktroDeck.slide({ id: "one-view", build({ h }) { /* id: "other", } }); */ return h("div", { onClick() { return "});"; } }); } });`,
    `CracktroDeck.slide({ id: "other", build({ h }) { return h("section"); } });`,
  ].join("\n");
  const blocks = deckBlocks(deck);
  assert.equal(blocks.length, 2);
  assert.match(sourceOf(blocks, null, "one-view"), /onClick\(\) \{ return "\}\);"; \}/);
  assert.match(sourceOf(blocks, null, "other"), /return h\("section"\)/);
});

test("compact slide edits invalidate only their fingerprint and duplicate IDs never cache", () => {
  const deck = [
    `CracktroDeck.slide({ id: "s", build({ h }) { return h("div"); } });`,
    `CracktroDeck.slide({ id: "other", build({ h }) { return h("aside"); } });`,
  ].join("\n");
  const slides = ["t", "s", "other"].map(id => ({ id, heading: id[0].toUpperCase(), captions: [], summary: "" }));
  const extracts = slides.map((slide, index) => rec({ id: slide.id, index, source: null }));
  const before = signals(extracts, slides, deck).records;
  const stored = slides.map(slide => ({
    ...slide,
    rank: { fingerprint: before.find(record => record.id === slide.id).fingerprint, rubric: RUBRIC },
  }));
  const changed = signals(extracts, stored, deck.replace('return h("div")', 'return h("main")')).records;
  assert.equal(changed.find(record => record.id === "s").cached, false);
  assert.equal(changed.find(record => record.id === "other").cached, true);

  const duplicate = `${deck}\nCracktroDeck.slide({ id: "s", build({ h }) { return h("article"); } });`;
  assert.equal(sourceOf(deckBlocks(duplicate), null, "s"), null);
  const [ambiguous] = signals([rec({ source: null })], [
    { id: "s", heading: "S", captions: [], rank: { fingerprint: "000000000000", rubric: RUBRIC } },
  ], duplicate).records;
  assert.equal(ambiguous.unresolved, true);
  assert.equal(ambiguous.cached, false);
});

test("generated header ranks track their own agenda and the visible rows of the deck map", () => {
  const deck = `const BANDS = { cost: ["Budget", "How much?", "overview"],
    time: { title: "Time", id: "clock", kicker: "Timing", question: "When?" } };
    CracktroDeck.create({ bands: BANDS, solo: { end: "Closing" }, last: "end" });
    CracktroDeck.slide({ id: "prices", group: "cost" });
    CracktroDeck.slide({ id: "days", group: "time", key: "schedule" });
    CracktroDeck.slide({ id: "finale", group: "end" });`;
  const slides = [
    { id: "overview", heading: "Budget", captions: [] },
    { id: "prices", heading: "Prices", captions: [] },
    { id: "clock", heading: "Time", captions: [] },
    { id: "days", heading: "Days", captions: [] },
    { id: "finale", heading: "Done", captions: [] },
  ];
  const extract = [rec({ ...slides[0], header: true }), rec({ ...slides[2], header: true, group: "time" })];
  const { records } = signals(extract, slides, deck);
  assert.deepEqual(staleRecords(records, slides, deck), []);
  assert.deepEqual(staleRecords(records, slides, deck.replace("How much?", "What changed?")), ["overview"]);
  assert.deepEqual(staleRecords(records, slides, deck.replace("When?", "How long?")), ["clock"]);
  assert.deepEqual(staleRecords(records, slides, deck.replace('"Time"', '"Duration"')), ["clock"]);
  assert.deepEqual(staleRecords(records, slides.map(s => s.id === "prices" ? { ...s, heading: "Rates" } : s), deck), ["overview"]);
  for (const change of [
    deck.replace("Timing", "Schedule"),
    deck.replace("Budget", "Spending"),
    deck.replace("Closing", "Next"),
    deck.replace('last: "end"', 'last: "cost"'),
  ]) assert.deepEqual(staleRecords(records, slides, change), ["overview", "clock"]);
  const more = [...slides.slice(0, 4), { id: "hours", heading: "Hours" }, slides[4]];
  const expanded = `${deck}\nCracktroDeck.slide({ id: "hours", group: "time" });`;
  assert.deepEqual(staleRecords(records, more, expanded), ["overview", "clock"]);
  const nested = `${deck}\nCracktroDeck.slide({ id: "hours", group: "time", under: "schedule" });`;
  assert.deepEqual(staleRecords(records, more, nested), ["clock"]);
  assert.deepEqual(staleRecords(records, slides, deck.replace('"Timing"', "dynamicKicker")), ["overview", "clock"]);
  assert.deepEqual(staleRecords(records, slides, deck.replace("const BANDS = {", 'const BANDS = { end: ["Closing", ""],')), ["overview", "clock"]);
  slides[0].rank = { fingerprint: records[0].fingerprint, rubric: RUBRIC };
  assert.equal(signals(extract, slides, deck).records[0].cached, true);
});

test("unknown group membership prevents caching a generated header", () => {
  const slides = [{ id: "map", heading: "Map", captions: [] }, { id: "item", heading: "Item", captions: [] }];
  const extract = [rec({ ...slides[0], header: true })];
  for (const field of ["group: selected", "group"]) {
    const deck = `CracktroDeck.create({ bands: { cost: ["Map", "", "map"] } });
      CracktroDeck.slide({ id: "item", build: () => ({ ${field}, el }) });`;
    const { records } = signals(extract, slides, deck);
    assert.equal(records[0].unresolved, true);
    assert.deepEqual(staleRecords(records, [slides[0], { ...slides[1], heading: "Edited" }], deck), ["map"]);
  }
});

test("generated headers cannot cache ambiguous, dynamic or mismatched band specs", () => {
  const header = rec({ id: "map", heading: "Map", header: true });
  const slides = [{ id: header.id, heading: header.heading, captions: [] }];
  for (const bands of [
    'cost: ["Map", subtitle, "map"]',
    'cost: ["Map", "", "map"], other: { title: "Other", id: "map" }',
    'other: ["Map", "", "map"]',
  ]) {
    const deck = `CracktroDeck.create({ bands: { ${bands} } });`;
    const { records } = signals([header], slides, deck);
    assert.equal(records[0].unresolved, true);
    assert.deepEqual(staleRecords(records, slides, deck), ["map"]);
  }
});

test("flags skip the title slide whatever its id", () => {
  const r = rec({ id: "title", heading: "Cracktro", steps: 0 });
  assert.deepEqual(flags(r, null, "title"), []);
  assert.ok(flags(r, null).includes("static"));
});

test("signals cache a stored Rank only for a resolved block, the current rubric and without --fresh", () => {
  const source = { methods: ["enter() { a(); }"], kicker: null };
  const run = (over = {}, rubric = RUBRIC, opts) => {
    const base = signals([rec({ source, ...over })], [{ id: "s", heading: "S", captions: [], summary: "y" }], DECK).records[0];
    const slides = [{ id: "s", heading: "S", captions: [], summary: "y", rank: { fingerprint: base.fingerprint, rubric } }];
    return signals([rec({ source, ...over })], slides, DECK, opts).records[0];
  };
  assert.equal(run().cached, true);
  assert.equal(run({}, RUBRIC - 1).cached, false);
  assert.equal(run({}, RUBRIC, { fresh: true }).cached, false);
  assert.equal(run({}, RUBRIC, { fresh: true }).ignoreStoredRank, true);
  const freshA = signals([rec({ source })], [{ id: "s", heading: "S", captions: [], summary: "y", rank: { fingerprint: "0123456789ab", rubric: RUBRIC } }], DECK, { fresh: true }).records[0];
  const freshB = signals([rec({ source })], [{ id: "s", heading: "S", captions: [], summary: "y", rank: { fingerprint: "0123456789ab", rubric: RUBRIC } }], DECK, { fresh: true }).records[0];
  assert.match(freshA.review, /^[0-9a-f-]{36}$/);
  assert.notEqual(freshA.review, freshB.review);
  const freshWithoutStored = signals([rec({ source })], [{ id: "s", heading: "S", captions: [], summary: "y" }], DECK, { fresh: true }).records[0];
  assert.equal(freshWithoutStored.cached, false);
  assert.equal(freshWithoutStored.ignoreStoredRank, undefined);
  const tie = run({ source: { methods: ["enter() {"], kicker: null } });
  assert.equal(tie.unresolved, true);
  assert.equal(tie.cached, false);
});

test("store writes a parseable Rank field; rank reuses only current stored ranks", () => {
  const scored = { scores: { ...full, evidence: null, voice: 1 }, fingerprint: "0123456789ab", rubric: RUBRIC, ranked: "2026-12-06", why: "Captions | recite the slide.", fix: "Cut the printed sentence." };
  const text = writeRanks(MD, new Map([["s", scored]]));
  const [slide] = parseSlides(text);
  assert.deepEqual(slide.rank, { total: 93, ...scored });
  assert.equal(writeRanks(text, new Map([["s", { ...scored, ranked: "2026-12-07" }]])).match(/#### Rank/g).length, 1);
  assert.equal(parseSlides(writeRanks(text, new Map([["s", { ...scored, ranked: "2026-12-07" }]])))[0].rank.ranked, "2026-12-07");
  assert.throws(() => parseSlides(text.replace("evidence -", "evidence 4")), /Rank evidence for "S" must be 0–3/);
  assert.throws(() => parseSlides(text.replace("thesis 3, ", "")), /missing Rank criteria for "S": thesis/);
  assert.throws(() => parseSlides(text.replace("0123456789ab", "abc")), /fingerprint/);
  assert.throws(() => parseSlides(text.replace(`rubric: ${RUBRIC}\n`, "")), /missing Rank rubric/);
  const records = [
    { id: "s", kind: "slide", cached: true, flags: [], fingerprint: scored.fingerprint },
    { id: "t", kind: "slide", cached: false },
  ];
  const fresh = [{ id: "t", scores: full }];
  assert.deepEqual(
    merge(records, fresh, [slide, { id: "t", rank: slide.rank }]).map(r => [r.id, r.cached ?? null]),
    [
      ["t", null],
      ["s", "2026-12-06"],
    ]
  );
  assert.deepEqual(merge([{ ...records[0], cached: false }], [], [slide]).map(r => r.id), ["s"]);
});

test("rank revalidates stored review batches against the extracted record without another extraction", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-batches-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md"), records = join(dir, "records.json"),
    first = join(dir, "first.json"), second = join(dir, "second.json"), combined = join(dir, "combined.json");
  const section = id => MD.slice(MD.indexOf("### S")).replace("S {#s}", `${id} {#${id}}`).replace("One.", `Summary for ${id}.`);
  const oldRank = { scores: full, fingerprint: "aaaaaaaaaaaa", rubric: RUBRIC, ranked: "2026-12-21" };
  writeFileSync(slides, writeRanks(`${MD}${section("t")}${section("u")}`, new Map([
    ["s", oldRank], ["t", { ...oldRank, fingerprint: "bbbbbbbbbbbb" }],
  ])));
  const evidence = ["s", "t"].map((id, index) => ({
    id, kind: "slide", band: "cost", flags: [], animated: true, cached: false,
    fingerprint: index ? "bbbbbbbbbbbb" : "aaaaaaaaaaaa", ignoreStoredRank: true,
    review: "7a2bb5d1-1b91-4a14-9f22-09e22fa9fc14",
  }));
  const reviews = evidence.map(({ id }) => ({
    id,
    scores: id === "t" ? { ...full, memorability: 1 } : full,
    ...(id === "t" ? { why: "The image is predictable." } : {}),
  }));
  writeFileSync(records, JSON.stringify(evidence));
  writeFileSync(first, JSON.stringify([reviews[0]]));
  writeFileSync(second, JSON.stringify([reviews[1]]));
  writeFileSync(combined, JSON.stringify(reviews));

  const combinedOutput = [];
  assert.equal(await main(["rank", "--records", records, "--slides", slides, "--scores", combined, "--summary", "--require-ranks"], line => combinedOutput.push(JSON.parse(line))), 1);
  const beforeReviews = [];
  assert.equal(await main(["rank", "--records", records, "--slides", slides, "--summary"], line => beforeReviews.push(line)), 1);
  assert.match(beforeReviews.join("\n"), /unscored slides .*s, t/);
  assert.match(beforeReviews.join("\n"), /^next: judge these IDs .*store.*rerun `rank`/m, "unscored output must point to the judge step");    for (const batch of [first, second]) {
    assert.equal(await main(["store", "--records", records, "--slides", slides, "--scores", batch, "--date", "2026-12-22"], () => {}), 0);
  }

  const conflicting = join(dir, "conflicting.json");
  writeFileSync(conflicting, JSON.stringify([{ ...reviews[0], scores: { ...full, thesis: 2 } }]));
  await assert.rejects(
    main(["store", "--records", records, "--slides", slides, "--scores", conflicting, "--date", "2026-12-22"], () => {}),
    /s: conflicting review/,
  );

  const storedOutput = [];
  assert.equal(await main(["rank", "--records", records, "--slides", slides, "--summary", "--require-ranks"], line => storedOutput.push(JSON.parse(line))), 1);
  assert.deepEqual(storedOutput, combinedOutput);
  assert.deepEqual(storedOutput[0].below, []);
  assert.deepEqual(storedOutput[0].boringnessFailures, ["t"]);
  assert.deepEqual(storedOutput[0].missing, ["u"]);
  assert.equal(storedOutput[0].liveness.complete, false);

  const staleEvidence = evidence.map(record => ({ ...record, review: "8a2bb5d1-1b91-4a14-9f22-09e22fa9fc14" }));
  writeFileSync(records, JSON.stringify(staleEvidence));
  const staleOutput = [];
  assert.equal(await main(["rank", "--records", records, "--slides", slides, "--summary"], line => staleOutput.push(line)), 1);
  assert.match(staleOutput.join("\n"), /unscored slides .*s, t/);
});

test("stored ranks are not reused when their evidence is stale, unresolved, incomplete or deliberately fresh", () => {
  const base = { id: "s", kind: "slide", flags: [], fingerprint: "0123456789ab" };
  const slide = { id: "s", rank: { scores: full, fingerprint: base.fingerprint, rubric: RUBRIC, ranked: "2026-12-22" } };
  assert.equal(merge([{ ...base, cached: false }], [], [slide]).length, 1);
  for (const record of [
    { ...base, fingerprint: "aaaaaaaaaaaa" },
    { ...base, unresolved: true },
    { ...base, ignoreStoredRank: true },
    { ...base, fingerprint: undefined },
    { ...base, flags: undefined },
    { ...base, kind: "definition" },
  ]) assert.deepEqual(merge([record], [], [slide]), []);
  assert.deepEqual(merge([base], [], [{ ...slide, rank: { ...slide.rank, rubric: RUBRIC - 1 } }]), []);
  assert.deepEqual(merge([{ ...base, flags: ["still-switch"] }], [], [{
    ...slide, rank: { ...slide.rank, scores: { ...full, encoding: 2 } },
  }]), []);
});

test("liveness counts overlapping story devices once and detects quiet stretches in deck order", () => {
  const data = { "slide-type": "data" };
  const slides = ["title", "sim", "chart", "steps", "ambient", "model", "motion"].map(id => ({ id, captions: [] }));
  slides[1].visualization = { ...data, techniques: ["custom:live-simulation"] };
  slides[2].visualization = data;
  slides[4].visualization = { animation: ["ambient"] };
  const { records } = signals(slides.map(({ id }) => rec({
    id, animated: ["sim", "ambient", "motion"].includes(id), simulation: id === "model",
  })), slides);
  assert.deepEqual(liveness(records), {
    content: 6, simulations: 2, animations: 2, data: 2, live: 3, longestQuiet: ["chart", "steps", "ambient"], chartFailures: [],
    bands: [{ id: "cost", content: 6, simulations: 2 }], inertBands: [], complete: true, pass: false,
  });
  const [title, sim, chart, steps, ambient, model, motion] = records;
  assert.equal(liveness([title, sim, chart, steps, model, ambient, motion]).pass, true);
  assert.equal(liveness([sim, chart, steps]).pass, false);
  assert.equal(liveness([title]).pass, false);
});

test("short bands need no simulation but their slides and the finale count toward deck liveness", () => {
  const extract = [
    rec({ id: "title", group: "title" }),
    rec({ id: "chart", group: "story", animated: true }),
    rec({ id: "context", group: "story" }),
    rec({ id: "action", group: "finale" }),
  ];
  const slides = extract.map(({ id }) => ({ id, captions: [] }));
  const { records } = signals(extract, slides);
  const verdict = liveness(records, slides);
  assert.deepEqual(verdict.inertBands, []);
  assert.deepEqual([verdict.live, verdict.content, verdict.pass], [1, 3, false]);
  const revised = signals(extract.map(r => r.id === "context" ? { ...r, animated: true } : r), slides);
  assert.equal(liveness(revised.records, slides).pass, true);
});

test("liveness requires a simulation in every substantive band unless the metaphor pass justifies a still", async t => {
  const make = (id, group, over = {}) => ({ ...rec({ id, group, animated: true }), ...over });
  const extract = [make("t", "intro"), make("a", "queue"), make("b", "queue"), make("c", "queue"), make("d", "aside"), make("e", "aside")];
  const slides = extract.map(({ id }) => ({ id, captions: [] }));
  const { records } = signals(extract, slides);
  const inert = liveness(records, slides);
  assert.deepEqual(inert.inertBands, [{ id: "queue", reason: "3 content slides, no simulation: run the metaphor pass" }]);
  assert.equal(inert.pass, false);
  const { records: live } = signals(extract.map(r => (r.id === "b" ? { ...r, simulation: true } : r)), slides);
  assert.equal(liveness(live, slides).pass, true);
  const scores = { fidelity: 1, clarity: 2, familiarity: 2, feasibility: 1 };
  const candidates = ["supermarket-checkouts", "coffee-shop-rush", "office-printer"].map(metaphor => ({ metaphor, scores, breaks: "Customers do not prove lemmas." }));
  const still = { version: 1, deck: "d", revision: "r", bands: [{ id: "queue", substantive: true, processes: ["proof step"], mechanism: "induction",
    candidates, still: { reason: "A proof read line by line", loss: "No prediction to test" } }] };
  const exempt = liveness(records, slides, still);
  assert.equal(exempt.pass, true);
  assert.equal(exempt.bands.find(b => b.id === "queue").still, "A proof read line by line");
  const minor = { ...still, bands: [{ id: "queue", substantive: false, still: still.bands[0].still }] };
  assert.equal(liveness(records, slides, minor).pass, false);

  const dir = mkdtempSync(join(tmpdir(), "cracktro-band-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const md = join(dir, "slides.md"), file = join(dir, "extract.json"), pass = join(dir, "pass.json");
  writeFileSync(md, extract.map(({ id }) => MD.slice(MD.indexOf("### S")).replace("S {#s}", `${id} {#${id}}`).replace("One.", `Summary for ${id}.`)).join("\n\n"));
  writeFileSync(file, JSON.stringify(extract));
  const args = ["liveness", "--extract", file, "--slides", md];
  assert.equal(await main(args, () => {}), 1);
  writeFileSync(pass, JSON.stringify(still));
  assert.equal(await main([...args, "--metaphors", pass], () => {}), 0);
  writeFileSync(pass, JSON.stringify({ ...still, bands: [{ id: "queue", substantive: true }] }));
  const lines = [];
  assert.equal(await main([...args, "--metaphors", pass], line => lines.push(line)), 1);
  assert.match(lines[0], /invalid metaphor pass/);
});

test("liveness requires inner animation in every declared or explicitly marked chart", () => {
  const slides = [
    { id: "title", captions: [] },
    { id: "chart", captions: [], visualization: { "slide-type": "data", techniques: ["interval-plot"] } },
    { id: "table", captions: [], visualization: { "slide-type": "data", techniques: ["table"] } },
  ];
  const check = (chartMotion, otherMotion) => {
    const { records } = signals([
      rec({ id: "title" }), rec({ id: "chart", animated: true, chartMotion }), rec({ id: "table", chartMotion: otherMotion }),
    ], slides);
    return liveness(records, slides);
  };
  assert.match(check(undefined).chartFailures[0].reason, /re-extract/);
  assert.match(check({ total: 0, animated: 0 }).chartFailures[0].reason, /data-cr-chart/);
  const partial = check({ total: 2, animated: 1 });
  assert.equal(partial.live, 1);
  assert.equal(partial.pass, false);
  assert.deepEqual(partial.chartFailures, [{ id: "chart", reason: "1/2 charts have qualifying inner motion; animate a data-cr-chart-mark's transform, opacity, clip-path or stroke-dashoffset for at least 200 ms" }]);
  assert.equal(check({ total: 2, animated: 2 }).pass, true);
  assert.equal(check({ total: 2, animated: 2 }, { total: 1, animated: 0 }).pass, false);
});

test("computed charts need inner motion and do not imply a live simulation", () => {
  for (const technique of ["phase-portrait", "dependency-matrix", "violin", "pareto-frontier"]) {
    const chart = rec({ kind: "slide", visualization: { "slide-type": "data", techniques: [technique] } });
    const still = liveness([chart]);
    assert.match(still.chartFailures[0].reason, /re-extract/);
    assert.equal(still.live, 0);
    const moving = liveness([{ ...chart, chartMotion: { total: 1, animated: 1 } }]);
    assert.equal(moving.pass, true);
    assert.equal(moving.simulations, 0);
  }
});

test("liveness CLI gates the full extract without editorial scores", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-liveness-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md"), extract = join(dir, "extract.json");
  writeFileSync(slides, [MD, ...["moving", "quiet"].map(id =>
    MD.slice(MD.indexOf("### S")).replace("S {#s}", `${id} {#${id}}`).replace("One.", `Summary for ${id}.`))].join("\n\n"));
  const args = ["liveness", "--extract", extract, "--slides", slides];
  const title = rec({ animated: true });
  const moving = rec({ id: "moving", animated: true });
  const quiet = rec({ id: "quiet" });
  for (const [records, code, complete, live] of [
    [[title, moving, quiet], 0, true, 1],
    [[title, { ...moving, animated: false }, quiet], 1, true, 0],
    [[title, moving], 1, false, 1],
  ]) {
    writeFileSync(extract, JSON.stringify(records));
    const lines = [];
    assert.equal(await main(args, line => lines.push(JSON.parse(line))), code);
    assert.equal(lines[0].complete, complete);
    assert.equal(lines[0].live, live);
    assert.equal(lines[0].pass, code === 0);
  }
  writeFileSync(extract, JSON.stringify([title, moving, quiet]));
  const revision = "a".repeat(40);
  const revisionOutput = [];
  assert.equal(await main([...args, "--revision", revision], line => revisionOutput.push(JSON.parse(line))), 0);
  assert.equal(revisionOutput[0].revision, revision);
});

test("layout review counts reusable roles without penalizing bespoke artwork or changing Rank", () => {
  const role = { role: "links", feature: "aw.wire", status: "reused", reason: "Replaced path loop" };
  const art = { role: "hero", feature: "icons.svg", status: "custom", reason: "No matching silhouette" };
  const review = layoutReview => ({ id: "s", scores: full, layoutReview });
  const row = rank([], [review([role, art, { ...role, role: "return links", status: "missed" }])])[0];
  assert.equal(row.total, 100);
  assert.deepEqual(row.integration, { score: 50, reused: 1, missed: 1, custom: 1 });
  assert.deepEqual(validate(null, [row]), []);
  assert.match(validate(null, [{ ...row, integration: { ...row.integration, score: 100 } }]).join(), /must match layoutReview/);
  for (const roles of [[], [art]]) assert.equal(rank([], [review(roles)])[0].integration.score, null);
  assert.match(validate(null, [review([role, { ...role, role: " Links " }])]).join(), /duplicate layoutReview/);
  for (const invalid of [null, [null], [{ ...art, reason: "" }], [{ ...role, status: "done" }]]) {
    assert.match(validate(null, [review(invalid)]).join(), /layoutReview/);
  }
});

test("rank --summary keeps detailed scores on disk and reports deck coverage, not just remake candidates", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-summary-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md"), records = join(dir, "records.json"), scores = join(dir, "scores.json"), out = join(dir, "ranked.json");
  const section = id => MD.slice(MD.indexOf("### S")).replace("S {#s}", `${id} {#${id}}`).replace("One.", `Summary for ${id}.`);
  const text = MD + section("body") + section("header") + section("absent") + section("bonus") +
    section("ice").replace("#### Summary", "#### Frozen\n\nArchive.\n\n#### Summary");
  writeFileSync(slides, writeRanks(text, new Map([["body", { scores: full, ranked: "2026-12-07", fingerprint: "0123456789ab", rubric: RUBRIC }]])));
  writeFileSync(records, JSON.stringify([
    { id: "s", kind: "title" }, { id: "header", kind: "header" },
    { id: "body", kind: "slide", cached: true, fingerprint: "0123456789ab", flags: [], animated: true }, { id: "ice", kind: "slide", frozen: true },
  ]));
  const title = { id: "s", scores: { ...full, thesis: 0, arc: 0 }, why: "Missing thesis and arc." };
  writeFileSync(scores, JSON.stringify([title, { id: "ice", scores: title.scores, why: "Locked." }]));
  const args = ["rank", "--records", records, "--slides", slides, "--scores", scores, "--summary", "--json", out];
  const lines = [];
  assert.equal(await main(args, line => lines.push(line)), 0);
  const summaryOutput = lines.map(line => JSON.parse(line));
  assert.deepEqual(summaryOutput, [
    { ranked: 2, min: 63.6, median: 81.8, below: ["s"], belowTarget: ["s"], targetCount: 1, targetRequired: 2,
      targetShare: 0.5, distributionPass: false, boringnessFailures: [], missing: ["header", "absent", "bonus"], path: out,
      liveness: { content: 1, simulations: 0, animations: 1, data: 0, live: 1, longestQuiet: [], chartFailures: [], bands: [], inertBands: [], complete: false, pass: false } },
  ]);
  const revision = "b".repeat(40);
  const livenessFile = join(dir, "liveness.json");
  writeFileSync(livenessFile, JSON.stringify({ ...summaryOutput[0].liveness, revision }));
  const reportArgs = [...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", "@reviewer-one,@reviewer-two", "--liveness", livenessFile];
  const reportLines = [];
  assert.equal(await main(reportArgs, line => reportLines.push(JSON.parse(line))), 0);
  assert.deepEqual(reportLines[0], {
    ...summaryOutput[0],
    liveness: { ...summaryOutput[0].liveness, revision },
    revision,
    author: "@deck-author",
    reviewers: ["@reviewer-one", "@reviewer-two"],
  });
  writeFileSync(livenessFile, JSON.stringify({ ...summaryOutput[0].liveness, live: 0, revision }));
  const mismatch = [];
  assert.equal(await main(reportArgs, line => mismatch.push(line)), 1);
  assert.match(mismatch[0], /attached liveness output does not match/);
  writeFileSync(livenessFile, JSON.stringify(summaryOutput[0].liveness));
  const unrevised = [];
  assert.equal(await main(reportArgs, line => unrevised.push(line)), 1);
  assert.match(unrevised[0], new RegExp(`no revision; rerun liveness with --revision ${revision}`));
  writeFileSync(livenessFile, JSON.stringify({ ...summaryOutput[0].liveness, live: 0, revision }));
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", "@reviewer-one", "--liveness", livenessFile], () => {}), /at least two independent reviewers/);
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", "@deck-author,@reviewer-two", "--liveness", livenessFile], () => {}), /cannot review their own/);
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "deck-author",
    "--reviewers", "@deck-author,@reviewer-two", "--liveness", livenessFile], () => {}), /cannot review their own/);
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", "@reviewer-one,@REVIEWER-ONE", "--liveness", livenessFile], () => {}), /distinct reviewers/);
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", "reviewer-one,@reviewer-one", "--liveness", livenessFile], () => {}), /distinct reviewers/);
  const run = "da6b0ed2-cd53-45f2-b717-40341f5c3bbb";
  writeFileSync(livenessFile, JSON.stringify({ ...summaryOutput[0].liveness, revision }));
  const agentLines = [];
  assert.equal(await main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", `agent:rank-amber@${run},agent:rank-indigo@${run}`, "--liveness", livenessFile],
  line => agentLines.push(JSON.parse(line))), 0);
  assert.deepEqual(agentLines[0].reviewers, [`agent:rank-amber@${run}`, `agent:rank-indigo@${run}`]);
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", "agent:rank-amber,@reviewer-two", "--liveness", livenessFile], () => {}), /agent:<reviewer-name>@<run-uuid>/);
  await assert.rejects(main([...args, "--report", "--revision", revision, "--author", "@deck-author",
    "--reviewers", `agent:rank-amber@${run},AGENT:Rank-Amber@${run}`, "--liveness", livenessFile], () => {}), /distinct reviewers/);

  const rows = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(rows.length, 3);
  assert.equal(rows.find(row => row.id === "s").why, title.why);
  assert.equal(rows.at(-1).cached, "2026-12-07");
  const layoutReview = [{ role: "labels", feature: "svgLabel", status: "missed", reason: "Inline text loop" }];
  writeFileSync(scores, JSON.stringify([{ ...title, layoutReview }, { ...title, id: "ice", layoutReview }]));
  const audited = [];
  assert.equal(await main(args, line => audited.push(JSON.parse(line))), 0);
  assert.deepEqual(audited[0].integration, {
    score: 0, reused: 0, missed: 1, custom: 0, reviewed: 1, unreviewed: ["body"], candidates: ["s"],
  });
  assert.equal(JSON.parse(readFileSync(out, "utf8")).find(row => row.id === "s").integration.score, 0);
  await assert.rejects(main([...args, "--worst", "1"]), /--worst separately/);
  writeFileSync(scores, JSON.stringify([title, title]));
  assert.equal(await main(args, line => lines.push(line)), 1);
  assert.match(lines.at(-1), /scored twice/);

  const gate = [...args, "--require-ranks"];
  const verdict = async (code, below, missing) => {
    const output = [];
    assert.equal(await main(gate, line => output.push(JSON.parse(line))), code);
    assert.deepEqual(output.map(report => [report.below, report.missing]), [[below, missing]]);
  };
  writeFileSync(scores, JSON.stringify([title]));
  await verdict(1, ["s"], ["header", "absent", "bonus"]);
  const passing = id => ({ id, scores: full, why: "Clear story." });
  writeFileSync(scores, JSON.stringify([passing("s")]));
  await verdict(1, [], ["header", "absent", "bonus"]);
  const extract = JSON.parse(readFileSync(records, "utf8"));
  writeFileSync(records, JSON.stringify([...extract, { id: "absent", kind: "slide", animated: true }, { id: "bonus", kind: "slide", animated: true }]));
  const nearTarget = { ...full, thesis: 2, arc: 2, voice: 2 };
  const belowFloor = { thesis: 2, arc: 2, focus: 2, encoding: 2, evidence: 2, voice: 2, memorability: 2 };
  writeFileSync(scores, JSON.stringify([{ ...title, scores: belowFloor }, passing("header"), passing("absent"), passing("bonus")]));
  await verdict(1, ["s"], []);
  writeFileSync(scores, JSON.stringify([{ ...passing("s"), scores: nearTarget }, passing("header"), passing("absent"), { ...passing("bonus"), scores: nearTarget }]));
  await verdict(1, [], []);
  writeFileSync(scores, JSON.stringify([{ ...passing("s"), scores: nearTarget }, passing("header"), passing("absent"), passing("bonus")]));
  const accepted = [];
  assert.equal(await main(gate, line => accepted.push(JSON.parse(line))), 0);
  assert.deepEqual(accepted.map(({ min, below, belowTarget, targetCount, targetRequired, targetShare, distributionPass, missing }) =>
    ({ min, below, belowTarget, targetCount, targetRequired, targetShare, distributionPass, missing })),
  [{ min: 84.8, below: [], belowTarget: ["s"], targetCount: 4, targetRequired: 4, targetShare: 0.8, distributionPass: true, missing: [] }]);
});

test("signals uses the selected consumer's layout rather than the producer's deck", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-consumer-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, ".github"));
  mkdirSync(join(dir, "talk"));
  const slides = join(dir, "script.md"), extract = join(dir, "extract.json");
  writeFileSync(join(dir, ".github", "cracktro.md"), "---\ndeck: talk\nslides: script.md\n---\n");
  writeFileSync(slides, MD);
  writeFileSync(extract, JSON.stringify([rec({ heading: "S" })]));
  const consumer = 'CracktroDeck.slide({ id: "s", enter() { consumer(); } });\n';
  const alternate = consumer.replace("consumer()", "alternate()");
  writeFileSync(join(dir, "talk", "deck.js"), consumer);
  writeFileSync(join(dir, "alternate.js"), alternate);
  const run = async (file, ...extra) => {
    const output = [];
    assert.equal(await main(["signals", "--extract", extract, "--slides", file, ...extra], line => output.push(line)), 0);
    return JSON.parse(output[0])[0].fingerprint;
  };
  const fingerprint = source => signals([rec({ heading: "S" })], parseSlides(MD), source).records[0].fingerprint;
  assert.equal(await run(slides), fingerprint(consumer));
  assert.equal(await run(slides, "--deck", join(dir, "alternate.js")), fingerprint(alternate));
  const standalone = join(dir, "talk", "slides.md");
  writeFileSync(standalone, MD);
  assert.equal(await run(standalone), fingerprint(consumer));
  const detached = join(dir, "detached.md");
  writeFileSync(detached, MD);
  await assert.rejects(run(detached), /cannot infer deck.*pass --deck/);
  await assert.rejects(main(["signals", "--url", "http://localhost:1/", "--slides", dir]),
    /--slides expects a slide-list Markdown file, not a directory/);
});

test("locate emits only current slide coordinates for single-file and split layouts", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-locate-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, ".github"));
  mkdirSync(join(dir, "talk", "deck"), { recursive: true });
  writeFileSync(join(dir, ".github", "cracktro.md"), "---\ndeck: talk\nslides: script.md\n---\n");
  const second = MD.slice(MD.indexOf("### S")).replace("S {#s}", "Second {#second}").replace("One.", "Two.");
  writeFileSync(join(dir, "script.md"), (MD + second).replaceAll("\n", "\r\n"));
  writeFileSync(join(dir, "talk", "deck.js"), DECK.replace("enter()", 'id: "s", enter()').replaceAll("\n", "\r\n"));
  writeFileSync(join(dir, "talk", "deck", "second.js"), '// local\nCracktroDeck.slide({\n  id: "second",\n  data:\n{\n  x: 1\n}\n});\n');
  const locate = id => {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL("./rank.mjs", import.meta.url)), "locate", id], { cwd: dir, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  assert.deepEqual(locate("s"), {
    slides: { file: "script.md", range: [5, 18] },
    js: { file: join("talk", "deck.js"), range: [3, 5] },
  });
  assert.deepEqual(locate("second"), {
    slides: { file: "script.md", range: [19, 32] },
    js: { file: join("talk", "deck", "second.js"), range: [2, 8] },
  });
  splitSlidesFile(join(dir, "script.md"));
  assert.deepEqual(locate("second").slides, { file: join("slides", "second.md"), range: [1, 14] });
});

test("locate refuses to guess a helper block without a unique source probe", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-helper-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "slides.md"), deck = join(dir, "deck.js"), extract = join(dir, "extract.json");
  writeFileSync(file, MD);
  writeFileSync(deck, DECK);
  const args = ["locate", "s", "--slides", file, "--deck", deck];
  await assert.rejects(main(args), /could not resolve slide "s".*expected one static CracktroDeck\.slide/);
  writeFileSync(extract, JSON.stringify([{ id: "s", source: { methods: ["enter() { b(); }"] } }]));
  const output = [];
  assert.equal(await main([...args, "--extract", extract], line => output.push(JSON.parse(line))), 0);
  assert.deepEqual(output[0].js.range, [7, 9]);
});

test("locate resolves compact registrations and diagnoses unsupported or ambiguous syntax", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-compact-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "slides.md"), deck = join(dir, "deck.js");
  writeFileSync(file, MD);
  writeFileSync(deck, 'window.CracktroDeck.slide({ id: "s", build({ h }) { return h("div"); } });\n');
  const args = ["locate", "s", "--slides", file, "--deck", deck];
  const output = [];
  assert.equal(await main(args, line => output.push(JSON.parse(line))), 0);
  assert.deepEqual(output[0].js.range, [1, 1]);

  writeFileSync(deck, 'const register = CracktroDeck.slide;\nregister({ id: "s" });\n');
  await assert.rejects(main(args), error => /"s" in .*expected one static CracktroDeck\.slide\(\{ id: "s", \.\.\. \}\) registration/.test(error.message));

  writeFileSync(deck, 'CracktroDeck.slide({ id: "s" });\nCracktroDeck.slide({ id: "s" });\n');
  await assert.rejects(main(args), error => /ambiguous slide id "s".*expected one static CracktroDeck\.slide/.test(error.message));
});

test("total prints one slide's stored rank without modifying slides.md", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-total-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "slides.md");
  const source = writeRanks(MD, new Map([["s", { scores: { ...full, evidence: null }, fingerprint: "0123456789ab", rubric: RUBRIC, ranked: "2026-12-06" }]]));
  writeFileSync(file, source);
  const output = [];
  assert.equal(await main(["total", "s", "--slides", file], line => output.push(line)), 0);
  assert.deepEqual(output, ["100"]);
  assert.equal(readFileSync(file, "utf8"), source);
  await assert.rejects(main(["total", "missing", "--slides", file], () => {}), /unknown slide id "missing"/);
});

test("total validates and prints a score file without storing it", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-score-total-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "scores.json");
  const score = { id: "s", scores: { ...full, evidence: null }, why: "" };
  writeFileSync(file, JSON.stringify([score]));
  const output = [];
  assert.equal(await main(["total", "s", "--scores", file], line => output.push(line)), 0);
  assert.deepEqual(output, ["100"]);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), [score]);
  writeFileSync(file, JSON.stringify(score));
  assert.equal(await main(["total", "s", "--scores", file], line => output.push(line)), 0);
  assert.deepEqual(output, ["100", "100"]);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), score);
  for (const input of [score, [score], null, [null]]) {
    writeFileSync(file, JSON.stringify(input));
    await assert.rejects(main(["total", "missing", "--scores", file], () => {}), /no entry for slide "missing".*\[{"id","scores":\{thesis,arc,focus,encoding,evidence,voice,memorability\},"why"}\]/);
  }
  writeFileSync(file, JSON.stringify([{ id: "s", scores: { ...full, evidence: null, extra: 2 } }]));
  await assert.rejects(main(["total", "s", "--scores", file], () => {}), /unknown criterion extra/);
});

test("total accepts a single-object score file and explains the expected shape", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-single-score-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "scores.json");
  writeFileSync(file, JSON.stringify({ id: "s", scores: { ...full, evidence: null }, why: "Clear." }));
  const arrayOutput = [];
  writeFileSync(file, JSON.stringify([{ id: "s", scores: { ...full, evidence: null }, why: "Clear." }]));
  assert.equal(await main(["total", "s", "--scores", file], line => arrayOutput.push(line)), 0);
  writeFileSync(file, JSON.stringify({ id: "s", scores: { ...full, evidence: null }, why: "Clear." }));
  const objectOutput = [];
  assert.equal(await main(["total", "s", "--scores", file], line => objectOutput.push(line)), 0);
  assert.deepEqual(objectOutput, arrayOutput);
  writeFileSync(file, JSON.stringify({ id: "other", scores: full }));
  await assert.rejects(
    main(["total", "s", "--scores", file], () => {}),
    /has no entry for slide "s".*expected.*"scores".*thesis.*"why"/
  );
});

function scoreFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-score-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md");
  const scratch = join(dir, ".cracktro-work", "rank", "s.json");
  const cli = fileURLToPath(new URL("./rank.mjs", import.meta.url));
  const run = (args, input) => spawnSync(process.execPath, [cli, ...args], { cwd: dir, input, encoding: "utf8" });
  return { dir, slides, scratch, run };
}

test("store keeps blank separators in inline Markdown but not at the end of split slide files", t => {
  const { dir, slides, run } = scoreFixture(t);
  const second = MD.slice(MD.indexOf("### S")).replace("S {#s}", "Next {#next}").replace("One.", "Two.");
  writeFileSync(slides, MD + second);
  const ids = ["s", "next"];
  writeFileSync(join(dir, "records.json"), JSON.stringify(ids.map(id => ({ id, fingerprint: "0123456789ab" }))));
  const store = date => {
    const result = run(["store", "--slides", slides, "--records", "records.json", "--scores", "-", "--date", date],
      JSON.stringify(ids.map(id => ({ id, scores: full }))));
    assert.equal(result.status, 0, result.stderr);
  };
  store("2026-12-21");
  assert.match(readFileSync(slides, "utf8"), /ranked: 2026-12-21\n\n### Next/);
  splitSlidesFile(slides);
  store("2026-12-22");
  for (const id of ids) assert.match(readFileSync(join(dir, "slides", `${id}.md`), "utf8"), /ranked: 2026-12-22\n$/);
});

test("score pipes one review into scratch and stores a current Rank in a split deck", t => {
  const { dir, slides, scratch, run } = scoreFixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, ".github", "cracktro.md"), "---\ndeck: .\nslides: slides.md\n---\n");
  const deck = 'CracktroDeck.slide({\n  id: "s",\n});\n';
  writeFileSync(join(dir, "deck.js"), deck);
  writeFileSync(slides, MD);
  splitSlidesFile(slides);
  const index = readFileSync(slides, "utf8");
  const entry = { id: "s", scores: { ...full, thesis: 0 }, why: `It's a "topic".`, fix: "Show the trend." };
  const result = run(["score", "s", "--scores", "-", "--store"], JSON.stringify([entry]));
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "81.8");
  assert.deepEqual(JSON.parse(readFileSync(scratch, "utf8")), [entry]);
  assert.equal(readFileSync(slides, "utf8"), index);
  const [slide] = parseSlides(readFileSync(join(dir, "slides", "s.md"), "utf8"));
  assert.equal(slide.rank.why, entry.why);
  assert.equal(slide.rank.fix, entry.fix);
  assert.equal(signals([rec({ heading: slide.heading })], [slide], deck).records[0].cached, true);
  assert.equal(run(["total", "s"]).stdout.trim(), "81.8");
});

test("an explicit deck directory resolves modular slide sources outside a configured layout", t => {
  const { dir, slides, run } = scoreFixture(t);
  const deck = join(dir, "talk");
  const module = join(deck, "deck", "s.js");
  mkdirSync(join(deck, "deck"), { recursive: true });
  writeFileSync(slides, MD);
  writeFileSync(join(deck, "deck.js"), "");
  writeFileSync(module, 'CracktroDeck.slide({ id: "s", build({ h }) { return h("div"); } });\n');
  writeFileSync(join(dir, "extract.json"), JSON.stringify([rec({ heading: "S" })]));
  const args = ["--slides", "slides.md", "--deck", "talk"];
  const result = run(["signals", "--extract", "extract.json", "--out", "records.json", ...args]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^judge: s$/m, "include the image-free title in the review brief");
  assert.match(result.stdout, /^next: judge these IDs with fresh reviewer subagents/m, "signals must point to the judge step");
  const [record] = JSON.parse(readFileSync(join(dir, "records.json"), "utf8"));
  assert.equal(record.id, "s");
  assert.ok(record.fingerprint);
  assert.ok(!record.unresolved);
  const locate = run(["locate", "s", ...args]);
  assert.equal(locate.status, 0, locate.stderr);
  assert.equal(JSON.parse(locate.stdout).js.file, join("talk", "deck", "s.js"));
});

test("score accepts file or default stdin and only stores the named review with --store", t => {
  const { dir, slides, scratch, run } = scoreFixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, ".github", "cracktro.md"), "---\ndeck: .\nslides: slides.md\n---\n");
  const entry = { id: "s", scores: full };
  const input = JSON.stringify([entry, { id: "other", scores: full }]);
  const result = run(["score", "s"], input);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(scratch, "utf8")), [entry]);
  assert.equal(run(["total", "s", "--scores", "-"], input).stdout.trim(), "100");
  writeFileSync(slides, MD);
  writeFileSync(join(dir, "scores.json"), JSON.stringify(entry));
  writeFileSync(join(dir, "records.json"), JSON.stringify([{ id: "s", fingerprint: "0123456789ab" }]));
  const args = ["score", "s", "--scores", "scores.json", "--store", "--records", "records.json", "--slides", slides];
  const stored = run([...args, "--date", "2026-12-07"]);
  assert.equal(stored.status, 0, stored.stderr);
  const before = readFileSync(slides, "utf8");
  const [slide] = parseSlides(before);
  assert.equal(slide.rank.fingerprint, "0123456789ab");
  assert.equal(slide.rank.ranked, "2026-12-07");
  const invalid = run([...args, "--date", "today"]);
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /--date/);
  writeFileSync(join(dir, "records.json"), JSON.stringify([{ id: "s", images: ["art"], fingerprint: "123456789abc" }]));
  const unreviewed = run(args);
  assert.notEqual(unreviewed.status, 0);
  assert.match(unreviewed.stderr, /missing independent image review/);
  assert.equal(readFileSync(slides, "utf8"), before);
});

test("rank and store accept piped scores without creating per-slide scratch files", t => {
  const { dir, slides, scratch, run } = scoreFixture(t);
  writeFileSync(slides, MD);
  writeFileSync(join(dir, "records.json"), JSON.stringify([{ id: "s", kind: "slide", fingerprint: "0123456789ab" }]));
  const args = ["--records", "records.json", "--scores", "-", "--slides", slides];
  const input = JSON.stringify([{ id: "s", scores: full }]);
  const ranked = run(["rank", "--summary", ...args], input);
  assert.equal(ranked.status, 0, ranked.stderr);
  assert.deepEqual(JSON.parse(ranked.stdout), { ranked: 1, min: 100, median: 100, below: [], belowTarget: [],
    targetCount: 1, targetRequired: 1, targetShare: 1, distributionPass: true, boringnessFailures: [], missing: [],
    liveness: { content: 1, simulations: 0, animations: 0, data: 0, live: 0, longestQuiet: ["s"], chartFailures: [], bands: [], inertBands: [], complete: true, pass: false } });
  const table = run(["rank", ...args], input);
  assert.match(table.stdout, /Liveness: REVISE .*0\/1 live.*Longest quiet run: s/);
  const stored = run(["store", ...args], input);
  assert.equal(stored.status, 0, stored.stderr);
  assert.match(stored.stdout, /stored 1 Rank/);
  assert.deepEqual(parseSlides(readFileSync(slides, "utf8"))[0].rank.scores, full);
  assert.equal(existsSync(scratch), false);
});

test("score rejects malformed input and unsafe ids before writing scratch or ranks", t => {
  const { dir, slides, run } = scoreFixture(t);
  writeFileSync(slides, MD);
  const entry = { id: "s", scores: full };
  for (const input of ["[", "null", "[null]", "[]", JSON.stringify([entry, null]), JSON.stringify([entry, entry]),
    JSON.stringify({ id: "s", scores: { ...full, thesis: 0 } }), JSON.stringify({ id: "other", scores: full })]) {
    const result = run(["score", "s", "--scores", "-", "--store", "--slides", slides], input);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /expected .*"id".*"scores".*thesis.*memorability.*"why"/);
    assert.equal(result.stdout, "");
  }
  const unsafe = run(["score", "../outside"], JSON.stringify({ ...entry, id: "../outside" }));
  assert.notEqual(unsafe.status, 0);
  assert.match(unsafe.stderr, /slide id/);
  assert.equal(existsSync(join(dir, ".cracktro-work")), false);
  assert.equal(readFileSync(slides, "utf8"), MD);
});

test("receiver keeps names inside its folder and decodes data URLs", async () => {
  const { fileName, decode } = await import("./receive.mjs");
  assert.equal(fileName("/extract.json"), "extract.json");
  assert.equal(fileName("/continuous-ai.jpg"), "continuous-ai.jpg");
  assert.equal(fileName("/..%2Fx.jpg"), null);
  assert.equal(fileName("/a/b.jpg"), null);
  assert.equal(fileName("/.."), null);
  assert.deepEqual(decode("data:image/jpeg;base64,AQID"), Buffer.from([1, 2, 3]));
  assert.equal(decode('[{"id":"s"}]'), '[{"id":"s"}]');
});

test("receiver refuses cross-site and DNS-rebinding writes", async t => {
  const { allowedRequest, serve } = await import("./receive.mjs");
  assert.equal(allowedRequest({ host: "127.0.0.1:4330" }), true);
  assert.equal(allowedRequest({ host: "localhost:4330", origin: "http://localhost:5173" }), true);
  assert.equal(allowedRequest({ host: "127.0.0.1:4330", origin: "https://evil.example" }), false);
  assert.equal(allowedRequest({ host: "127.0.0.1:4330", origin: "null" }), false);
  assert.equal(allowedRequest({ host: "127.0.0.1:4330", origin: "http://localhost.evil.example" }), false);
  assert.equal(allowedRequest({ host: "rebind.evil.example:4330", origin: "http://rebind.evil.example:4330" }), false);
  const dir = mkdtempSync(join(tmpdir(), "cracktro-recv-"));
  const server = serve(dir, 0, { log() {} });
  t.after(() => {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  await new Promise(resolve => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = (name, origin) => fetch(`${base}/${name}`, { method: "POST", body: "x", headers: origin ? { Origin: origin } : {} });
  // fetch() treats Origin as a forbidden header and drops it, so exercise the Origin gate with a raw request.
  const http = await import("node:http");
  const raw = (name, origin) =>
    new Promise((resolve, reject) => {
      const req = http.request(`${base}/${name}`, { method: "POST", headers: { Origin: origin } }, res => {
        res.resume();
        res.on("end", () => resolve(res.statusCode));
      });
      req.on("error", reject);
      req.end("x");
    });
  assert.equal(await raw("evil.json", "https://evil.example"), 403);
  assert.equal(existsSync(join(dir, "evil.json")), false);
  assert.equal(await raw("ok.json", "http://localhost:5173"), 200);
  assert.equal((await send("plain.json")).status, 200);
  assert.equal(readFileSync(join(dir, "plain.json"), "utf8"), "x");
});

test("a split deck's source has one block per deck/<id>.js slide file", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-rank-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "deck"));
  writeFileSync(join(dir, "deck.js"), "window.CracktroDeck.create({ kit: () => ({}) });\n");
  const file = id => `// ${id}\nwindow.CracktroDeck.slide({\n  id: "${id}",\n  build: ({ h }) => {\n    const el = h("section");\n    return { id: "${id}", el, enter() { ${id}(); } };\n  },\n});\n`;
  writeFileSync(join(dir, "deck/b.js"), file("b"));
  writeFileSync(join(dir, "deck/a.js"), file("a"));
  const source = deckSource(dir);
  assert.ok(source.indexOf("// file: deck/a.js") < source.indexOf("// file: deck/b.js"));
  const blocks = deckBlocks(source);
  assert.equal(blocks.length, 2);
  assert.match(sourceOf(blocks, null, "b"), /b\(\);/);
  assert.match(sourceOf(blocks, "enter() { a(); }"), /id: "a"/);
});

test("compact and multiline slide blocks resolve prototype-member names", () => {
  for (const member of ["toString", "constructor", "hasOwnProperty"]) {
    for (const source of [
      `CracktroDeck.slide({ id: "sample", render() { return value.${member}(); } });`,
      `CracktroDeck.slide({\n  id: "sample",\n  render() { return value.${member}(); },\n});`,
    ]) {
      const blocks = deckBlocks(source);
      assert.equal(blocks.length, 1, `${member}: ${source}`);
      assert.match(sourceOf(blocks, null, "sample"), new RegExp(`value\\.${member}\\(\\)`));
      const fingerprint = code => signals([
        rec({ id: "sample", source: { methods: [`return value.${member}();`], kicker: null } }),
      ], [], code).records[0].fingerprint;
      assert.notEqual(fingerprint(source), fingerprint(source.replace(`value.${member}`, "value.changed")));
    }
  }
});

test("signals refuses old and reduced-motion extracts and flags unverified final frames", () => {
  const slides = [{ id: "t", heading: "T", captions: [] }, { id: "s", heading: "S", captions: [] }];
  assert.deepEqual(extractErrors([rec({ id: "t" }), rec()]), []);
  assert.throws(() => signals([rec({ motion: undefined })], slides), /without motion, step-motion or final-frame state \(s\)/);
  assert.throws(() => signals([rec({ final: undefined })], slides), /re-extract/);
  assert.throws(() => signals([rec({ motion: { reduced: true, source: "system" } })], slides), /accessibility review is not a ranking input/);
  const { records } = signals([rec({ id: "t", index: 0, final: "indeterminate" }), rec({ final: "indeterminate", animated: true })], slides);
  assert.deepEqual(records.map(r => [r.final, r.flags.includes("unverified-final")]), [["indeterminate", true], ["indeterminate", true]]);
});

test("a slide whose steps only switch still states is flagged, earns no motion credit and caps encoding", () => {
  const slides = [{ id: "t", heading: "T", captions: [] }, { id: "s", heading: "S", captions: [] }];
  assert.throws(() => signals([rec({ stepMotion: undefined })], slides), /step-motion/);
  const swap = { stepMotion: { changed: 3, moving: 0 }, animated: true };
  const { records } = signals([
    rec({ id: "t", index: 0 }),
    rec(swap),
  ], slides);
  const record = records[1];
  assert.deepEqual(record.stepMotion, { changed: 3, moving: 0 });
  assert.ok(record.flags.includes("still-switch"));
  assert.equal(liveness([record]).live, 0);
  assert.equal(liveness([{ ...record, stepMotion: { changed: 3, moving: 1 } }]).live, 1);
  // CSS transitions are excluded from general motion sampling; a step that moves geometry still counts
  const transition = { ...record, animated: false, stepMotion: { changed: 2, moving: 2 } };
  assert.deepEqual([liveness([transition]).animations, liveness([transition]).live], [1, 1]);
  assert.equal(liveness([{ ...transition, stepMotion: { changed: 2, moving: 0 } }]).animations, 0);
  for (const over of [{ stepMotion: { changed: 3, moving: 1 } }, { stepMotion: { changed: 0, moving: 0 }, steps: 0 }, { stepMotion: null }, { simulation: true }])
    assert.ok(!flags(rec({ ...swap, ...over })).includes("still-switch"), JSON.stringify(over));
  const entry = { id: "s", scores: { ...full, encoding: 2 } };
  assert.match(validate(records, [entry]).join(), /still-switch .* caps encoding at 1, got 2/);
  assert.deepEqual(validate(records, [{ ...entry, scores: { ...full, encoding: 1 }, why: "steps swap stills" }]), []);
});

test("a stored Rank above the still-switch encoding cap is not cached", () => {
  const source = { methods: ["enter() { a(); }"], kicker: null };
  const slide = { id: "s", heading: "S", captions: [], summary: "y" };
  const run = (stepMotion, encoding) => {
    const title = { id: "t", heading: "T", captions: [] };
    const { fingerprint } = signals([rec({ source, stepMotion })], [title, slide], DECK).records[0];
    const rank = { scores: { ...full, encoding }, fingerprint, rubric: RUBRIC };
    return signals([rec({ source, stepMotion })], [title, { ...slide, rank }], DECK).records[0].cached;
  };
  const swap = { changed: 3, moving: 0 };
  assert.equal(run(null, 3), true);
  assert.equal(run(swap, 3), false);
  assert.equal(run(swap, 1), true);
});
