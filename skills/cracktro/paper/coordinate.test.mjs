import assert from "node:assert/strict";
import { test } from "node:test";
import { author } from "./coordinate.mjs";

test("only the assessment custodian gets the bank; adaptive slides merge in plan order", async () => {
  const merged = [], roles = [];
  const host = {
    async run(role, input) {
      roles.push(role);
      assert.doesNotMatch(JSON.stringify(input), /secret/);
      switch (role) {
        case "assessment": return { sealed: "secret", formative: "practice" };
        case "storyteller": return input.lens;
        case "narrative-review": return input.arcs;
        case "slide": return { base: input.revision, id: input.id, commit: input.id };
        default: return { revision: input.revision, evidence: "artifact", pass: role !== "numbers" };
      }
    },
    select({ review }) {
      assert.equal(new Set(review).size, 3);
      return { bands: [{ slides: ["b", "a"] }, { slides: ["c", "e", "d"] }] };
    },
    prepare: () => "shell",
    integrate(revision, patch) {
      assert.equal(patch.base, merged.length < 4 ? "shell" : "e");
      merged.push(patch.id);
      return patch.id;
    },
  };
  const result = await author({ source: "local.pdf", audience: "programmers" }, host);
  assert.deepEqual(merged, ["b", "a", "c", "e", "d"]);
  assert.equal(result.ready, false);
  assert.equal(result.sealed, "secret");
  assert.ok(roles.indexOf("literature") < roles.indexOf("synthesis"));
});
