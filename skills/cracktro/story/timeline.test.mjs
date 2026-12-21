import test from "node:test";
import assert from "node:assert/strict";
import { diagnose, observations, timeline } from "./timeline.mjs";

function scene(id, overrides = {}) {
  return { id, role: "explanation", seconds: 20, cognitive: 1, interaction: 0, visual: 0,
    activity: "compare", purpose: "interpret", mechanic: "table", significance: "control",
    payoff: "direction reverses", evidence: "frame 1", content: true, progress: true,
    discovery: false, alternative: false, bridge: true, mode: "explain", behavior: "static", ...overrides };
}

test("quiet discoveries, decoration and exploratory contrasts stay distinct across bands", () => {
  const input = { version: 1, revision: "example", channel: "plan", inventory: [], decisions: {},
    bands: [{ id: "first", rows: [scene("a", { discovery: true }), scene("b", { behavior: "decorative" })] },
      { id: "second", rows: [scene("c", { behavior: "exploration", mode: "explore", discovery: true,
        activity: "test", mechanic: "slider", bridge: false, alternative: true })] }] };
  const { deck, bands } = diagnose(input);
  assert.equal(bands[0].semantic.meaningful, 0);
  assert.deepEqual(deck.semantic, { meaningful: 1, applicable: 3, distribution: { static: 1, decorative: 1, exploration: 1 } });
  assert.deepEqual(deck.switches, ["c"]);
  assert.deepEqual(deck.missingBridges, ["c"]);
  assert.equal(deck.discoveries[1].gap, 40);
  assert.deepEqual(deck.alternatives, ["c"]);
  assert.ok(deck.entropyBits > 0);
  assert.throws(() => timeline([scene("a"), scene("a")]), /Invalid/);
});

test("continuous stimulation and repeated successful mechanics are inspectable, not a score", () => {
  const result = timeline(["a", "b", "c", "d"].map(id => scene(id, {
    cognitive: 3, behavior: "exploration", mechanic: "slider", progress: id === "a" })));
  assert.equal(result.repeated[0].seconds, 80);
  assert.equal(result.high[0].seconds, 80);
  assert.equal(result.stalled[0].seconds, 60);
  assert.equal(result.entropyBits, 0);
});

test("alternative techniques count, rejected and missing opportunities are visible and pinned", () => {
  const input = { version: 1, revision: "r", channel: "agent", bands: [{ id: "b", rows: [scene("a")] }],
    inventory: ["x", "y", "z"].map(id => ({ id, band: "b", benefit: "compare", engine: "graph", reviewer: "independent" })),
    decisions: { x: { status: "alternative", reason: "paired diagrams" }, y: { status: "rejected", reason: "friction" } } };
  const { coverage } = diagnose(input);
  assert.equal(coverage.addressed, 1);
  assert.equal(coverage.feasible, 2);
  assert.equal(coverage.distribution.unknown, 1);
  input.pin = coverage.pin;
  input.decisions.x.status = "exploited";
  assert.equal(diagnose(input).coverage.pin, coverage.pin);
  input.decisions.x.status = "infeasible";
  assert.throws(() => diagnose(input), /Changed/);
  input.decisions.x.status = "alternative";
  input.inventory.pop();
  assert.throws(() => diagnose(input), /Changed/);
});

test("false insights and missing grades are not unaided successes", () => {
  const result = observations([
    { interactive: true, discovery: true, perceived: true, correct: false, grader: "independent", assisted: false, errors: 0 },
    { interactive: true, discovery: true, correct: true, grader: "independent", assisted: true, help: true },
    { interactive: false, discovery: true, perceived: false },
  ]);
  assert.deepEqual(result.discovery, { attempted: 3, correct: 1, incorrect: 1, unmeasured: 1,
    byHelp: { "incorrect:false": 1, "correct:true": 1 } });
  assert.deepEqual(result.probes.perceived, { yes: 1, measured: 2, missing: 1 });
  assert.deepEqual(result.interaction.errors, [0, null]);
  assert.throws(() => observations([{ interactive: false, discovery: true, correct: true }]), /Invalid/);
});
