import assert from "node:assert/strict";
import { test } from "node:test";
import { checkRouting, readInstructions } from "./model-routing.mjs";

const files = readInstructions();
const roles = "skills/cracktro/child-sessions-roles.md";
const mapping = "skills/cracktro/child-sessions-coordinate.md";

test("shipped instructions agree with dispatch; reserve Opus and Astra for story planning", () => {
  const { errors } = checkRouting(files);
  assert.equal(errors.length, 0, errors.join("\n"));
  const planners = files.get(roles).split(/\r?\n/).filter(line => line.endsWith("| large/high |"));
  assert.deepEqual(planners.map(line => line.split("|")[1].trim()).sort(),
    ["Metaphor scout", "Paper storytellers and narrative judge", "Story architect", "Story pitcher", "Structural proposer"]);
  assert.match(files.get(mapping), /^\| large\/high .*opus.*astra/m);
  assert.doesNotMatch(files.get(mapping), /^\| small\/.*(?:opus|astra)/m);
});

test("default deck routes completed research through story pitches before synthesis", () => {
  const router = files.get("skills/cracktro/default-deck.md");
  const phase = router.split(/^### 4\. .+\n/m)[1].split(/^### 5\. /m)[0];
  assert.match(phase, /After phases 1–3 are complete[\s\S]+\(story-pitches\.md\)/);
  assert.match(phase, /Collect the pitches before starting the Story architect/);
  assert.match(files.get("skills/cracktro/story-pitches.md"), /^# Independent story pitches$/m);
  assert.match(phase, /After the draft arc and before the phase 4 gate, dispatch one dedicated \*\*Metaphor scout\*\* child/);
  assert.match(phase, /returns the validated private\s+`metaphors\.json`/);
  assert.match(files.get(roles), /R --> F\[Interview or infer brief\] --> B\[Three independent story pitchers\] --> A\[Story architect synthesizes\] --> X\[Metaphor scout tests simulations\] --> G\[Storyboard review\]/);
  assert.match(files.get(roles), /G --> J\[Phase 4 contract and autonomous handoff\] --> K\[Theme designer\]/);
});

test("sync repairs a valid but wrong effort and model ID without changing other cells or line endings", () => {
  const changed = new Map(files);
  const original = files.get(roles).replace(/\r?\n/g, "\r\n");
  changed.set(roles, original.replace(/(\| Rank reviewer \|.*)small\/high/, "$1small/low"));
  changed.set(mapping, files.get(mapping).replace(/gpt-[\d.]+-astra/, "gpt-incorrect"));
  const { errors } = checkRouting(changed);
  assert.ok(errors.some(e => e.includes("Rank reviewer") && e.includes("small/high")));
  assert.ok(errors.some(e => e.includes("large/high") && e.includes("astra")));
  const fixed = checkRouting(changed, true);
  assert.deepEqual(fixed.errors, []);
  assert.equal(fixed.updates.get(roles), original);
  assert.equal(fixed.updates.get(mapping), files.get(mapping));
  const clean = checkRouting(new Map([...changed, ...fixed.updates]), true);
  assert.deepEqual(clean, { errors: [], updates: new Map() });
});

test("structural errors and inline overrides are reported, not silently rewritten", () => {
  const changed = new Map(files);
  changed.set(roles, files.get(roles).replace("| Layout scout |", "| Editor |").replace("| Verifier |", "| New role |"));
  changed.set("skills/cracktro/agents/extra.agent.md", "---\nmodel: auto\n---\n");
  changed.set("skills/cracktro/other/SKILL.md", "Use Opus for everything.\nLeave model and reasoning effort unset.");
  const card = "skills/cracktro/coordinator-card.md";
  changed.set(card, files.get(card).replace("#model-and-reasoning", ""));
  changed.set("skills/cracktro/remake-card.md", files.get("skills/cracktro/remake-card.md").replace("small/high", "large/high"));
  const { errors } = checkRouting(changed, true);
  for (const text of ["missing role: Layout scout", "duplicate role row: Editor", "New role",
    "extra.agent.md:2", "other/SKILL.md:1", "other/SKILL.md:2",
    `${card}: missing (child-sessions-coordinate.md#model-and-reasoning)`, "remake-card.md: missing"])
    assert.ok(errors.some(error => error.includes(text)), `${text}: ${errors.join("\n")}`);
});
