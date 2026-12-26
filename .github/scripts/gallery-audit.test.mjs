import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { CRITERIA, RUBRIC } from "../../skills/cracktro/build/rank.js";
import { sweep, trial } from "./gallery-audit.mjs";

test("compare only eligible scores for the same deck, slide and rubric", () => {
  const slide = (id, value) => ({ id, rank: { rubric: RUBRIC, scores: Object.fromEntries(Object.keys(CRITERIA).map(k => [k, value])) } });
  const old = slide("old", 0);
  old.rank.rubric--;
  const previous = new Map([["a", ["one", "two", "old", "fixed", "definition"].map(id => slide(id, 3))]]);
  const result = sweep([
    { id: "b", slides: [{ id: "missing" }] },
    { id: "a", slides: [slide("one", 2), slide("two", 1), old, { ...slide("fixed", 0), frozen: true },
      { ...slide("definition", 0), visualization: { "slide-type": "definition" } }] },
    { id: "c", slides: [slide("two", 0)] },
  ], previous);
  assert.deepEqual(result.largestDrop, { deck: "a", slide: "two", before: 100, after: 33.3, drop: 66.7 });
  assert.deepEqual(result.decks.map(d => [d.id, d.missingOrStale, d.distributionPass]), [["c", 0, false], ["a", 1, null], ["b", 1, null]]);
});

test("migration and replay preserve modular and single-file demo sources", () => {
  for (const id of ["gan", "odyssey"]) {
    const slidesFile = join(import.meta.dirname, "../../demos", id, "slides.md");
    const original = readFileSync(slidesFile, "utf8");
    assert.equal(trial({ id, slidesFile }).passes, 2);
    assert.equal(readFileSync(slidesFile, "utf8"), original);
  }
});
