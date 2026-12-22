import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { author, checkArgument } from "./coordinate.mjs";

function argument() {
  return {
    questions: [{ id: "q", question: "Must the output shrink?" }],
    claims: [{ id: "c", question: "q", statement: "Not with values 2 and 10", warrant: "More weight on 10",
      assumptions: "Unmasked keys", competitors: "Changed values", counterexamples: "Swap the values",
      uncertainty: "Rounding", negative: "Equal scores: no change", scope: "One query",
      implications: "Check score gaps", open: "Effect on training?", kind: "synthetic", support: ["e"], challenge: [] }],
    evidence: [{ id: "e", reference: "vaswani", version: "1706.03762v7", locator: "Eq. 1",
      result: "2.144 to 4.152", limit: "Toy input, not training", kind: "synthetic" }],
  };
}

test("an illustration cannot substantiate a reproduction or hide unlinked contrary evidence", () => {
  const dossier = argument();
  checkArgument(dossier);
  dossier.claims[0].kind = "reproduced";
  assert.throws(() => checkArgument(dossier), /Unsupported/);
  dossier.evidence[0].kind = "reproduced";
  assert.throws(() => checkArgument(dossier), /Invalid or unused/);
  const other = argument();
  other.evidence.push({ ...other.evidence[0], id: "counter" });
  assert.throws(() => checkArgument(other), /unused/);
  other.claims[0].challenge.push("counter");
  checkArgument(other);
});

test("paper fidelity keeps qualified numeric claims on the final frame", () => {
  const skill = readFileSync(new URL("./SKILL.md", import.meta.url), "utf8");
  assert.match(skill, /Keep a quantitative comparison and its qualification together on the final\s+frame/);
  assert.match(skill, /goal beside a measured value, uncertainty or error bars/);
  assert.match(skill, /compare each qualified claim in the dossier with that\s+slide's extracted `text\.last`/);
  assert.match(skill, /judge paraphrases against the source and verify them in the rendered\s+final frame/);
});

test("adventure planning requires complete claim links before production without exposing the bank", async () => {
  const band = { question: "Output?", arc: "Test the gap", payoff: "Not always smaller", slides: ["s"], claims: [],
    experimentNeed: { kind: "estimate" } };
  let experiment = {};
  let live = true;
  const host = {
    run(role, input) {
      assert.doesNotMatch(JSON.stringify(input), /sealed-key/);
      if (role === "assessment") return { sealed: "sealed-key", formative: "practice" };
      if (role === "synthesis") return argument();
      if (role === "slide") return { id: "s", base: input.revision, commit: "patch" };
      if (role === "design") return { experiment };
      if (role === "liveness") {
        assert.equal(input.revision, "result");
        return { revision: input.revision, pass: live, evidence: "render audit", liveness: { complete: true, pass: live, chartFailures: [] } };
      }
      if (role === "interaction") {
        assert.deepEqual(input.paper, { interactionException: null });
        return { revision: input.revision, pass: true, evidence: "render audit", operableControls: 1, exceptionApplied: false };
      }
      return { revision: input.revision, pass: true, evidence: "report" };
    },
    select: () => ({ bands: [band] }), prepare: () => "shell", integrate: () => "result",
  };
  const config = { adventure: true, source: "paper", audience: "engineers" };
  await assert.rejects(author(config, host), /Missing band argument/);
  band.claims.push({ claim: "c", slide: "s" });
  await assert.rejects(author(config, host), /Missing experiment or exception/);
  experiment = { status: "included", prediction: "The output changes", observable: "Output value",
    controls: [{ name: "Scale", operation: "Change the scale", audienceOperable: true }] };
  assert.equal((await author(config, host)).ready, true);
  experiment = { status: "exception", method: "recording", reason: "A pinned recording is more faithful", disclosed: false };
  await assert.rejects(author(config, host), /Undisclosed experiment exception/);
  experiment.disclosed = true;
  assert.equal((await author(config, host)).ready, true);
  live = false;
  const quiet = await author(config, host);
  assert.equal(quiet.ready, false);
  assert.equal(quiet.reports.liveness.pass, false);
});

test("only the assessment custodian gets the bank; adaptive slides merge in plan order", async () => {
  const merged = [], roles = [];
  const host = {
    async run(role, input, { modelHint }) {
      roles.push(role);
      const tier = ["storyteller", "narrative-review"].includes(role) ? "large" : "small";
      assert.deepEqual(modelHint, { tier, reasoning_effort: "high" }, role);
      if (role === "synthesis") assert.ok(!Object.hasOwn(input, "adventure"));
      assert.doesNotMatch(JSON.stringify(input), /secret/);
      switch (role) {
        case "assessment": return { sealed: "secret", formative: "practice" };
        case "storyteller": return input.lens;
        case "narrative-review": return input.arcs;
        case "slide": return { base: input.revision, id: input.id, commit: input.id };
        case "liveness": return { revision: input.revision, pass: true, evidence: "artifact", liveness: { complete: true, pass: true, chartFailures: [] } };
        case "interaction": return { revision: input.revision, pass: true, evidence: "artifact", operableControls: 1, exceptionApplied: false };
        default: return { revision: input.revision, evidence: "artifact", pass: role !== "numbers" };
      }
    },
    select({ review }) {
      assert.equal(new Set(review).size, 3);
      return { bands: [{ slides: ["b", "a"], experimentNeed: { kind: "not-required", reason: "Conceptual comparison only" } },
        { slides: ["c", "e", "d"], experimentNeed: { kind: "not-required", reason: "Historical context only" } }] };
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
