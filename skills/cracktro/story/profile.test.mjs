import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DIMENSIONS, profile } from "./profile.mjs";

function unit(level, id, overrides = {}) {
  const scores = Object.fromEntries(DIMENSIONS[level].map(key => [key, 3]));
  const evidence = Object.fromEntries(DIMENSIONS[level].map(key => [key, `${id}: ${key} review note`]));
  return { id, scores: { ...scores, ...overrides }, evidence };
}

function band(id, overrides) {
  return { ...unit("band", id, overrides), substantive: true, slides: [unit("slide", `${id}-1`)] };
}

function review(...bands) {
  return { version: 1, revision: "abc", reviewer: "r1", channel: "agent", deck: unit("deck", "demo"), bands };
}

test("a strong opener cannot mask weak bands, including an engine-rich but incoherent sequence", () => {
  const result = profile(review(band("intro"), band("demo", { engineFit: 3, coherence: 0, progression: 1 }),
    band("case", { curiosity: 1 }), band("end", { payoff: 0, memory: null })));
  assert.deepEqual(result.coverage, {
    substantive: 4, covered: 1,
    deficientBands: [
      { id: "demo", missing: ["coherence", "progression"], unknown: [], slides: [] },
      { id: "case", missing: ["curiosity"], unknown: [], slides: [] },
      { id: "end", missing: ["payoff"], unknown: ["memory"], slides: [] },
    ],
  });
  assert.equal("total" in result, false);
});

test("beautiful but wrong slides veto independently of deck judgments and coverage exclusions", () => {
  const input = review(band("result"), band("transition"));
  input.bands[0].slides.push(unit("slide", "chart", { craft: 3, fidelity: 0, role: 1 }));
  input.bands[1].substantive = false;
  input.bands[1].slides[0].scores.fidelity = 1;
  input.deck.scores.fidelity = 1;
  const result = profile(input);
  assert.deepEqual(result.vetoes, [{ level: "deck", id: "demo" }, { level: "slide", id: "chart" }, { level: "slide", id: "transition-1" }]);
  assert.deepEqual(result.coverage, {
    substantive: 1, covered: 0,
    deficientBands: [{ id: "result", missing: [], unknown: [], slides: [{ id: "chart", missing: ["role", "fidelity"], unknown: [] }] }],
  });
});

test("a quiet still comparison can succeed; unknown interaction or fidelity is not N/A or a known failure", () => {
  const input = review(band("comparison", { interaction: "n/a" }));
  const slide = input.bands[0].slides[0];
  slide.scores.interaction = "n/a";
  slide.evidence.interaction = "A still pair supports simultaneous inspection.";
  assert.equal(profile(input).coverage.covered, 1);
  slide.scores.interaction = slide.scores.fidelity = null;
  input.deck.scores.transfer = null;
  const result = profile(input);
  assert.deepEqual(result.deck.unknown, ["transfer"]);
  assert.deepEqual(result.coverage.deficientBands[0].slides[0].unknown, ["fidelity", "interaction"]);
  assert.deepEqual(result.vetoes, []);
});

test("reject malformed or ambiguous reviews rather than dropping judgments", () => {
  for (const [mutate, error] of [
    [r => r.version++, /version/],
    [r => r.revision = " ", /revision/],
    [r => r.reviewer = null, /reviewer/],
    [r => r.channel = "mixed", /channel/],
    [r => r.bands = [], /bands/],
    [r => r.bands[0].slides = [], /slides/],
    [r => r.bands[0].substantive = 1, /substantive/],
    [r => r.bands.push(band("a")), /duplicate band/],
    [r => r.bands[1].slides = r.bands[0].slides, /duplicate slide/],
    [r => delete r.deck.scores.identity, /scores.identity/],
    [r => r.deck.scores.extra = 2, /unknown field/],
    [r => r.deck.scores.memory = "n/a", /scores.memory/],
    [r => r.bands[0].scores.payoff = 4, /scores.payoff/],
    [r => r.bands[0].scores.contrast = 1.5, /scores.contrast/],
    [r => delete r.bands[0].evidence.interaction, /evidence.interaction/],
    [r => r.bands[0].slides[0].evidence.role = " ", /evidence.role/],
  ]) {
    const input = review(band("a", { interaction: "n/a" }), band("b"));
    mutate(input);
    assert.throws(() => profile(input), error);
  }
});

test("adventure reads a private review from stdin without a deck and distinguishes invalid input from gaps", () => {
  const run = input => spawnSync(process.execPath, [fileURLToPath(new URL("./rank.mjs", import.meta.url)), "adventure", "--review", "-"], { input, encoding: "utf8" });
  const input = review(band("case", { question: 1 }));
  input.channel = "human-observation";
  const result = run(JSON.stringify(input));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), profile(input));
  assert.equal(run("{}").status, 1);
  assert.equal(run("{").status, 1);
});
