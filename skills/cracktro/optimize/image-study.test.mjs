import assert from "node:assert/strict";
import { test } from "node:test";
import { allocate, availableConditions } from "../playtest/image-study.mjs";
import { summarize } from "./image-study.mjs";

test("each randomized block contains every available, provenance-checked stimulus once", () => {
  const arms = availableConditions();
  const { slots, unavailable } = allocate(3);
  assert.deepEqual(arms, ["a", "b", "c", "d", "e"]);
  for (const block of [1, 2, 3])
    assert.deepEqual(slots.filter(s => s.block === block).map(s => s.arm).sort(), arms);
  assert.ok(unavailable.every(k => !slots.some(s => s.arm === k)));
});

function trial() {
  const { slots } = allocate(2, ["a", "b", "c", "d", "e"]);
  for (const slot of slots) slot.outcome = {
    pin: "fixture", channel: "proxy", comprehension: 1, unaidedRecall: .5,
    transfer: slot.arm === "c" || slot.arm === "e" ? .8 : .6,
    messageSeconds: 10, originality: 3, professionalism: 4, genericAI: 2, corporateSuitability: 4, continuity: 4,
  };
  return { channel: "proxy", pin: "fixture", slots, margin: .2, minCell: 1,
    verified: { a: true, b: true, c: true, d: true, e: true },
    production: { c: { generationSeconds: 60 } } };
}

test("compare simulation with its matched directed still and keep unknown cost distinct from zero", () => {
  const input = trial();
  const { arms, contrasts } = summarize(input);
  assert.equal(arms.c.generationUSD, null);
  assert.equal(arms.c.generationSeconds, 60);
  assert.equal(contrasts["c-b"].decision, "confirm");
  assert.equal(contrasts["e-c"].decision, "no gain");
  input.slots.find(s => s.arm === "c").outcome.genericAI = 4;
  assert.equal(summarize(input).contrasts["c-a"].decision, "regression");
  input.verified.c = false;
  assert.equal(summarize(input).contrasts["c-a"].decision, "blocked");
});

test("retain attrition and reject mixed populations, unmatched exposures or invalid ratings", () => {
  const input = trial();
  const slot = input.slots.find(s => s.arm === "a");
  slot.outcome.channel = "human";
  assert.throws(() => summarize(input), /Incomparable/);
  slot.outcome.channel = "proxy";
  slot.outcome.continuity = 0;
  assert.throws(() => summarize(input), /continuity/);
  slot.outcome = null;
  assert.equal(summarize(input).contrasts["c-a"].decision, "incomplete");
  input.slots.pop();
  assert.throws(() => summarize(input), /Unbalanced/);
});

test("require human consent and suppress small cells", () => {
  const input = trial();
  input.channel = "human";
  input.minCell = 5;
  for (const slot of input.slots) slot.outcome.channel = "human";
  assert.throws(() => summarize(input), /protocol/);
  input.consent = true;
  assert.equal(summarize(input).arms.a.transfer, null);
});
