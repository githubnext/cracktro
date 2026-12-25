import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyChanges, invalidate, planRefinement } from "./refinement.mjs";

const RUN = "123e4567-e89b-42d3-a456-426614174000";
const SHA = "a".repeat(40);
const ids = ["title", "wait", "turns", "actions", "test"];

function bundle({ revision = SHA, status = "complete", liveness = "passed", fingerprints = {} } = {}) {
  return {
    manifest: { requestedSha: revision, status, liveness: { status: liveness }, firstFailure: status === "complete" ? null : { message: "Required check failed." } },
    records: ids.map(id => ({ id, kind: id === "title" ? "title" : "slide", fingerprint: fingerprints[id] ?? `${id[0]}`.repeat(12) })),
  };
}

function reviews(scores, { revision = SHA, reviewers = ["maple", "pine"], liveness = { pass: true } } = {}) {
  return {
    report: { revision, reviewers, missing: [], liveness },
    rows: Object.entries(scores).map(([id, total]) => ({ id, total, boringness: 0, frozen: false, kind: "slide" })),
  };
}

const baseline = { wait: 92.4, turns: 77.3, actions: 79, test: 74.2 };

test("a baseline verdict and first round are planned from current independent review", () => {
  const plan = planRefinement({ run: RUN, history: [], current: bundle(), ...reviews(baseline) });
  assert.equal(plan.decision, "refine");
  assert.equal(plan.round, 1);
  assert.equal(plan.journal.verdict.round, 0);
  assert.equal(plan.journal.verdict.status, "incomplete");
  assert.equal(plan.journal.start.status, "started");
  const finale = plan.targets.find(item => item.id === "test");
  assert.deepEqual(finale.criteria, ["finale", "target"]);
  assert.equal(finale.required, 90);
  assert.equal(finale.approach, "targeted");
  assert.deepEqual(plan.refresh.receipts, plan.targets.map(item => item.id));
  assert.equal(plan.refresh.fullDeckExtract, true);
  assert.equal(plan.refresh.independentReview, true);
});

test("only enough below-target slides are added to meet the 85+ share", () => {
  const plan = planRefinement({ run: RUN, current: bundle(), ...reviews({ title: 90, wait: 92, turns: 84, actions: 83, test: 95 }) });
  assert.deepEqual(plan.targets.map(item => [item.id, item.reason]), [["actions", "target"]]);
});

test("passing gates stop refinement without approving delivery", () => {
  const plan = planRefinement({ run: RUN, current: bundle(), ...reviews({ wait: 92, turns: 88, actions: 86, test: 93 }) });
  assert.equal(plan.decision, "gates-met");
  assert.equal(plan.journal.verdict.status, "passed");
  assert.equal(plan.nextAction, "final-handoff");
});

test("missing or stale evidence requests verification or review instead of reusing scores", () => {
  assert.equal(planRefinement({ run: RUN, current: bundle({ liveness: "incomplete" }), ...reviews(baseline) }).decision, "verify");
  assert.equal(planRefinement({ run: RUN, current: bundle({ status: "failed" }), ...reviews(baseline) }).decision, "repair-verification");
  const stale = planRefinement({ run: RUN, current: bundle(), ...reviews(baseline, { revision: "b".repeat(40) }) });
  assert.equal(stale.decision, "review");
  assert.match(stale.reason, /stale review/);
  assert.equal(planRefinement({ run: RUN, current: bundle(), ...reviews(baseline, { reviewers: ["solo"] }) }).decision, "review");
  assert.equal(planRefinement({ run: RUN, current: bundle() }).decision, "review");
});

function round(history, n, slides, verdict) {
  history.push({ version: 1, run: RUN, phase: "rank", status: "started", round: n, rank: { slides } });
  history.push({ version: 1, run: RUN, phase: "rank", status: "incomplete", reason: "gate-miss", round: n, rank: { slides: verdict } });
}

test("a stalled slide must take a concept reset next", () => {
  const history = [{ version: 1, run: RUN, phase: "rank", status: "incomplete", reason: "gate-miss", round: 0,
    rank: { slides: [{ position: 5, score: 75.8, criteria: ["finale", "target"] }] } }];
  round(history, 1, [{ position: 5, approach: "targeted" }], [{ position: 5, score: 75, criteria: ["finale", "target"] }]);
  history.push({ version: 1, run: RUN, phase: "rank", status: "started", round: 2, rank: { slides: [{ position: 5, approach: "targeted" }] } });
  const plan = planRefinement({ run: RUN, history, current: bundle(), ...reviews({ wait: 92, turns: 88, actions: 86, test: 74 }) });
  assert.equal(plan.journal.verdict.round, 2);
  assert.equal(plan.decision, "refine");
  assert.equal(plan.round, 3);
  assert.equal(plan.targets[0].approach, "concept-reset");
});

test("a fourth refinement round is rejected", () => {
  const history = [{ version: 1, run: RUN, phase: "rank", status: "incomplete", reason: "gate-miss", round: 0,
    rank: { slides: [{ position: 5, score: 70, criteria: ["finale", "target"] }] } }];
  round(history, 1, [{ position: 5, approach: "targeted" }], [{ position: 5, score: 80, criteria: ["finale", "target"] }]);
  round(history, 2, [{ position: 5, approach: "targeted" }], [{ position: 5, score: 85, criteria: ["finale"] }]);
  history.push({ version: 1, run: RUN, phase: "rank", status: "started", round: 3, rank: { slides: [{ position: 5, approach: "targeted" }] } });
  const plan = planRefinement({ run: RUN, history, current: bundle(), ...reviews({ wait: 92, turns: 88, actions: 86, test: 89.4 }) });
  assert.equal(plan.decision, "stop");
  assert.equal(plan.journal.verdict.reason, "budget-exhausted");
  assert.equal(plan.journal.start, undefined);
});

test("rejected journal transitions prevent edits", () => {
  const history = [{ version: 1, run: RUN, phase: "rank", status: "incomplete", reason: "stalled", round: 0,
    rank: { slides: [{ position: 5, score: 70, criteria: ["finale"] }] } }];
  const plan = planRefinement({ run: RUN, history, current: bundle(), ...reviews(baseline) });
  assert.equal(plan.decision, "stop");
  assert.equal(plan.targets.length, 0);
  assert.equal(plan.journal.start, undefined);
});

test("slide-local changes refresh only eligible slides; shared CSS expands to the deck", () => {
  const previous = bundle().records;
  const changedTest = bundle({ fingerprints: { test: "f".repeat(12) } }).records;
  const local = invalidate({ previous, current: changedTest, files: ["public/cracktro/deck/test.css"], deck: "public/cracktro" });
  assert.equal(local.scope, "slides");
  assert.deepEqual(local.rejudge, ["test"]);
  assert.equal(local.layout, true);
  assert.equal(local.interaction, false);

  const logic = invalidate({ previous, current: previous, files: ["public/cracktro/deck/actions.js"], deck: "public/cracktro" });
  assert.deepEqual(logic.rejudge, ["actions"]);
  assert.equal(logic.interaction, true);

  const shared = invalidate({ previous, current: changedTest, files: ["public/cracktro/theme.css"], deck: "public/cracktro" });
  assert.equal(shared.scope, "deck");
  assert.deepEqual(shared.rejudge, ids);

  const unknown = invalidate({ previous, current: previous, files: ["tools/build.config"], deck: "public/cracktro" });
  assert.equal(unknown.reason, "unknown-dependency");
  assert.deepEqual(unknown.rejudge, ids);

  assert.equal(invalidate({ previous: [], current: previous }).reason, "missing-previous-evidence");
  assert.deepEqual(classifyChanges([".github/cracktro-generation.jsonl"]), []);
});

test("reorders and evidence changes widen review context", () => {
  const previous = bundle().records;
  const swapped = [previous[0], previous[1], previous[3], previous[2], previous[4]];
  const reorder = invalidate({ previous, current: swapped, files: ["slides.md"] });
  assert.equal(reorder.scope, "slides");
  assert.deepEqual(reorder.rejudge, ["wait", "actions", "turns", "test"]);
  assert.equal(reorder.editorial, true);
  const evidence = invalidate({ previous, current: previous, files: ["public/cracktro/images.json"], deck: "public/cracktro" });
  assert.equal(evidence.reason, "evidence-change");
  assert.equal(evidence.editorial, true);
});
