import assert from "node:assert/strict";
import { test } from "node:test";
import { batches, completePitches } from "./routes.mjs";

test("synthesis requires a full set of supported pitches, including on resume", () => {
  const pitches = ["Journey", "Mechanics", "Tradeoff"].map(hook => ({
    hook, thesis: "A claim", questions: ["Why?"], payoff: "A decision", evidenceIds: ["E1"], caveats: [],
  }));
  assert.ok(completePitches(pitches));
  assert.ok(!completePitches(pitches.slice(1)));
  assert.ok(!completePitches([pitches[0], null, pitches[2]]));
  assert.ok(!completePitches([{ ...pitches[0], evidenceIds: [" "] }, ...pitches.slice(1)]));
});

test("bounded Rig batches keep successful siblings and identify a missing reply", async () => {
  const sizes = [];
  const parallel = tasks => {
    sizes.push(tasks.length);
    return Promise.all(tasks.map(task => task()));
  };
  const slides = Array.from("abcdef", id => ({ id }));
  const results = await batches(slides, parallel, async slide => slide.id === "b" ? null : slide.id);
  assert.deepEqual(sizes, [4, 2]);
  assert.deepEqual(results.map(result => result.id), [..."abcdef"]);
  assert.deepEqual(results[1], { id: "b", blocked: true });
  assert.equal(results[5].reply, "f");
});

test("duplicate ownership fails before dispatch and an empty repair list costs no calls", async () => {
  await assert.rejects(batches([{ id: "a" }, { id: "a" }], assert.fail, assert.fail), /distinct/);
  assert.deepEqual(await batches([], assert.fail, assert.fail), []);
});
