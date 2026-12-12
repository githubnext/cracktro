import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSlides, renderCaptions, renderReading } from "./slides.js";

const slide = (id, learning = "") => `### ${id} {#${id}}
#### Summary
Summary ${id}.
#### Keywords
${id}
#### Captions
- First.
- Second.
${learning ? `#### Learning\n${learning}\n` : ""}`;

test("learning is optional, reusable and published for both metadata paths", () => {
  const slides = parseSlides([
    slide("intro", "kind: information\nteaches:\n  - workflow-basics"),
    slide("quiz", "kind: quiz\nrequirement: required\ncompletion: passed\nassesses:\n  - safe-outputs\nrequires:\n  - workflow-basics"),
    slide("practice", "kind: exercise\nrequirement: optional\nteaches:\n  - safe-outputs"),
    slide("class", "kind: classroom-activity\ncompletion: facilitator-approved\nassesses:\n  - safe-outputs"),
    slide("plain"),
  ].join("\n"));
  assert.deepEqual(slides[1].learning, { kind: "quiz", requirement: "required", completion: "passed", assesses: ["safe-outputs"], requires: ["workflow-basics"] });
  assert.equal(slides[4].learning, undefined);
  for (const script of [renderCaptions(slides), renderReading(slides)]) {
    assert.match(script, /"learning":\{"kind":"quiz","requirement":"required","completion":"passed"/);
    assert.doesNotMatch(script, /"plain":\{[^}]*"learning"/);
  }
});

test("learning validation rejects invalid fields and unknown prerequisites", () => {
  for (const [value, error] of [
    ["kind: lecture", /invalid Learning kind/],
    ["requirement: mandatory", /invalid Learning requirement/],
    ["completion: complete", /invalid Learning completion/],
    ["extra: x", /unknown Learning key/],
    ["kind: quiz\nkind: exercise", /duplicate Learning key/],
    ["teaches:\n  - Bad", /invalid Learning line/],
    ["teaches:\n  - x\n  - x", /duplicate competency/],
    ["teaches:", /empty Learning teaches/],
    ["requires:\n  - missing", /unknown competency "missing"/],
  ]) assert.throws(() => parseSlides(slide("a", value), "test.md"), error);
  assert.doesNotThrow(() => parseSlides(slide("a", "requires:\n  - later") + slide("b", "teaches:\n  - later")));
});
