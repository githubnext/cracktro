import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEnv } from "node:util";
import { modelEnvironment } from "./models.mjs";
import { batches, completePitches, draftWithRetry } from "./routes.mjs";
import { approvedPackets, checkedRepair, checkDesigns, prepare, recheck, validCopy, validDesign, validReview } from "./packets.mjs";

test("model discovery uses catalog priority, policy, effort and role-specific overrides", () => {
  const models = [
    { id: "gpt-6.3-astra" }, { id: "claude-opus-5.5" },
    { id: "claude-haiku-5.5", policy: { state: "disabled" } },
    { id: "gpt-6-luna", supportedReasoningEfforts: ["low"] },
    { id: "claude-sonnet-5.5" }, { id: "gpt-6.2-sol" },
  ].map(model => ({ supportedReasoningEfforts: ["high"], ...model }));
  const env = parseEnv(modelEnvironment(models, { CRACKTRO_RIG_EDITOR: "gpt-6.2-sol", OTHER: "private" }));
  assert.equal(env.CRACKTRO_RIG_LAYOUT_SCOUT, "gpt-6-luna");
  assert.equal(env.CRACKTRO_RIG_SLIDE_PRODUCER, "claude-sonnet-5.5,gpt-6.2-sol");
  assert.equal(env.CRACKTRO_RIG_EDITOR, "gpt-6.2-sol");
  assert.equal(env.CRACKTRO_RIG_STORY_PITCHER, "claude-opus-5.5,gpt-6.3-astra");
  assert.equal(env.CRACKTRO_RIG_STORY_ARCHITECT, "claude-opus-5.5");
  assert.equal(env.OTHER, undefined);
  assert.throws(() => modelEnvironment(models, { CRACKTRO_RIG_EDITOR: "claude-haiku-5.5" }), /incompatible/);
});

test("unavailable tiers are explicit and untrusted model IDs cannot add shell commands", () => {
  const models = [{ id: "gpt-6-luna", supportedReasoningEfforts: ["low", "high"] }];
  assert.match(modelEnvironment(models), /BLOCKED: .*Story architect/);
  assert.throws(() => modelEnvironment([]), /No compatible/);
  const id = "bad; echo unexpected";
  assert.throws(() => modelEnvironment([{ ...models[0], id }], { CRACKTRO_RIG_EDITOR: id }), /Invalid model ID/);
});

const plan = {
  audience: "Engineers", direction: "Compare queues",
  evidence: {
    E1: { kind: "observation", claim: "Two jobs waited", scope: "One run" },
    E2: { kind: "proposal", claim: "Add a worker", scope: "Future experiment" },
  },
  slides: [
    { id: "wait", job: "Show the queue", evidenceIds: ["E1"] },
    { id: "test", job: "Propose a test", evidenceIds: ["E2"] },
  ],
};

test("ready producers and rejected fields receive only their assigned evidence", () => {
  const draft = prepare("draft", plan, ["test"]);
  const edit = { id: "test", field: "caption", text: "It worked", defect: "Not measured", constraints: "Ask a question" };
  const facts = [{ id: "E2", ...plan.evidence.E2 }];
  assert.deepEqual(draft, { direction: plan.direction, slides: [{ id: "test", job: "Propose a test", evidence: facts }] });
  assert.deepEqual(prepare("repair", plan, [edit]).rejected, [{ ...edit, evidence: facts }]);
  assert.throws(() => prepare("draft", plan, ["unknown"]), /Unknown slide/);
  assert.throws(() => prepare("draft", { ...plan, evidence: {} }, ["wait"]), /E1/);
});

test("review joins Rank states in plan order and rejects cross-slide citations", () => {
  const records = plan.slides.map(({ id }) => ({
    id, text: { first: "Start", last: "End" }, captions: ["Spoken"], source: "private",
  }));
  const { slides } = prepare("review", plan, records);
  assert.deepEqual(slides[0], { id: "wait", first: "Start", last: "End", captions: ["Spoken"],
    evidence: [{ id: "E1", ...plan.evidence.E1 }] });
  const issue = { id: "wait", evidenceId: "E1", defect: "Missing scope", fix: "Say one run" };
  assert.ok(validReview(slides, [issue]));
  assert.ok(!validReview(slides, [{ ...issue, evidenceId: "E2" }]));
  assert.throws(() => prepare("review", plan, records.slice(1)), /complete plan/);
  assert.throws(() => prepare("review", plan, records.toReversed()), /presentation order/);
});

test("invalid drafts retry once on a distinct model without repeating accepted siblings", async () => {
  const copy = { headline: "Two jobs waited", subhead: "One run", captions: ["Measure the queue."] };
  for (const bad of [{ headline: "" }, { captions: [" "] }, { subhead: "[placeholder]" },
    { headline: "Two jobs}" }, { subhead: " x " }, { captions: ["X"] }]) {
    assert.ok(!validCopy({ ...copy, ...bad }));
  }
  assert.ok(validCopy({ ...copy, headline: "Set {x, y}" }));
  const calls = [];
  const results = await batches(plan.slides, tasks => Promise.all(tasks.map(run => run())), slide =>
    draftWithRetry(async model => {
      calls.push([slide.id, model]);
      return slide.id === "test" && model === "first" ? { ...copy, captions: ["x"] } : copy;
    }, ["first", "second"]));
  assert.deepEqual(calls, [["wait", "first"], ["test", "first"], ["test", "second"]]);
  assert.deepEqual(results, plan.slides.map(({ id }) => ({ id, reply: copy })));
  for (const models of [["pinned", "pinned"], ["first", "second", "third"]]) {
    const attempts = [];
    assert.equal(await draftWithRetry(async model => { attempts.push(model); return null; }, models), null);
    assert.deepEqual(attempts, [...new Set(models)].slice(0, 2));
  }
});

test("design gate reserves distinct alternatives without attaching stale beats", () => {
  const evidence = [{ id: "E1", denominator: "Shared passes within one benchmark" }];
  const comparisons = [{ evidenceId: "E1", denominator: evidence[0].denominator, requiresMatched: false }];
  const concept = name => ({ name, metaphor: name, mechanics: `Reveal ${name} without scrolling or dragging`, screens: 1, control: "step", comparisons });
  const result = (id, ...concepts) => ({ id, reply: {
    pick: concepts[0].name, concepts, narrative: { beats: [{ visual: "Reveal the comparison" }] },
  } });
  const results = [
    result("a", concept("Tape splice")),
    result("b", concept("The Tape-Splice Desk"), { ...concept("Clock"), mechanics: "Drag across four screens" }, concept("Gate")),
    result("c", concept("Gate"), concept("Queue")),
    result("d", { ...concept("Meter"), comparisons: [{ evidenceId: "E1", denominator: "All tasks" }] }),
    result("e", { ...concept("Clock"), mechanics: "Swipe across two screens" }),
    result("f", { ...concept("Map"), screens: 4 }),
    result("g", { ...concept("Atlas"), control: "other" }),
    result("h", { ...concept("Rail"), comparisons: [{ ...comparisons[0], requiresMatched: true }] }),
  ];
  const checked = checkDesigns(results.map(({ id }) => ({ slide: { id, evidence } })), results);
  assert.equal(checked[0], results[0]);
  assert.equal(checked[1].alternative.name, "Gate");
  assert.equal(checked[1].reply, undefined);
  assert.equal(checked[2].alternative.name, "Queue");
  assert.match(checked[3].reason, /denominator/);
  assert.match(checked[4].reason, /single-screen/);
  assert.ok(checked.slice(1).every(item => item.blocked));
  const matched = { slide: { id: "h", evidence: [{ ...evidence[0], matched: true }] } };
  assert.equal(checkDesigns([matched], [results[7]])[0], results[7]);
});

test("design uses selected drafts only and requires distinct concepts and grounded beats", () => {
  const [slide] = prepare("draft", plan, ["wait"]).slides;
  const copy = { headline: "Two jobs waited", subhead: "One run", captions: ["Observe the queue."] };
  const reply = { direction: plan.direction, slide, copy };
  const drafts = [{ id: "wait", reply }, { id: "test", blocked: true }];
  assert.deepEqual(approvedPackets(drafts, ["wait"]), { approved: [reply] });
  assert.throws(() => approvedPackets(drafts, ["test"]), /usable draft/);
  const concepts = ["Line", "Clock", "Ledger"].map(name => ({ name, metaphor: name, mechanics: `Reveal ${name}` }));
  const beats = ["Enter", "Wait"].map(visual => ({ visual, assertion: "Two jobs queued", evidence: ["E1"] }));
  const narrative = { thesis: copy.headline, limits: ["One run"], beats };
  const design = { concepts, narrative, pick: "Line", risk: "Hiding the count", rationale: "Visible queue" };
  assert.ok(validDesign(slide.evidence, design));
  assert.ok(!validDesign(slide.evidence, { ...design, pick: "Toggle" }));
  assert.ok(!validDesign(slide.evidence, { ...design, concepts: [concepts[0], concepts[1], concepts[0]] }));
  assert.ok(!validDesign(slide.evidence, { ...design, narrative: { ...narrative, beats: beats.slice(1) } }));
  assert.ok(!validDesign(slide.evidence, { ...design, narrative: { ...narrative, beats: [beats[0], { ...beats[1], evidence: ["E2"] }] } }));
});

test("recheck carries editorial decisions only for unchanged slides, audience and evidence", () => {
  const records = plan.slides.map(({ id }) => ({ id, text: { first: "Start", last: "End" }, captions: ["One run"] }));
  const prior = prepare("review", plan, records);
  const decisions = [
    { id: "wait", evidenceId: "E1", defect: "Missing scope", decision: "dismissed", reason: "Caption says one run" },
    { id: "test", evidenceId: "E2", defect: "Ambiguous", decision: "accepted", reason: "Must say proposed" },
  ];
  const current = structuredClone(prior);
  current.slides[1].first = "Proposed";
  assert.deepEqual(recheck(current, prior, decisions), { ...current, history: decisions.slice(0, 1) });
  current.slides[0].evidence[0].scope = "Two runs";
  assert.deepEqual(recheck(current, prior, decisions).history, []);
  assert.deepEqual(recheck({ ...prior, audience: "Managers" }, prior, decisions).history, []);
  assert.throws(() => recheck(current, prior, [{ ...decisions[0], evidenceId: "E2" }]), /Invalid editorial/);
});

test("repairs must change copy and meet inclusive word and character limits", () => {
  const edit = { text: "Old", maxWords: 2, maxChars: 9 };
  for (const replacement of ["  Old ", "TODO", "a b c", "Three jobs", " "]) {
    assert.equal(checkedRepair(edit, { replacement }), null);
  }
  assert.deepEqual(checkedRepair(edit, { replacement: "  Two jobs! " }), { replacement: "Two jobs!" });
});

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
