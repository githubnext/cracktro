import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSlides } from "../build/slides.js";
import { checkBandSlides, checkCitationLinks, checkDossier, checkRanks, checkSpatialSlides, checkStories, checkVisualConsistency, defaultPaths, extractStories, load, publicDataWarnings, rankSummary } from "./check.mjs";
import { RUBRIC } from "../build/rank.js";
import { VOCABULARY } from "../build/visualization.js";

const here = p => fileURLToPath(new URL(p, import.meta.url));

test("citation links resolve against the owning slide's ledger, not other slides' evidence", () => {
  const dossiers = [{ where: "one", story: { id: "one", evidence: [
    { id: "excerpt", references: ["paper"], source: "pinned excerpt" },
    { id: "metric", source: "refresh command", value: 0 },
  ] } }];
  const citation = { ref: "paper", evidence: "excerpt", measurement: "metric" };
  const check = entry => checkCitationLinks(dossiers, [{ id: "one", bibliography: [entry] }]);
  assert.deepEqual(check(citation), []);
  assert.match(check({ ...citation, measurement: "excerpt" }).join(), /missing measurement/);
  assert.match(check({ ...citation, evidence: "wrong" }).join(), /unknown evidence/);
  assert.match(checkCitationLinks(dossiers, [{ id: "two", bibliography: [citation] }]).join(), /#one missing citation/);
});

test("CLI help works without a repository or deck and writes nothing", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-story-help-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const flag of ["--help", "-h"]) {
    const result = spawnSync(process.execPath, [here("./check.mjs"), flag], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.match(result.stdout, /Usage: node <skill-dir>\/story\/check\.mjs/);
    for (const option of ["--root", "--deck", "--inventory", "--visuals", "--slides", "--tours", "--mode", "--no-rank", "--publish", "--json", "--help", "-h", "dir-or-file", "deck.json"]) {
      assert.ok(result.stdout.includes(option), option);
    }
    assert.deepEqual(readdirSync(root), []);
  }
});

test("story/check.mjs resolves --root from outside the layout and rejects unknown options", t => {
  const outer = mkdtempSync(join(tmpdir(), "cracktro-story-outer-"));
  const target = mkdtempSync(join(tmpdir(), "cracktro-story-root-"));
  t.after(() => {
    rmSync(outer, { recursive: true, force: true });
    rmSync(target, { recursive: true, force: true });
  });
  mkdirSync(join(target, ".github"), { recursive: true });
  mkdirSync(join(target, "stories"), { recursive: true });
  writeFileSync(join(target, ".github", "cracktro.md"), "---\ndeck: .\nslides: slides.md\nstories: stories\n---\n");
  writeFileSync(join(target, "slides.md"), [
    "### Sample {#sample-slide}", "", "#### Summary", "", "Sample.", "", "#### Keywords", "", "sample", "",
    "#### Captions", "", "- One.", "- Two.", "",
  ].join("\n"));
  writeFileSync(join(target, "stories", "sample.json"), JSON.stringify(valid(), null, 2));

  const ok = spawnSync(process.execPath, [here("./check.mjs"), "--root", target, "--no-rank"], { cwd: outer, encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /1 dossier\(s\), 0 error\(s\)/);

  const unknown = spawnSync(process.execPath, [here("./check.mjs"), "--bogus-flag"], { cwd: outer, encoding: "utf8" });
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /unknown option: --bogus-flag; see --help/);
});

test("the standalone producer schema supplies a valid dossier and the slide vocabulary without a layout", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-story-schema-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [here("./check.mjs"), "--print-schema", ...args], { cwd: root, encoding: "utf8" });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.ok(Buffer.byteLength(result.stdout) <= 10 * 1024, "keep the optional schema smaller than a guide");
  const { example, dossier, visualization } = JSON.parse(result.stdout);
  assert.equal(example.status, "illustrative");
  assert.deepEqual(checkDossier(example), []);
  assert.ok(dossier.layout.some(name => example.layout.startsWith(name)));
  assert.deepEqual(visualization, VOCABULARY);
  assert.deepEqual(readdirSync(root), []);
  assert.notEqual(run("--publish").status, 0, "schema output cannot stand in for validation");
});

test("CLI entry points run through a symlinked skill directory", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-symlink-cli-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const linked = join(root, "skill");
  symlinkSync(here("../"), linked, process.platform === "win32" ? "junction" : "dir");
  const help = spawnSync(process.execPath, [join(linked, "story/check.mjs"), "--help"], { cwd: root, encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage: node <skill-dir>\/story\/check\.mjs/);
  const invalid = spawnSync(process.execPath, [join(linked, "scaffold.mjs"), "--invalid-option"], { cwd: root, encoding: "utf8" });
  assert.notEqual(invalid.status, 0, "invalid scaffold arguments must not silently succeed");
  assert.ok(invalid.stdout || invalid.stderr, "the CLI should report the invalid argument");
});

const valid = () => ({
  id: "sample-slide",
  spatial: { candidate: false, reason: "Compare exact counts." },
  workflows: ["sample"],
  status: "measured",
  intent: {
    source: "frontmatter",
    provenance: ".github/workflows/sample.md intent:",
    problem: "Stale docs confuse new contributors.",
    outcome: "Docs match shipped behaviour.",
    mechanism: "Daily run diffs merged PRs against docs and opens a PR.",
    beneficiaries: "New contributors.",
    success: ["Doc PRs merge (implicit)"],
    evolution: [],
    questions: ["Do its doc PRs merge?"],
  },
  evidence: [
    { id: "e1", level: "mechanism", claim: "Opens at most one PR per run", source: ".github/workflows/sample.md safe-outputs" },
    { id: "e2", level: "outcome", claim: "9 of 12 PRs merged", value: "9/12", source: "refresh/sample.md §4", window: "2026-10-01..2026-10-30", snapshot: "2026-10-31", uncertainty: "small n" },
  ],
  narrative: {
    patterns: ["accumulation", "struggle"],
    thesis: "Most of its small doc fixes merge; the ones that do not touch generated pages.",
    structure: "tension",
    techniques: ["juxtaposition", "specificity"],
    beats: [
      { assertion: "It proposes one small fix per run.", evidence: ["e1"], visual: "single PR card" },
      { assertion: "Three in four fixes merge.", evidence: ["e2"], visual: "annotated bar" },
    ],
    limits: ["3 PRs closed unmerged"],
  },
  concepts: [
    { stars: 5, name: "Bar", metaphor: "none", mechanics: "annotated bar", scores: { intent: 3, mapping: 3, evidence: 3, surprise: 1, comprehension: 3, originality: 1, feasibility: 3 } },
    {
      stars: 7,
      name: "Tailor",
      metaphor: "tailoring",
      mechanics: "hems shorten as docs fit",
      scores: { intent: 3, mapping: 2, evidence: 2, surprise: 2, comprehension: 2, originality: 3, feasibility: 3 },
      selected: true,
      rationale: "Fit is the intent; beats bar on surprise.",
    },
    { stars: 9, name: "Tide", metaphor: "tides", mechanics: "drag the tide", scores: { intent: 2, mapping: 1, evidence: 2, surprise: 3, comprehension: 1, originality: 3, feasibility: 2 } },
  ],
  metaphor: {
    world: "Tailoring",
    mapping: [
      { source: "merged PR", target: "alteration" },
      { source: "doc page", target: "garment" },
      { source: "code change", target: "body change" },
    ],
    mechanics: ["animation: seams close as PRs merge", "evidence: each stitch opens its PR excerpt"],
  },
  layout: "Measured chart that animates into evidence",
  interaction: "click a stitch to drill into its PR",
  band: { id: "docs", role: "opens the docs band" },
  review: {
    stage: "plan",
    reviewer: "editor",
    scores: { intent: 3, mechanism: 3, grounding: 3, significance: 2, metaphor: 2, delight: 2, visual: 2, originality: 3, honesty: 3, coherence: 2 },
    notes: "ok",
    tests: { removal: "story stands on the merge rate", substitution: "tailoring needs a fit target", causality: "no causal claims" },
  },
  reconsider: ["merge rate falls below half"],
});

const errorsOf = mutate => {
  const d = valid();
  mutate(d);
  return checkDossier(d).join("\n");
};

test("a complete dossier passes", () => {
  assert.deepEqual(checkDossier(valid()), []);
});

test("the construction gate enforces the 70 floor, 85+ distribution, and boringness rule", () => {
  const scores = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };
  const nearTarget = { ...scores, thesis: 2, arc: 2, voice: 2 };
  const slides = [
    { id: "opening" },
    { id: "low", rank: { rubric: RUBRIC, scores: { ...nearTarget, voice: 3, focus: 2, evidence: 2 } } },
    { id: "near-target", rank: { rubric: RUBRIC, scores: nearTarget } },
    { id: "stale", rank: { rubric: RUBRIC - 1, scores } },
    { id: "locked", frozen: "reviewed record" },
  ];
  assert.deepEqual(checkRanks(slides), [
    "#opening: missing Rank (run story/rank.mjs and store a score of at least 70)",
    `#stale: stale Rank rubric ${RUBRIC - 1} (current rubric is ${RUBRIC})`,
    "Story Rank target distribution: 0/2 slides score at least 85; need 2/2 (80%)",
  ]);
  assert.deepEqual(checkRanks([{ id: "passing", rank: { rubric: RUBRIC, scores } }]), []);
  const minority = { ...scores, thesis: 2, arc: 2, focus: 2, encoding: 2, evidence: 2 };
  assert.deepEqual(checkRanks([
    { id: "target-1", rank: { rubric: RUBRIC, scores } },
    { id: "target-2", rank: { rubric: RUBRIC, scores } },
    { id: "target-3", rank: { rubric: RUBRIC, scores } },
    { id: "target-4", rank: { rubric: RUBRIC, scores } },
    { id: "minority", rank: { rubric: RUBRIC, scores: minority } },
  ]), []);
  assert.match(checkRanks([
    { id: "low", rank: { rubric: RUBRIC, scores: { thesis: 2, arc: 2, focus: 2, encoding: 2, evidence: 2, voice: 2, memorability: 2 } } },
  ]).join(), /below the required 70/);
  const definition = { "slide-type": "definition" };
  assert.deepEqual(checkRanks([{ id: "term", visualization: definition }]), []);
  assert.deepEqual(checkRanks([{ id: "term", visualization: definition, rank: { rubric: RUBRIC, scores } }]), ["#term: definition slides are exempt from Story Rank; remove the Rank field"]);
  assert.equal(rankSummary([{ id: "term", visualization: definition, rank: { rubric: RUBRIC, scores: { ...scores, thesis: 0 } } }]).min, null);
  assert.match(checkRanks([{ id: "generic", rank: { rubric: RUBRIC, total: 100, scores: { ...scores, memorability: 1 } } }])[0], /#generic: boringness 2\/3/);
});

test("public all-illustrative decks without refresh plans warn, and Rank reports aggregate scores", () => {
  const illustrative = [{ story: { status: "illustrative" } }, { story: { status: "illustrative" } }];
  assert.match(publicDataWarnings(illustrative, "PUBLIC", []).join("\n"), /entirely ILLUSTRATIVE and has no refresh\/\*\.md plan/);
  assert.deepEqual(publicDataWarnings(illustrative, "PRIVATE", []), []);
  assert.deepEqual(publicDataWarnings(illustrative, "PUBLIC", ["measured.md"]), []);
  assert.deepEqual(publicDataWarnings([{ story: { status: "measured" } }], "PUBLIC", []), []);
  const slides = [
    { id: "low", rank: { rubric: RUBRIC, scores: { thesis: 2, arc: 2, focus: 2, encoding: 3, evidence: 2, voice: 3, memorability: 3 } } },
    { id: "high", rank: { rubric: RUBRIC, scores: { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 } } },
    { id: "frozen", frozen: "reviewed", rank: { rubric: RUBRIC, scores: {} } },
  ];
  assert.deepEqual(rankSummary(slides), {
    min: 78.8,
    median: 89.4,
    below: [],
    belowTarget: ["low"],
    targetCount: 1,
    targetRequired: 2,
    targetShare: 0.5,
    distributionPass: false,
    boringnessFailures: [],
  });
});

test("causal claims need attributed impact evidence", () => {
  assert.match(
    errorsOf(d => (d.narrative.thesis = "Docs improved because of the workflow.")),
    /thesis makes a causal claim/
  );
  assert.match(
    errorsOf(d => (d.narrative.beats[1].assertion = "Merges prevented confusion.")),
    /beats\[1\]: causal assertion/
  );
  assert.match(
    errorsOf(d => (d.evidence[1].level = "impact")),
    /impact needs attribution/
  );
  const ok = errorsOf(d => {
    d.evidence[1].level = "impact";
    d.evidence[1].attribution = "PR footer gh-aw-workflow-id";
    d.narrative.beats[1].assertion = "Merges led to accurate pages.";
  });
  assert.equal(ok, "");
});

test("implied causal markers are checked and malformed beat evidence stays diagnostic", () => {
  for (const thesis of [
    "The change worked, so more fixes merged.",
    "More fixes merged as the issue got smaller.",
    "Since the issue got smaller, more fixes merged.",
    "Once the issue got smaller, more fixes merged.",
  ]) {
    assert.match(errorsOf(d => (d.narrative.thesis = thesis)), /thesis makes a causal claim/);
  }
  const malformed = valid();
  malformed.narrative.beats[1].assertion = "Merges led to fewer errors.";
  malformed.narrative.beats[1].evidence = "e2";
  const errors = checkDossier(malformed).join("\n");
  assert.match(errors, /cite at least one evidence id/);
  assert.match(errors, /causal assertion must cite impact evidence/);
});

test("evidence must be windowed and beats must cite the ledger", () => {
  assert.match(
    errorsOf(d => delete d.evidence[1].window),
    /a value needs window and snapshot/
  );
  assert.match(
    errorsOf(d => (d.narrative.beats[0].evidence = ["e9"])),
    /unknown evidence id e9/
  );
  assert.match(
    errorsOf(d => (d.evidence = [d.evidence[0]])),
    /measured dossier needs/
  );
  assert.match(
    errorsOf(d => (d.narrative.limits = [])),
    /limits/
  );
});

test("creative exploration needs three distinct concepts and one coherent selection", () => {
  assert.match(
    errorsOf(d => d.concepts.pop()),
    /at least three creative concepts/
  );
  assert.match(
    errorsOf(d => (d.concepts[2].metaphor = "tailoring")),
    /distinct metaphor worlds/
  );
  assert.match(
    errorsOf(d => (d.concepts[2].selected = true)),
    /exactly one concept/
  );
  assert.match(
    errorsOf(d => (d.metaphor.world = "sewing")),
    /must match the selected concept/
  );
  assert.match(
    errorsOf(d => (d.metaphor.world = "none")),
    /must match the selected concept/
  );
  assert.match(
    errorsOf(d => {
      d.concepts[1].metaphor = "none";
      d.metaphor.world = "tailoring";
    }),
    /must match the selected concept/
  );
  assert.match(
    errorsOf(d => (d.metaphor.mechanics = ["animation: a", "animation: b"])),
    /mechanics\[\] needs at least two/
  );
  assert.match(
    errorsOf(d => (d.concepts[1].scores.mapping = 0)),
    /selected concept scores 0/
  );
});

test("editorial review gates publication", () => {
  assert.match(
    errorsOf(d => (d.review.scores.delight = 0)),
    /review blocks publication/
  );
  assert.match(
    errorsOf(d => (d.review.scores.honesty = 1)),
    /honesty must be at least 2/
  );
  assert.match(
    errorsOf(d => delete d.review.tests.substitution),
    /tests\.substitution/
  );
  assert.match(
    errorsOf(d => delete d.review.stage),
    /review\.stage/
  );
  assert.match(
    errorsOf(d => (d.review.reviewer = "me")),
    /review\.reviewer/
  );
  const persisted = valid();
  persisted.review.reviewer = "self";
  assert.deepEqual(checkDossier(persisted, "p", { persisted: true }), []);
  assert.match(checkDossier(persisted, "p", { persisted: true, publish: true }).join("\n"), /publication needs review\.stage "slide"/);
  persisted.review.stage = "slide";
  const res = checkStories([{ story: persisted, where: "p", persisted: true }]);
  assert.deepEqual(res.errors, []);
  assert.match(res.warnings.join("\n"), /not done by a fresh editor/);
});

test("layout uses the slide-patterns archetype vocabulary", () => {
  assert.match(
    errorsOf(d => (d.layout = "a nice chart")),
    /layout must be/
  );
  assert.equal(
    errorsOf(d => (d.layout = "Dense canvas grid: 2,161 file dots")),
    ""
  );
  assert.equal(
    errorsOf(d => (d.layout = "custom: a stage with a prompt book")),
    ""
  );
  assert.match(
    errorsOf(d => (d.layout = "custom")),
    /custom layout needs a pattern name/
  );
});

test("context evidence is allowed but causal wording beyond the basic verbs is caught", () => {
  assert.equal(
    errorsOf(d => d.evidence.push({ id: "e3", level: "context", claim: "40% of files have a logger", source: "grep" })),
    ""
  );
  assert.match(
    errorsOf(d => (d.narrative.thesis = "The workflow drove doc accuracy up.")),
    /thesis makes a causal claim/
  );
});

test("deck inventory rejects reused metaphors unless they are motifs, and checks bands", () => {
  const a = valid();
  const b = valid();
  b.id = "other-slide";
  const res = checkStories([
    { story: a, where: "a" },
    { story: b, where: "b" },
  ]);
  assert.match(res.errors.join("\n"), /metaphor world "Tailoring" already used by sample-slide/);
  assert.match(res.warnings.join("\n"), /layout archetype "Measured chart that animates into evidence" already used by sample-slide in band docs/);
  const planned = { thesis: "t", motifs: ["tailoring"], bands: [{ id: "docs", arc: "a", slides: ["sample-slide", "other-slide"] }] };
  const pair = [
    { story: a, where: "a" },
    { story: b, where: "b" },
  ];
  assert.match(checkStories(pair, planned).errors.join("\n"), /layout archetype "Measured chart that animates into evidence" already used by sample-slide in band docs/);
  planned.bands[0].layoutRepeats = { "Measured chart that animates into evidence": "Before/after of the same metric." };
  assert.doesNotMatch(checkStories(pair, planned).errors.join("\n"), /layout archetype/);
  delete planned.bands[0].layoutRepeats;
  const chart = a.layout;
  a.layout = "custom: prompt book stage";
  b.layout = "Custom: Prompt book stage: second act";
  assert.doesNotMatch(checkStories(pair, planned).errors.join("\n"), /layout archetype/);
  b.layout = "custom: prompt book stage";
  assert.match(checkStories(pair, planned).errors.join("\n"), /layout archetype "custom: prompt book stage" already used by sample-slide in band docs/);
  planned.bands[0].layoutRepeats = { "custom: prompt book stage": "Two acts of the same play." };
  assert.doesNotMatch(checkStories(pair, planned).errors.join("\n"), /layout archetype/);
  delete planned.bands[0].layoutRepeats;
  a.layout = chart;
  b.layout = "Stepped timeline and crew clusters: the same review, one beat per key";
  const deck = { thesis: "t", motifs: ["tailoring"], bands: [{ id: "docs", arc: "a", slides: ["sample-slide", "other-slide"] }] };
  const withMotif = checkStories(
    [
      { story: a, where: "a" },
      { story: b, where: "b" },
    ],
    deck
  );
  assert.deepEqual(withMotif.errors, []);
  assert.match(withMotif.warnings.join("\n"), /adjacent sample-slide and other-slide share primary pattern accumulation/);
  const missing = checkStories([{ story: a, where: "a" }], { thesis: "t", bands: [{ id: "ops", arc: "a", slides: [] }] });
  assert.match(missing.errors.join("\n"), /band docs is not in deck.json/);
});

test("empty dossier sets fail and deck bands retain non-dossier slides while checking known membership", () => {
  assert.match(checkStories([]).errors.join("\n"), /no story dossiers loaded/);
  const a = valid();
  const b = valid();
  b.id = "other-slide";
  b.band.id = "ops";
  const res = checkStories(
    [
      { story: a, where: "a" },
      { story: b, where: "b" },
    ],
    {
      thesis: "t",
      bands: [
        { id: "docs", arc: "a", slides: ["title-slide", "sample-slide", "other-slide"] },
        { id: "ops", arc: "b", slides: ["other-slide"] },
      ],
    }
  );
  assert.match(res.errors.join("\n"), /other-slide: listed in deck\.json band docs/);
  assert.match(res.warnings.join("\n"), /slide title-slide has no story dossier/);
  assert.doesNotMatch(res.errors.join("\n"), /title-slide/);
});

test("planned band length alone does not warrant padding or splitting", () => {
  const a = valid();
  const sizeWarnings = slides => {
    const deck = { thesis: "t", bands: [{ id: "docs", arc: "a", slides }, { id: "title", arc: "t", solo: true, slides: ["title-slide"] }] };
    return checkStories([{ story: a, where: "a" }], deck).warnings.filter(w => /main-line slides per band/.test(w));
  };
  assert.deepEqual(sizeWarnings(["sample-slide", "x"]), []);
  assert.deepEqual(sizeWarnings(["sample-slide", "a", "b", "c", "d", "e", "f", "g"]), []);
  assert.deepEqual(sizeWarnings(["sample-slide", "x", "y"]), []);
  assert.deepEqual(sizeWarnings(["sample-slide", "a", "b", "c", "d", "e", "f"]), []);
});

test("canonical slides require solo title/finale bands and expose stale band ids", () => {
  const slides = [{ id: "opening" }, { id: "sample-slide" }, { id: "finale" }];
  const deck = {
    bands: [
      { id: "title", solo: true, slides: ["opening"] },
      { id: "docs", slides: ["sample-slide", "removed-slide"] },
      { id: "finale", solo: true, slides: ["finale"] },
    ],
  };
  assert.deepEqual(checkBandSlides(deck, slides), {
    errors: [],
    warnings: ["deck.json: band docs names unknown slide id: removed-slide"],
  });
  for (const id of ["opening", "finale"]) {
    const band = deck.bands.find(b => b.slides.includes(id));
    band.solo = false;
    assert.match(checkBandSlides(deck, slides).errors.join("\n"), new RegExp(`${id} must be the only slide`));
    band.solo = true;
    band.slides.push("sample-slide");
    assert.match(checkBandSlides(deck, slides).errors.join("\n"), new RegExp(`${id} must be the only slide`));
    band.slides.pop();
    const omitted = { bands: deck.bands.filter(b => b !== band) };
    assert.match(checkBandSlides(omitted, slides).errors.join("\n"), new RegExp(`${id} must be the only slide`));
  }
  const duplicate = { bands: [...deck.bands, { id: "extra", solo: true, slides: ["opening"] }] };
  assert.match(checkBandSlides(duplicate, slides).errors.join("\n"), /opening must be the only slide/);
  assert.match(checkBandSlides(deck, [...slides.slice(0, -1), { id: "make-it-yours" }]).errors.join("\n"), /make-it-yours must be the only slide/);
  assert.deepEqual(checkBandSlides({ bands: [{ slides: null }] }, []), { errors: [], warnings: [] });
});

test("named title and finale bands enforce solo membership in dossier-only checks", () => {
  for (const id of ["title", "finale"]) {
    const band = { id, arc: "Bookend.", slides: [id] };
    const deck = { thesis: "t", bands: [band] };
    const check = () => checkStories([{ story: valid(), where: "sample" }], deck).errors.join("\n");
    assert.match(check(), new RegExp(`band ${id} must contain exactly one slide and set solo: true`));
    band.solo = true;
    assert.doesNotMatch(check(), /must contain exactly one slide/);
    band.slides.push("sample-slide");
    assert.match(check(), /must contain exactly one slide/);
  }
});

test("inventory tolerates malformed narrative patterns", () => {
  const malformed = valid();
  malformed.narrative.patterns = "not-an-array";
  const result = checkStories([{ story: malformed, where: "malformed" }]);
  assert.match(result.errors.join("\n"), /narrative\.patterns must be/);
  assert.equal(result.inventory[0].patterns, "");
});

test("default story targets belong to the host layout, never the installed skill", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-stories-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  const layout = join(root, ".github", "cracktro.md");
  writeFileSync(layout, "---\ndeck: public/talk\nserve: public\n---\n");
  assert.deepEqual(defaultPaths(root), []);
  const result = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no host story dossiers configured/);
  assert.match(result.stdout, /0 dossier\(s\), 0 error\(s\), 0 warning\(s\)/);
  assert.equal(result.stderr, "");
  const stories = join(root, "public", "talk", "stories");
  mkdirSync(stories, { recursive: true });
  assert.deepEqual(defaultPaths(root), []);
  writeFileSync(join(stories, "sample.json"), JSON.stringify(valid()));
  assert.deepEqual(defaultPaths(root), [stories]);
  writeFileSync(layout, "---\ndeck: public/talk\nserve: public\nstories: research\n---\n");
  assert.deepEqual(defaultPaths(root), [join(root, "research")]);
  const missing = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(missing.status, 1, missing.stderr);
  assert.match(missing.stderr, /Story source does not exist: .*research.*mkdir -p .*seed its dossiers/);
  assert.doesNotMatch(missing.stderr, /ENOENT|stat/);
  mkdirSync(join(root, "research"));
  writeFileSync(join(root, "research", "sample.json"), JSON.stringify(valid()));
  writeFileSync(join(root, "research", "deck.json"), JSON.stringify({
    thesis: "Small fixes keep documentation current.",
    bands: [{ id: "docs", arc: "Review and merge a fix.", slides: ["sample-slide"] }],
  }));
  const configured = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(configured.status, 0, configured.stderr);
  assert.match(configured.stdout, /1 dossier\(s\), 0 error\(s\)/);
  assert.doesNotMatch(configured.stderr, /cli-vs-mcp|daily-improvers|road-to-ga/);
  writeFileSync(layout, "---\ndeck: public/talk\nserve: public\nstories: research/sample.json\n---\n");
  assert.deepEqual(defaultPaths(root), [join(root, "research", "sample.json"), join(root, "research", "deck.json")]);
  const single = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(single.status, 0, single.stderr);
  assert.doesNotMatch(single.stdout, /deck-wide checks skipped/);
  rmSync(join(root, "research", "deck.json"));
  const standalone = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(standalone.status, 0, standalone.stderr);
  assert.match(standalone.stdout, /deck-wide checks skipped/);
  writeFileSync(join(root, "research", "sample.json"), JSON.stringify({ id: "invalid" }));
  const invalid = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(invalid.status, 1, invalid.stderr);
});

test("default checks include refresh story blocks and --publish requires slide review", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-refresh-stories-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: public/talk\nserve: public\n---\n");
  const refresh = join(root, "public", "talk", "refresh");
  mkdirSync(refresh, { recursive: true });
  writeFileSync(join(refresh, "sample.md"), `# Refresh\n\n## Story\n\n\`\`\`json story\n${JSON.stringify(valid(), null, 2)}\n\`\`\`\n`);
  assert.deepEqual(defaultPaths(root), [refresh]);

  const result = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 dossier\(s\), 0 error\(s\)/);
  assert.match(result.stderr, /plan review is not publication-ready/);
  assert.ok(result.stdout.includes(realpathSync(refresh)), result.stdout);

  const publish = spawnSync(process.execPath, [here("./check.mjs"), "--publish"], { cwd: root, encoding: "utf8" });
  assert.equal(publish.status, 1, publish.stderr);
  assert.match(publish.stderr, /publication needs review\.stage "slide"/);
});

test("refresh plans replace duplicate scratch dossiers and ignore other JSON files", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-promoted-story-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: public/talk\nserve: public\n---\n");
  const refresh = join(root, "public", "talk", "refresh");
  const scratch = join(root, ".cracktro-work", "stories");
  mkdirSync(refresh, { recursive: true });
  mkdirSync(scratch, { recursive: true });
  const story = valid();
  writeFileSync(join(refresh, "sample.md"), `# Refresh\n\n## Story\n\n\`\`\`json story\n${JSON.stringify(story, null, 2)}\n\`\`\`\n`);
  writeFileSync(join(refresh, "data.json"), "{not a story dossier");
  writeFileSync(join(scratch, "sample-slide.json"), JSON.stringify(story));

  assert.deepEqual(defaultPaths(root), [scratch, refresh]);
  const refreshOnly = load([refresh]);
  assert.deepEqual(refreshOnly.errors, []);
  assert.equal(refreshOnly.dossiers.length, 1);

  const result = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /warning: stale scratch dossier .*\.cracktro-work[\\/]stories[\\/]sample-slide\.json; delete it/);
  assert.match(result.stdout, /1 dossier\(s\), 0 error\(s\)/);
  assert.doesNotMatch(result.stderr, /duplicate slide id|invalid JSON/);
});

test("story lint rejects a repeated band title from slides alone even without rank checks", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-band-title-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "slides.md");
  const slide = (heading, id, summary) => [
    `### ${heading} {#${id}}`, "", "#### Summary", "", summary, "", "#### Keywords", "", "tokens", "",
    "#### Captions", "", "- How long?", "- One hour.", "",
  ].join("\n");
  writeFileSync(file, slide("Security", "header", "Band header (Security): Token lifetimes.") +
    slide("Security — tokens expire", "tokens", "Tokens last one hour."));
  const result = spawnSync(process.execPath, [here("./check.mjs"), "--slides", file, "--no-rank"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /#tokens: heading starts with band title "Security"/);
  assert.doesNotMatch(result.stderr, /#header:/);
});

test("the Rank gate runs by default and --no-rank explicitly bypasses it", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-rank-gate-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  mkdirSync(join(root, "public", "talk"), { recursive: true });
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: public/talk\nslides: public/talk/slides.md\nserve: public\n---\n");
  writeFileSync(join(root, "public", "talk", "slides.md"), [
    "### Opening {#opening}", "", "#### Summary", "", "Open the story.", "", "#### Keywords", "", "opening", "",
    "#### Captions", "", "- Open.", "- Welcome.", "",
  ].join("\n"));
  const run = (...args) => spawnSync(process.execPath, [here("./check.mjs"), ...args], { cwd: root, encoding: "utf8" });
  const blocked = run();
  assert.equal(blocked.status, 1, blocked.stdout + blocked.stderr);
  assert.match(blocked.stderr, /#opening: missing Rank/);
  const skipped = run("--no-rank");
  assert.equal(skipped.status, 0, skipped.stdout + skipped.stderr);
  assert.match(skipped.stdout, /Rank gate disabled by --no-rank/);
  assert.match(skipped.stdout, /story ranks: min n\/a, median n\/a, unranked 1/);
});

test("a malformed layout-selected slide manifest fails the default and explicit checks", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-invalid-slides-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  const file = join(root, "public", "talk", "slides.md");
  mkdirSync(join(root, "public", "talk"), { recursive: true });
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: public/talk\nslides: public/talk/slides.md\n---\n");
  writeFileSync(file, [
    "### Opening {#opening}", "", "#### Summary", "", "Open the story.", "", "#### Keywords", "", "opening", "",
    "#### Captions", "", "- Open.", "- Welcome.", "", "#### Visualization", "analytical-intent: unknown",
  ].join("\n"));
  const run = (...args) => spawnSync(process.execPath, [here("./check.mjs"), ...args], { cwd: root, encoding: "utf8" });
  for (const result of [run(), run("--slides", file)]) {
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.ok(result.stderr.includes(file), result.stderr);
    assert.match(result.stderr, /analytical-intent/);
  }
});

test("empty default dossier directories fall through to populated scratch stories", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-scratch-stories-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  const layout = join(root, ".github", "cracktro.md");
  writeFileSync(layout, "---\ndeck: deck\nstories: stories\n---\n");
  for (const dir of ["stories", "deck/stories", ".cracktro-work/stories"]) mkdirSync(join(root, dir), { recursive: true });
  writeFileSync(join(root, "deck/stories/README.md"), "# Dossiers go here\n");
  const scratch = join(root, ".cracktro-work/stories");
  writeFileSync(join(scratch, "sample.json"), JSON.stringify(valid()));
  assert.deepEqual(defaultPaths(root), [scratch]);
  const result = spawnSync(process.execPath, [here("./check.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`story sources: ${realpathSync(scratch)}`), result.stdout);
  writeFileSync(join(root, "deck/stories/sample.json"), JSON.stringify(valid()));
  assert.deepEqual(defaultPaths(root), [join(root, "deck/stories")]);
  writeFileSync(join(root, "stories/sample.json"), "{bad json");
  assert.deepEqual(defaultPaths(root), [join(root, "stories")], "invalid dossiers must not be silently skipped");
});

test("--deck selects standalone dossiers and validates bookend bands without a layout", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-selected-deck-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const deck = join(root, "talk");
  const stories = join(deck, "stories");
  mkdirSync(stories, { recursive: true });
  writeFileSync(join(stories, "sample.json"), JSON.stringify(valid()));
  writeFileSync(join(deck, "slides.md"), [
    "### Opening {#opening}", "", "#### Summary", "", "Open the story.", "", "#### Keywords", "", "opening", "",
    "#### Captions", "", "- Open.", "- Welcome.", "",
    "### Sample {#sample-slide}", "", "#### Summary", "", "Small fixes.", "", "#### Keywords", "", "docs", "",
    "#### Captions", "", "- Small fixes.", "- Keep them small.", "",
    "### Finale {#finale}", "", "#### Summary", "", "The closing thought.", "", "#### Keywords", "", "closing", "",
    "#### Captions", "", "- Thank you.", "- The closing thought.", "",
  ].join("\n"));
  const inventory = {
    thesis: "Small fixes.",
    bands: [
      { id: "title", arc: "Open.", solo: true, slides: ["opening"] },
      { id: "docs", arc: "The fix.", slides: ["sample-slide", "deleted"] },
      { id: "finale", arc: "Close.", solo: true, slides: ["finale"] },
    ],
  };
  const inventoryFile = join(stories, "deck.json");
  writeFileSync(inventoryFile, JSON.stringify(inventory));
  const run = (...args) => spawnSync(process.execPath, [here("./check.mjs"), "--deck", deck, "--no-rank", ...args], { cwd: root, encoding: "utf8" });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`story sources: ${stories}`), result.stdout);
  assert.match(result.stderr, /band docs names unknown slide id: deleted/);
  inventory.bands.shift();
  writeFileSync(inventoryFile, JSON.stringify(inventory));
  const invalid = run();
  assert.equal(invalid.status, 1, invalid.stderr);
  assert.match(invalid.stderr, /opening must be the only slide in its own solo: true band/);
  const json = run("--visuals", "--json");
  assert.equal(json.status, 0, json.stderr);
  assert.equal(JSON.parse(json.stdout).total, 3);
  assert.equal(spawnSync(process.execPath, [here("./check.mjs"), "--deck"], { cwd: root, encoding: "utf8" }).status, 1);
  writeFileSync(join(stories, "sample.json"), "");
  const empty = run();
  assert.equal(empty.status, 1);
  assert.ok(empty.stderr.includes(stories), empty.stderr);
});

test("persisted Markdown story blocks are extracted", () => {
  const md = '# Refresh\n\n## Story\n\n```json story\n{"id":"x"}\n```\n\n```json\n{"id":"ignored"}\n```\n';
  assert.deepEqual(extractStories(md), ['{"id":"x"}\n']);
});

test("explicit dossier-only examples are independent of an unrelated host's canonical slides", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-independent-stories-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  const slides = join(root, "slides.md");
  writeFileSync(join(root, ".github", "cracktro.md"), `---\ndeck: talk\nslides: ${slides}\n---\n`);
  writeFileSync(slides, "### Opening {#opening}\n\n#### Visualization\nanalytical-intent: unknown\n");
  const result = spawnSync(process.execPath, [here("./check.mjs"), "--no-rank", here("./examples/")], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /5 dossier\(s\), 0 error\(s\)/);
  assert.match(result.stderr, /note: slide checks skipped:/);
});

test("shipped examples pass", () => {
  const loaded = load([here("./examples/")]);
  const res = checkStories(loaded.dossiers, loaded.deck);
  assert.deepEqual([...loaded.errors, ...res.errors], []);
  assert.ok(load([here("./examples/")]).dossiers.length >= 3, "examples cover several workflows");
});

test("SKILL.md routes to the storytelling guides, which keep their research references", () => {
  assert.match(readFileSync(here("../SKILL.md"), "utf8"), /`storytelling\.md`/);
  const hub = readFileSync(here("../storytelling.md"), "utf8");
  for (const guide of new Set(hub.match(/story-[a-z]+\.md/g))) assert.ok(existsSync(here(`../${guide}`)), guide);
  const craft = readFileSync(here("../story-craft.md"), "utf8");
  for (const ref of ["classics.mit.edu/Aristotle/poetics", "10.1017/9781009208932.008", "resonatebook.com", "10.1109/TVCG.2010.179", "idl.uw.edu/papers/narrative", "10.1007/978-1-4419-8279-7", "mastersofscale.com/brian-chesky"])
    assert.ok(craft.includes(ref), ref);
  assert.match(craft, /\]\(survey-design\.md\)/);
  const survey = readFileSync(here("../survey-design.md"), "utf8");
  for (const ref of [
    "pewresearch.org/writing-survey-questions", "10.1038/s44271-025-00234-5",
    "pubmed.ncbi.nlm.nih.gov/20516358", "10.1016/j.compedu.2020.103818",
  ])
    assert.ok(survey.includes(ref), ref);
});

test("storytelling chooses one deck-level skin from story and presentation context before slide concepts", () => {
  const hub = readFileSync(here("../storytelling.md"), "utf8");
  assert.match(hub, /\| 5 \| Choose the deck's skin to fit its story, topic and conference context \| `theme-skins\.md`/);
  assert.match(hub, /suits its topic, audience and presentation setting, including a named conference/);
  assert.match(hub, /For an existing deck, inherit its skin unless the user asks for a deck-wide change; never choose a different skin per slide/);
  assert.match(readFileSync(here("../story-review.md"), "utf8"), /\*\*Skin fit\*\*:/);
  assert.ok(hub.indexOf("| 5 | Choose the deck's skin") < hub.indexOf("| 6 | Choose snapshot or live delivery"), "choose the skin before slide concepts");
  assert.ok(existsSync(here("../theme-skins.md")), "skin selection guide exists");
});

test("story and one-slide producer prompts turn simulation-worthy metaphors into working models", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8");
  const fit = read("story-delight.md").split("## Simulation fit\n")[1]?.split("\n## ")[0];
  assert.ok(fit, "provide a dedicated concept selection guide");
  assert.match(fit, /include a simulation-backed concept/);
  assert.match(fit, /build the simulation in stage 7/);
  assert.match(fit, /\]\(simulator-catalog\.md#model-catalog\)/);
  assert.match(fit, /\]\(simulation\/SKILL\.md\)/);
  for (const guide of ["storytelling.md", "remake-card.md"])
    assert.match(read(guide), /\]\(story-delight\.md#simulation-fit\)/, guide);
});

test("paper illustrations route producers and scientific reviewers to reader-facing math evidence", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8");
  const paper = read("paper/SKILL.md");
  const math = paper.split("### Explain the math\n")[1]?.split("\n### ")[0];
  assert.ok(math, "provide the producer card's linked math instructions");
  assert.match(read("remake-card.md"), /\]\(paper\/SKILL\.md#explain-the-math\)/);
  assert.match(math, /CracktroDeck\.explain\(\{ title, steps \}\)/);
  assert.match(math, /exact equation[\s\S]*displayed inputs/);
  assert.match(paper, /^\| numbers \| .*Show the math.*cited passage.*displayed result/m);
});

test("child-sessions.md preloads name existing guides and sections", () => {
  const guide = readFileSync(here("../child-sessions-roles.md"), "utf8");
  for (const doc of ["SKILL.md", "default-deck.md", "story-rank.md", "storytelling.md", "update.md"])
    assert.match(readFileSync(here(`../${doc}`), "utf8"), /child-sessions\.md/, doc);
  const rows = guide.split("\n").filter(l => /^\| [A-Z][^|]+ \| [^|]+ \| `/.test(l));
  assert.ok(rows.length >= 10, "role table");
  for (const row of rows) {
    const preload = row.split(" | ")[2];
    for (const m of preload.matchAll(/`([\w/-]+\.md)`((?: §[^;`|]+?(?:,|(?=;|$)))*)/g)) {
      assert.ok(existsSync(here(`../${m[1]}`)), m[1]);
      const headings = readFileSync(here(`../${m[1]}`), "utf8").split("\n").filter(l => l.startsWith("#"));
      for (const s of m[2].split("§").slice(1).map(x => x.replace(/,\s*$/, "").trim()))
        assert.ok(headings.some(h => h.includes(s)), `${m[1]} §${s}`);
    }
  }
  assert.match(guide, /Preserve the hero\/title slide and every band-title slide/);
  assert.match(guide, /verify it against the delivered data plan/);
});

test("one-slide preloads stay bounded without dropping verification or duplicating the vocabulary", () => {
  const guide = readFileSync(here("../child-sessions-roles.md"), "utf8");
  const preload = role => guide.split("\n").find(line => line.startsWith(`| ${role} |`)).split(" | ")[2];
  assert.equal(preload("Slide producer"), "`remake-card.md`");
  assert.equal(preload("Rank reviewer"), "`story-rank.md` §Rubric, §Flags");
  const card = readFileSync(here("../remake-card.md"), "utf8");
  assert.ok(Buffer.byteLength(card) <= 10 * 1024, "keep the producer preload within 10 KiB");
  assert.match(card, /Notes is `illustrative` only when notes disclose that synthetic data, otherwise omit it/);
  assert.match(card, /story\/check\.mjs" --print-schema/);
  for (const check of ["rank-total", "node-check", "story-check", "evidence", "walk", "smoke", "overflow", "diagnose", "shoot-light", "shoot-dark"])
    assert.ok(card.includes(check), `${check} checklist item`);
  const template = guide.split("## Brief template\n")[1].split("## Pipeline\n")[0];
  assert.ok(Buffer.byteLength(template) <= 3 * 1024, "keep reusable material out of the kickoff");
  assert.doesNotMatch(template, /quantile-dotplot|verify\/shoot\.mjs/);
});

test("producer guidance preserves scaffolded slide modules", () => {
  for (const file of ["remake-card.md", "child-sessions-handoff.md"]) {
    const guide = readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
    assert.match(guide, /stub `deck\/<id>\.js` already exists; overwrite or edit it in place/, file);
    assert.match(guide, /Never delete a file `index\.html` loads/, file);
  }
});

test("standalone talks require independent whole-deck pitches before slide assignments", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const skill = read("SKILL.md").split("## Design before handoff")[0];
  assert.match(skill, /standalone technical talks.*story-pitches\.md.*three independent writers.*Story architect/);
  assert.match(read("coordinator-card.md"), /scan → three independent .*story-pitches\.md.*Story architect → slide briefs/);
  const pitches = read("story-pitches.md");
  assert.match(pitches, /Scan the supplied sources.*standalone talks.*evidence brief.*Collect all three before architect/);
  assert.match(pitches, /record all three hooks and theses.*generation report/);
});

test("creative checkpoints cannot require operator presence before production", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const guide = read("creative-direction.md");
  assert.match(guide, /Explicit autopilot.*no reply channel.*Skip prompts and waits/);
  assert.match(guide, /host-enforced timeout.*at most once.*Only blocking questions.*Never invoke an unbounded prompt/);
  assert.match(guide, /timed out or unanswered.*continue on autopilot.*silence is not confirmation/);
  assert.match(read("default-deck.md"), /After phases 1–3 are complete.*creative interview.*story-pitches\.md.*storyboard and treatment comparison.*finalize the contract.*before phase 5/);
  assert.match(read("paper/SKILL.md"), /completed synthesis.*creative interview.*preview and refine.*autonomous production before shell creation/);
  assert.match(read("child-sessions-roles.md"), /downstream brief.*creative direction.*panel cues.*acceptance test/);
  assert.match(read("playtest/SKILL.md"), /after.*blind visits and grading.*creative acceptance criteria/);
});

test("creative handoff separates delegated decisions from defaults and checks setup before dispatch", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const handoff = read("creative-direction.md").split("## Hand off to production")[1];
  assert.match(handoff, /`Confirmed` contains only explicit operator choices.*scope they delegated.*defaults for unknowns under `Inferred`/);
  assert.match(handoff, /Repair missing or duplicate labels.*release cannot be verified.*report the setup blocker.*ordered slide IDs.*Announce the handoff/);
  assert.match(read("setup-layout.md"), /scaffold\.mjs --version.*layout pin.*Never copy sample values or write placeholders.*Do not claim production started/);
  assert.match(read("child-sessions-roles.md").split("## Context")[1], /Confirmed: <choices>\. Inferred: <defaults>/);
});

test("deck coordination stays text-only and delegates capture batches to a read-only reviewer", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8");
  const intro = read("SKILL.md").split("## Deck layout")[0];
  assert.match(intro, /coordinator-card\.md` before any phase guide/);
  const card = read("coordinator-card.md");
  assert.ok(Buffer.byteLength(card) <= 3 * 1024, "keep the coordinator checklist within 3 KiB");
  assert.match(card, /--summary --json/);
  assert.match(card, /After every merge or revision-changing fix, dispatch a read-only Integrated verifier/);
  assert.match(card, /fresh independent reviewer for that SHA/);
  const reviewer = read("agents/cracktro-review.agent.md");
  assert.match(reviewer, /^tools: \[read\]$/m);
  assert.doesNotMatch(read("agents/cracktro-slide.agent.md"), /canvas/);
  const producer = read("remake-card.md");
  assert.match(producer, /inspect both final themes and flagged steps together/);
  assert.doesNotMatch(producer, /screenshot_page|open only the final/);
  const guide = ["", "-coordinate", "-handoff", "-restart", "-review", "-roles"].map(part => read(`child-sessions${part}.md`)).join("\n");
  assert.doesNotMatch(guide, /one capture per finished slide/);
  const brief = guide.split("## Brief template\n")[1].split("```markdown")[1].split("```")[0];
  assert.match(brief, /No shell, file writes/);
  assert.match(brief, /I will validate and save the scores/);
  const handoff = guide.split("## Visual handoff\n")[1].split("## Brief template")[0];
  assert.match(handoff, /never per image/);
  assert.match(handoff, /returned agent id per band/);
  assert.match(handoff, /report blocked/);
  for (const contract of ["{id,scores,why,fix}", "{slide,step,theme,defect,suggestedFix}"])
    assert.ok([reviewer, handoff].every(text => text.includes(contract)), contract);
});

test("generation requires slide improvements and stored Story Rank before final delivery", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const skill = read("SKILL.md");
  assert.match(skill, /before delivering a final deck link or requested export/);
  assert.match(skill, /re-extract the full deck, independently review renders and re-rank/);
  assert.match(read("coordinator-card.md"), /Before final export or handoff:.*all non-frozen IDs/);
  assert.match(read("story-rank-procedure.md"), /--summary --require-ranks` against the stored ranks .*without `--scores`/);
  assert.match(skill, /`signals` → judge every `judge:` ID with fresh reviewer subagents.*→ `store` or `score --store` → `rank`/);
  assert.match(skill, /The CLI never scores.*means the whole loop, including `--fresh` rejudging, never just the gate/);
  assert.match(skill, /Unscored or `judge:` IDs are not a blocker: produce the reviews/);
  assert.match(read("story-rank-procedure.md"), /stops at `signals` or a failing `rank` gate is incomplete/);
});

test("remote sandboxes serve the user preview through an exact forwarded origin", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const remote = read("setup-discover.md").split("#### Remote sandbox preview")[1].split("### Vite")[0];
  assert.match(remote, /`\/workspaces\/`.*port-forwarding tool.*`CODESPACES=true`/);
  assert.match(remote, /`--port 0` can't work/);
  assert.match(remote, /<sandbox-id>--<port>\.<region>\.adcproxy\.io/);
  assert.match(remote, /--dir <deck> --serve <deck> --port <port> \\? ?--forwarded-origin https:\/\/<forwarded-host>/);
  assert.match(remote, /Never work around the 403 with `python3 -m http\.server`/);
  assert.match(read("SKILL.md"), /Cloud sandbox, Codespaces .*setup-discover\.md#remote-sandbox-preview/);
});

test("rank guidance blocks fabricated scores and checks higher requested targets", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const skill = read("SKILL.md");
  assert.match(skill, /even for an unpublished demo/);
  assert.match(skill, /requested higher score is an acceptance threshold/);
  assert.match(skill, /Missing browser or reviewer evidence blocks the gate/);
  const coordinator = read("coordinator-card.md");
  assert.match(coordinator, /Check any explicitly requested minimum against the ranked rows/);
  assert.match(coordinator, /Missing extract or independent review: report blocked/);
  const procedure = read("story-rank-procedure.md");
  assert.match(procedure, /Never invent scores, reuse another slide's scores or tune scores to meet a target/);
  assert.match(procedure, /re-extract and independently rejudge with `signals --fresh`/);
  assert.match(procedure, /`below` lists ids below 70; `belowTarget` lists all ids below 85/);
  assert.match(procedure, /`score` validates the shape and computes a total; it does not establish/);
  assert.match(procedure, /score "\$SLIDE_ID" --scores - --store --records "\$RECORDS"/);
});

test("finale instructions require a message-bearing last slide to pass its own rank gate", () => {
  const read = file => readFileSync(here(`../${file}`), "utf8").replace(/\s+/g, " ");
  const skill = read("SKILL.md");
  assert.match(skill, /End every deck with a punchy final slide that makes its central message stick/);
  const finale = read("story-rank-procedure.md").split("#### Finale gate ")[1].split("### 6. Select")[0];
  assert.match(finale, /actual last slide in presentation order/);
  assert.match(finale, /current Story Rank of \*\*90\/100 or higher\*\*/);
  assert.match(finale, /missing, stale or lower rank blocks deck completion even if `--require-ranks` passes/);
  for (const file of ["SKILL.md", "coordinator-card.md", "default-deck-review.md", "update.md"])
    assert.match(read(file), /story-rank-procedure\.md#finale-gate/, file);
});

const scores = (v = 2) => ({ perception: v, accuracy: v, memorability: v, accessibility: v, originality: v, performance: v });
const visual = () => {
  const d = valid();
  d.visualization = {
    takeaway: "Three in four doc fixes merge.",
    audience: "Contributors who know the docs.",
    data: "Per run: opened and merged PR counts over one month.",
    intent: ["part-to-whole"],
    patterns: ["accumulation"],
    engines: { considered: ["plot"], reason: "Use identical facets per run to compare unit counts." },
    inventory: "No unit chart among slides with metadata.",
  };
  d.concepts[0].visual = { techniques: ["bar-chart"], composition: "single", animation: "none", scores: scores() };
  d.concepts[1].visual = { techniques: ["unit-chart", "small-multiples"], composition: "sequential", animation: "progressive-reveal", scores: scores(3) };
  d.concepts[2].visual = { techniques: ["custom:tide-marks"], composition: "superposed", animation: "custom:ebb", scores: scores(1) };
  d.review.tests.diversity = "three technique sets and compositions";
  d.review.tests.encoding = "one square per PR keeps counts exact";
  return d;
};
const visualErrors = mutate => {
  const d = visual();
  mutate(d);
  return checkDossier(d).join("\n");
};

test("spatial exploration can lose; a selected scene must document its accessible endpoint", () => {
  assert.match(visualErrors(d => delete d.spatial), /spatial needs/);
  const d = visual();
  d.spatial = { candidate: true, recipe: "cutaway-peel", reason: "The gate hides the queue.",
    "camera-purpose": "Hold on the bed while the housing lifts." };
  const scene = { ...d.concepts[0].visual, techniques: ["3d:cutaway-peel"], animation: "staged-transition" };
  d.concepts[0].visual = scene;
  assert.deepEqual(checkDossier(d), []);
  d.spatial.candidate = false;
  assert.match(checkDossier(d).join(), /even when the 3D alternative loses/);
  d.spatial.candidate = true;
  [d.concepts[0].visual, d.concepts[1].visual] = [d.concepts[1].visual, scene];
  const errors = checkDossier(d).join();
  for (const field of ["beats", "description", "still"]) assert.ok(errors.includes(`spatial.${field}`));
  Object.assign(d.spatial, { beats: ["Whole", "Lift", "Inspect"], description: "Three jobs wait at the gate.", still: "Step 2: gate exposed." });
  assert.deepEqual(checkDossier(d), []);
  d.spatial.recipe = "orbit";
  d.spatial.reason = "3D inherently improves comprehension.";
  assert.match(checkDossier(d).join(), /recognized 3D recipe/);
  assert.match(checkDossier(d).join(), /inherently improves/);
});

test("a hybrid names both its scene and the transition selected in the dossier", () => {
  const techniques = ["3d:planar-spatial-morph", "hybrid:projection-ambiguity"];
  const story = { id: "ridge", concepts: [{ selected: true, visual: { techniques } }],
    spatial: { candidate: true, recipe: "planar-spatial-morph", beats: ["Plan", "Lift", "Project"],
      description: "The saddle rises two units.", still: "Step 2: face-on profile." } };
  const check = ids => checkSpatialSlides([{ story }], [{ id: "ridge", visualization: { techniques: ids, animation: ["staged-transition"] } }]);
  assert.deepEqual(check(techniques), []);
  assert.match(check(techniques.slice(1)).join(), /pair a hybrid/);
  assert.match(check(techniques.slice(0, 1)).join(), /agree on the hybrid/);
  assert.match(visualErrors(d => { d.concepts[0].visual.techniques = techniques.slice(1); }), /pair a hybrid/);
});

test("check slide modules, not mentions of scene3D in comments or prose", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-spatial-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "deck"));
  const file = join(root, "deck", "one.js");
  const check = visualization => checkSpatialSlides([], [{ id: "one", visualization }], root).join();
  writeFileSync(file, '// scene3D(el)\nconst text = "CracktroDeck.scene3D(el)";');
  assert.equal(check(), "");
  assert.match(checkSpatialSlides([], [{ id: "one", heading: "3D charts always improve understanding" }]).join(), /comprehension/);
  assert.match(checkSpatialSlides([], [{ id: "one", summary: "3D improves comprehension." }]).join(), /comprehension/);
  assert.deepEqual(checkSpatialSlides([], [{ id: "one", summary: "3D does not guarantee comprehension." }]), []);
  for (const source of ["CracktroDeck.scene3D(el, spec)", "const graph = { scene3D: spec }"]) {
    writeFileSync(file, source);
    assert.match(check(), /standard 3d:/);
  }
  assert.match(check({ techniques: ["3d:spatial-process"] }), /staged-transition.*dossier/);
});

test("a dossier with a visualization exploration passes; without one nothing changes", () => {
  assert.deepEqual(checkDossier(visual()), []);
  assert.deepEqual(checkDossier(valid()), []);
  assert.match(visualErrors(d => (d.visualization.intent = ["vibes"])), /visualization\.intent\[\] must be from: comparison/);
  assert.match(visualErrors(d => (d.visualization.patterns = ["struggle"])), /visualization\.patterns\[\] must be from: contrast/);
  assert.match(visualErrors(d => (d.visualization.intent = [])), /visualization\.intent\[\] must be from/);
  assert.match(visualErrors(d => (d.visualization.patterns = [])), /visualization\.patterns\[\] must be from/);
  assert.match(visualErrors(d => delete d.visualization.audience), /visualization\.audience is required/);
  assert.match(visualErrors(d => (d.concepts[0].visual.techniques = ["radar"])), /unknown techniques "radar" in concepts\[0\]\.visual/);
  assert.match(visualErrors(d => (d.concepts[0].visual.composition = ["single"])), /concepts\[0\]\.visual\.composition must be one id/);
  assert.match(visualErrors(d => (d.concepts[0].visual.scores.performance = 4)), /concepts\[0\]\.visual: scores\.performance must be 0-3/);
  assert.match(visualErrors(d => delete d.concepts[2].visual), /visual block on at least three concepts/);
});

test("new visual explorations weigh named engines and publish requires a real decision", () => {
  assert.match(visualErrors(d => delete d.visualization.engines), /engines\.considered/);
  assert.match(visualErrors(d => d.visualization.engines.considered = ["flow", "unknown"]), /engines\.considered/);
  assert.match(visualErrors(d => d.visualization.engines.reason = " "), /engines\.reason/);
  const story = visual();
  story.review.stage = "slide";
  story.visualization.engines.reason = "TODO: compare to a bar chart";
  assert.match(checkDossier(story, "a", { publish: true }).join(), /engines\.reason/);
});

test("only unchanged archived explorations can omit engines, regardless of file format", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-engine-decision-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const archive = join(root, "before.json");
  const before = visual();
  before.review.stage = "slide";
  delete before.visualization.engines;
  writeFileSync(archive, JSON.stringify(before));
  for (const ext of ["json", "md"]) {
    const file = join(root, `after.${ext}`);
    const check = (story, ...args) => {
      const data = JSON.stringify(story);
      writeFileSync(file, ext === "json" ? data : `\`\`\`json story\n${data}\n\`\`\`\n`);
      return spawnSync(process.execPath, [here("./check.mjs"), "--publish", file, ...args], { cwd: root, encoding: "utf8" });
    };
    const prior = ["--legacy-stories", archive];
    const old = check(before, ...prior);
    assert.equal(old.status, 0, old.stderr);
    assert.match(old.stderr, /consider visualization engines/);
    const changed = structuredClone(before);
    changed.concepts[0].visual.techniques = ["histogram"];
    for (const result of [check(before), check(changed, ...prior), check({ ...before, id: "new-slide" }, ...prior),
      check({ ...before, visualization: { ...before.visualization, data: "New observations" } }, ...prior)]) {
      assert.equal(result.status, 1);
      assert.match(result.stderr, /engines\.considered/);
    }
    changed.visualization.engines = visual().visualization.engines;
    assert.equal(check(changed, ...prior).status, 0);
  }
});

test("visualization concepts must differ in technique set or composition, not styling", () => {
  const distinct = /three materially different visualization concepts \(technique set or composition\); colour or styling changes do not count/;
  assert.match(
    visualErrors(d => (d.concepts[2].visual = { ...d.concepts[0].visual, animation: "morph", scores: scores(1) })),
    distinct
  );
  assert.match(
    visualErrors(d => (d.concepts[2].visual = { ...d.concepts[1].visual, techniques: ["small-multiples", "unit-chart"] })),
    distinct
  );
  assert.equal(
    visualErrors(d => (d.concepts[2].visual = { ...d.concepts[0].visual, composition: "juxtaposed" })),
    ""
  );
});

test("the selected visualization must be accurate and reviewed", () => {
  assert.match(visualErrors(d => (d.concepts[1].visual.scores.accuracy = 1)), /selected concept's visual scores\.accuracy must be at least 2/);
  assert.match(visualErrors(d => (d.concepts[1].visual.scores.accessibility = 0)), /selected concept's visual scores 0/);
  assert.match(
    visualErrors(d => {
      delete d.concepts[1].visual;
      d.concepts.push({ ...d.concepts[0], stars: 11, name: "Extra", metaphor: "orchards", visual: { ...d.concepts[0].visual, composition: "panels" } });
      delete d.concepts[3].selected;
    }),
    /selected concept needs a visual block/
  );
  assert.match(visualErrors(d => delete d.review.tests.diversity), /review\.tests\.diversity must record/);
  assert.match(visualErrors(d => (d.review.tests.encoding = "")), /review\.tests\.encoding must record/);
});

test("measured dossiers without a visualization exploration warn, persisted ones included", () => {
  const warn = /no visualization exploration recorded \(see story-delight\.md\)/;
  assert.match(checkStories([{ story: valid(), where: "a" }]).warnings.join("\n"), warn);
  assert.doesNotMatch(checkStories([{ story: visual(), where: "a" }]).warnings.join("\n"), warn);
  const persisted = valid();
  persisted.review.stage = "slide";
  const res = checkStories([{ story: persisted, where: "p", persisted: true }]);
  assert.match(res.warnings.join("\n"), warn);
  assert.deepEqual(res.errors, [], "a missing exploration never fails a persisted dossier");
  const illustrative = valid();
  illustrative.status = "illustrative";
  assert.doesNotMatch(checkStories([{ story: illustrative, where: "i" }]).warnings.join("\n"), warn);
});

test("slides.md Visualization is authoritative over the dossier's selected visual", () => {
  const md = (...viz) =>
    ["### Sample {#sample-slide}", "#### Summary", "S.", "#### Keywords", "k", "#### Captions", "- a", "- b", ...(viz.length ? ["#### Visualization", ...viz] : [])].join("\n");
  const check = (text, story = visual()) => checkVisualConsistency([{ story, where: "w" }], parseSlides(text));
  assert.deepEqual(check(md("slide-type: data", "techniques: small-multiples, unit-chart", "composition: sequential")), []);
  assert.match(check(md()).join("\n"), /w: slide #sample-slide has no Visualization field; slides\.md Visualization is authoritative for the implemented slide; update it or the dossier/);
  assert.match(check(md("techniques: unit-chart", "composition: sequential")).join("\n"), /disagrees with slide #sample-slide \(slide vs dossier: techniques unit-chart vs small-multiples\+unit-chart\)/);
  assert.match(check(md("techniques: unit-chart, small-multiples", "composition: panels")).join("\n"), /composition panels vs sequential/);
  assert.match(
    check(md("techniques: unit-chart, small-multiples", "composition: sequential", "animation: none, progressive-reveal")).join("\n"),
    /slide vs dossier: animation none vs progressive-reveal\)/
  );
  assert.deepEqual(check(md("techniques: unit-chart, small-multiples", "composition: sequential", "animation: progressive-reveal, none")), []);
  assert.deepEqual(check(md(), valid()), [], "dossiers without a visualization exploration are not compared");
});

const CLI = here("./check.mjs");
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });

test("--visuals prints only the visualization inventory; --json is parseable", () => {
  const slides = here("../build/fixtures/visual-slides.md");
  const tours = here("../build/fixtures/visual-tours.json");
  const md = run("--visuals", "--slides", slides, "--tours", tours);
  assert.equal(md.status, 0, md.stderr);
  assert.match(md.stdout, /^## Visualization inventory \(mode: editorial\)/);
  assert.match(md.stdout, /Coverage: 6 classified \(60%\), 2 partial \(20%\), 2 unclassified \(20%\) of 10 slides\./);
  assert.match(md.stdout, /\| short \| 3 \|/);
  assert.doesNotMatch(md.stdout, /story check:/);
  assert.match(md.stderr, /^warning: visual: #triage-flow, #triage-lanes repeat sankey/m);
  const json = run("--visuals", "--slides", slides, "--tours", tours, "--mode", "experimental", "--json");
  assert.equal(json.status, 0, json.stderr);
  const inv = JSON.parse(json.stdout);
  assert.equal(inv.mode, "experimental");
  assert.deepEqual(Object.keys(inv), ["mode", "total", "coverage", "frequency", "diversity", "unseen", "repetition", "tours", "warnings"]);
  assert.equal(run("--visuals", "--slides", slides, "--mode", "loud").status, 1);
  const both = run("--inventory", "--json", "--no-rank", "--slides", slides, "--tours", tours, here("./examples/delight.json"));
  assert.equal(both.status, 0, both.stderr);
  assert.deepEqual(Object.keys(JSON.parse(both.stdout)), Object.keys(inv), "--inventory --json keeps stdout a single JSON document");
  assert.match(both.stderr, /^\| slide \| band \|/m);
  assert.match(both.stderr, /^story check: \d+ dossier/m);
  assert.equal(run("--visuals", "--slides").status, 1);
});
