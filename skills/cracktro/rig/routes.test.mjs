import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEnv } from "node:util";
import { modelEnvironment } from "./models.mjs";
import { batches, completePitches, completeProposal, draftWithRetry, pitchSlots, reportDraftFailure, reportEditorFailure } from "./routes.mjs";
import { approvedPackets, challengePacket, challengeWithFallback, checkDesigns, combineChallenges, contractDefects, contractEdits, designWithRetry, prepare, recheck, repairWithRetry, resolveChallenge, resolveReview, reviewScope, validCopy, validDesign } from "./packets.mjs";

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
  const small = ["gpt-6-luna", "claude-haiku-5.5"].map(id => ({ id, supportedReasoningEfforts: ["high"] }));
  assert.equal(parseEnv(modelEnvironment(small)).CRACKTRO_RIG_EDITOR, "claude-haiku-5.5,gpt-6-luna");
  assert.equal(parseEnv(modelEnvironment([small[0], models[4]])).CRACKTRO_RIG_EDITOR, "gpt-6-luna");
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
    E1: { kind: "observation", claim: "Two jobs waited", scope: "One run",
      source: "Log A", sampleSize: "n=2", window: "Day 1" },
    E2: { kind: "proposal", claim: "Add a worker", scope: "Future experiment" },
  },
  slides: [
    { id: "wait", job: "Show the queue", evidenceIds: ["E1"] },
    { id: "test", job: "Propose a test", evidenceIds: ["E2"] },
  ],
};
const records = plan.slides.map(({ id }) => ({
  id, text: { first: "Start", steps: ["Predict"], last: "End" }, captions: ["Spoken"], source: "private",
  steps: 1, chartMotion: { total: 1, animated: 1 }, stepMotion: { changed: 1, moving: 0 }, flags: ["still-switch"],
  chartBoxes: [{ x: 20, y: 40, width: 200, height: 10 }], evidence: true,
}));

test("ready producers and rejected fields receive only their assigned evidence", () => {
  const draft = prepare("draft", plan, ["test"]);
  const edit = { id: "test", field: "caption", text: "It worked", defect: "Not measured", constraints: "Ask a question" };
  const facts = [{ id: "E2", ...plan.evidence.E2 }];
  assert.deepEqual(draft, { direction: plan.direction, slides: [{ id: "test", job: "Propose a test", evidence: facts }] });
  assert.deepEqual(prepare("repair", plan, [edit]).rejected, [{ ...edit, evidence: facts }]);
  assert.throws(() => prepare("draft", plan, ["unknown"]), /Unknown slide/);
  assert.throws(() => prepare("draft", { ...plan, evidence: {} }, ["wait"]), /E1/);
});

test("challenge relinks only unknown pairs once and retains valid findings when another blocks dispatch", async () => {
  const assignments = [{ ref: 1, id: "wait", evidenceId: "E2" }, { ref: 2, id: "test", evidenceId: "E2" }];
  const issue = { defect: "Leaked answer", fix: "Delay the headline" };
  const unknown = { ref: 7, ...issue };
  const result = await resolveChallenge(assignments, [{ ref: 2, ...issue }, unknown, { ref: 8, ...issue }], async invalid => {
    assert.deepEqual(invalid.map(item => item.ref), [7, 8]);
    return [null, 1];
  });
  assert.equal(result.blocked, true);
  assert.match(result.errors[0], /Finding 2: unknown assignment for ref 7/);
  assert.deepEqual(result.assignments, assignments);
  assert.deepEqual(result.unresolved, [unknown]);
  assert.deepEqual(result.issues, [{ ...issue, id: "test", evidenceId: "E2" }, { ...issue, id: "wait", evidenceId: "E2" }]);
  assert.deepEqual(await resolveChallenge(assignments, [], assert.fail), { issues: [] });
  await assert.rejects(resolveChallenge(assignments), /Missing challenge/);
});

test("editor diagnostics preserve failures without exposing model text", async t => {
  const log = t.mock.method(console, "error", () => {});
  const context = { turn: 2, response: "private" };
  await reportEditorFailure(context, async () => {});
  await assert.rejects(reportEditorFailure(context, async () => { throw new Error("private"); }), /private/);
  await reportEditorFailure(context, async () => { context.error = { kind: "parse", message: "private" }; });
  await reportEditorFailure(context, async () => {
    context.error = { kind: "validation", message: "Agent agent output validation failed: $.issues[0].ref: expected integer, got string (private)" };
  });
  await reportDraftFailure(context, async () => {
    context.error = { kind: "validation", message: "Agent agent output validation failed: $.headline: missing required field (expected string)" };
  });
  assert.deepEqual(log.mock.calls.map(call => call.arguments[0]), [
    "Rig editor: request, turn 2, response chars 7", "Rig editor: parse, turn 2, response chars 7",
    "Rig editor: validation, turn 2, response chars 7, $.issues[0].ref invalid value",
    "Rig draft: validation, turn 2, response chars 7, $.headline missing",
  ]);
});

test("challenge retries only unusable verdicts on a distinct model and preserves real findings", async t => {
  const log = t.mock.method(console, "error", () => {});
  const assignments = [{ ref: 3, id: "private", evidenceId: "E3" }];
  const clear = { answer: " CLEAR " };
  const good = { ref: 3, defect: "Early answer", fix: "Delay the reveal" };
  const concerns = { answer: "3 | Early answer | Delay the reveal" };
  const blank = { ref: 3, defect: "", fix: "private" };
  const mixed = { answer: `${concerns.answer}\r\n3 |  | private` };
  const run = (first, second, models = ["primary", "alternate", "extra"]) =>
    challengeWithFallback(assignments, models, async model => {
      if (model === "primary") return first;
      assert.equal(model, "alternate");
      assert.notEqual(second, undefined);
      return second;
    }, assert.fail);
  assert.equal((await run(clear)).attempts, 1);
  assert.equal((await run(concerns)).attempts, 1);
  const multiple = await run({ answer: `${concerns.answer}\n\n3|Missing unit|Label the axis` });
  assert.deepEqual(multiple.issues.map(issue => issue.defect), ["Early answer", "Missing unit"]);
  for (const first of [null, { answer: " " }, { answer: "UNCERTAIN" }, { answer: "3|x|x" },
    { answer: `CLEAR\n${concerns.answer}` }, { answer: "3 | missing fix" }, { answer: "E3|bad|ref" },
    { answer: "3|a|b|c" }, { answer: "private" }, mixed]) {
    const result = await run(first, concerns);
    assert.equal(result.attempts, 2);
    assert.equal(result.blocked, undefined);
    assert.equal(result.issues.length, 1);
  }
  const recovered = await run(mixed, clear);
  assert.equal(recovered.issues[0].defect, good.defect);
  const pinned = await run(mixed, undefined, ["primary", "primary"]);
  assert.equal(pinned.attempts, 1);
  assert.equal(pinned.blocked, true);
  assert.deepEqual(pinned.unresolved, [blank]);
  const exhausted = await run(null, mixed);
  assert.equal(exhausted.blocked, true);
  assert.equal(exhausted.issues.length, 1);
  assert.match(exhausted.errors[1], /defect blank/);
  assert.ok(log.mock.calls.every(call => !call.arguments[0].includes("private")));
  assert.deepEqual(combineChallenges([{ id: "a", reply: recovered }, { id: "b", reply: exhausted }], []).verdicts,
    [{ id: "a", verdict: "concerns", attempts: 2 }, { id: "b", verdict: "uncertain", attempts: 2 }]);
});

test("missing and placeholder challenge replies block only their scenes and preserve coverage", async () => {
  const issue = { ref: 1, defect: "False tie", fix: "placeholder" };
  const filler = { ref: 1, defect: "x", fix: "x" };
  const unknown = { ...filler, ref: 9 };
  const reply = await resolveChallenge([{ ref: 1, id: "tie", evidenceId: "E1" }], [issue, filler, unknown], assert.fail);
  const valid = { id: "test", evidenceId: "E3", defect: "Late stop", fix: "Stop immediately" };
  const report = combineChallenges([{ id: "tie", reply }, { id: "split", blocked: true },
    { id: "test", reply: { issues: [valid] } }, { id: "end", reply: { issues: [] } }],
    [{ id: "split", assignments: [{ ref: 2, id: "split", evidenceId: "E2" }] }]);
  assert.deepEqual(report.assignments.map(item => item.ref), [1, 2]);
  assert.deepEqual(report.reviewedIds, ["test", "end"]);
  assert.deepEqual(report.blockedIds, ["tie", "split"]);
  assert.match(report.errors.at(-1), /split: missing challenge/);
  assert.deepEqual(report.issues, [valid]);
  assert.deepEqual(report.unresolved, [issue, filler, unknown]);
});

test("review joins Rank states in plan order and rejects cross-slide citations", () => {
  const { slides } = prepare("review", plan, records);
  assert.deepEqual(slides[0], { id: "wait", first: "Start", last: "End", captions: ["Spoken"],
    steps: ["Predict"], chartMotion: records[0].chartMotion, stepMotion: records[0].stepMotion, flags: ["still-switch"],
    chartBoxes: records[0].chartBoxes, evidenceControl: true,
    evidence: [{ id: "E1", kind: "observation", claim: "Two jobs waited", scope: "One run", credit: "Log A · n=2 · Day 1" }] });
  assert.throws(() => prepare("review", plan, [{ ...records[0], steps: 2 }, records[1]]), /Incomplete Rank/);
  const missing = structuredClone(plan);
  delete missing.evidence.E1.sampleSize;
  assert.throws(() => prepare("draft", missing, ["wait"]), /sampleSize/);
  const issue = { id: "wait", evidenceId: "E1", defect: "Missing scope in A | B | C | D", fix: "Say one run" };
  const report = { verdict: "concerns", issues: [issue] };
  assert.deepEqual(resolveReview(slides, report), { issues: [issue], reviewedIds: ["wait", "test"] });
  const partial = resolveReview(slides, { ...report, issues: [issue, { ...issue, evidenceId: "E2" }] });
  assert.equal(partial.blocked, true);
  assert.deepEqual(partial.issues, [issue]);
  assert.deepEqual(partial.blockedIds, ["wait"]);
  assert.deepEqual(partial.reviewedIds, ["test"]);
  assert.equal(partial.unresolved[0].evidenceId, "E2");
  assert.match(partial.errors[0], /Finding 2: unassigned evidence ID for wait/);
  assert.throws(() => prepare("review", plan, records.slice(1)), /complete plan/);
  assert.throws(() => prepare("review", plan, records.toReversed()), /presentation order/);
  const header = { ...records[0], id: "band-1", kind: "header" };
  assert.deepEqual(prepare("review", plan, [records[0], header, records[1]]).slides.map(slide => slide.id),
    records.map(record => record.id), "verifier records.json may include generated band headers");
  assert.throws(() => prepare("review", plan, [...records, { ...records[0], id: "extra", kind: "slide" }]), /complete plan/);
});

test("only explicit clear completes an empty review; uncertain scope blocks all requested IDs", () => {
  const { slides } = prepare("review", plan, records);
  const issue = { id: "wait", evidenceId: "E1", defect: "Wrong unit", fix: "Correct unit" };
  assert.deepEqual(resolveReview(slides, { verdict: "clear", issues: [] }), { issues: [], reviewedIds: ["wait", "test"] });
  const malformed = resolveReview(slides, { verdict: "concerns", issues: [{ ...issue, defect: "private copy", fix: " X " }] });
  assert.deepEqual(malformed.blockedIds, ["wait"]);
  assert.deepEqual(malformed.reviewedIds, ["test"]);
  assert.match(malformed.errors[0], /fix placeholder/);
  assert.doesNotMatch(malformed.errors[0], /private copy/);
  for (const report of [{ verdict: "concerns", issues: [] }, { verdict: "uncertain", issues: [] },
    { verdict: "concerns", issues: [{ ...issue, id: "unknown" }] },
    { verdict: "uncertain", issues: [issue] }, { verdict: "clear", issues: [issue] }]) {
    const result = resolveReview(slides, report);
    assert.deepEqual(result.blockedIds, ["wait", "test"]);
    assert.deepEqual(result.reviewedIds, []);
    if (report.issues.includes(issue)) assert.deepEqual(result.issues, [issue]);
  }
});

test("invalid drafts retry once on a distinct model without repeating accepted siblings", async t => {
  const log = t.mock.method(console, "error", () => {});
  const copy = { headline: "Two jobs waited", subhead: "One run", captions: ["What changed?", "Measure the queue."] };
  for (const bad of [{ headline: "" }, { captions: ["Only one turn"] }, { captions: ["Ask", " "] }, { subhead: "[placeholder]" },
    { subhead: "One run','revealHeadline':'Two jobs" }, { captions: ['Ask", "headline": "Wait', "Reply"] },
    { headline: "Two jobs}" }, { subhead: " x " }, { captions: ["Ask", "X"] }]) {
    assert.ok(!validCopy({ ...copy, ...bad }));
  }
  assert.ok(validCopy({ ...copy, headline: "Set {x, y}" }));
  assert.ok(validCopy({ ...copy, subhead: "One run, 'headline' and all" }));
  assert.ok(validCopy({ ...copy, subhead: "Queue [A] (one run)" }));
  const calls = [];
  const results = await batches(plan.slides, tasks => Promise.all(tasks.map(run => run())), slide =>
    draftWithRetry(async model => {
      calls.push([slide.id, model]);
      return slide.id === "test" && model === "first" ? { ...copy, captions: ["x"] } : copy;
    }, ["first", "second"]));
  assert.deepEqual(calls, [["wait", "first"], ["test", "first"], ["test", "second"]]);
  assert.deepEqual(log.mock.calls.map(call => call.arguments[0]), ["Rig draft: invalid copy, retrying"]);
  assert.deepEqual(results, plan.slides.map(({ id }) => ({ id, reply: copy })));
  for (const models of [["pinned", "pinned"], ["first", "second", "third"]]) {
    const attempts = [];
    assert.equal(await draftWithRetry(async model => { attempts.push(model); return null; }, models), null);
    assert.deepEqual(attempts, [...new Set(models)].slice(0, 2));
    assert.equal(log.mock.calls.at(-1).arguments[0], "Rig draft: missing reply, blocked");
  }
});

test("strict draft replies omit null reveals from packets and retry leaked stage directions", async t => {
  t.mock.method(console, "error", () => {});
  const copy = { headline: "Which queue?", subhead: "One run", captions: ["Predict", "Queue A"] };
  const result = await draftWithRetry(async model => model === "primary"
    ? { ...copy, subhead: "One run.](reveal after advance)", revealHeadline: null }
    : { ...copy, revealHeadline: null }, ["primary", "alternate"]);
  assert.deepEqual(result, copy);
  const reveal = { ...copy, revealHeadline: "Queue A finished first" };
  assert.deepEqual(await draftWithRetry(async () => reveal, ["primary"]), reveal);
});

test("design retries incomplete proposals once, not valid designs or missing calls", async t => {
  t.mock.method(console, "error", () => {});
  const evidence = [{ id: "E1" }];
  const concepts = ["Clock", "Ledger", "Line"].map(name => ({ name, metaphor: name, mechanics: `Reveal ${name}` }));
  const design = { concepts, pick: "Clock", risk: "Ambiguous time", rationale: "Clock shows delay",
    narrative: { thesis: "Wait times grew", limits: ["One run"],
      beats: ["Start", "Finish"].map(visual => ({ visual, assertion: "Two jobs waited", evidence: ["E1"] })) } };
  const filler = { ...design, concepts: [concepts[0]], risk: "x" };
  for (const [first, second, expected, calls] of [[design, null, design, 1], [null, design, null, 1],
    [filler, design, design, 2], [filler, { ...design, rationale: "x" }, null, 2]]) {
    const ask = t.mock.fn(async correction => correction ? second : first);
    assert.equal(await designWithRetry(evidence, ask), expected);
    assert.equal(ask.mock.callCount(), calls);
  }
});

test("design gate reserves distinct alternatives without attaching stale beats", () => {
  const evidence = [{ id: "E1", kind: "observation", denominator: "Shared passes within one benchmark", unit: "tokens" }];
  const comparisons = [{ evidenceId: "E1", denominator: evidence[0].denominator, requiresMatched: false,
    unit: "tokens", geometry: "proportional-length", baseline: "zero", scale: "1px per token" }];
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
    result("i", { ...concept("Rule"), comparisons: [{ ...comparisons[0], baseline: "first total" }] }),
    result("j", { ...concept("Roll"), comparisons: [{ ...comparisons[0], unit: "tasks" }] }),
  ];
  const checked = checkDesigns(results.map(({ id }) => ({ slide: { id, evidence } })), results);
  assert.equal(checked[0], results[0]);
  assert.equal(checked[1].alternative.name, "Gate");
  assert.deepEqual(checked[1].concepts, results[1].reply.concepts);
  assert.equal(checked[1].reply, undefined);
  assert.equal(checked[2].alternative.name, "Queue");
  assert.match(checked[3].reason, /denominator/);
  assert.match(checked[4].reason, /single-screen/);
  assert.ok(checked.slice(1).every(item => item.blocked));
  const matched = { slide: { id: "h", evidence: [{ ...evidence[0], matched: true }] } };
  assert.equal(checkDesigns([matched], [results[7]])[0], results[7]);
  const picks = [results[0], result("b", { ...concept("Clock"), mechanics: "Use arrow keys to move to the next step" }),
    result("c", { ...concept("Dial"), mechanics: "Use arrow keys to set a guess" }),
    result("d", { ...concept("Meter"), mechanics: "Move a marker, then press Enter to lock it" })];
  const checks = checkDesigns(picks.map(({ id }) => ({ slide: { id, evidence } })), picks);
  assert.equal(checks[1].reviewGeometryWith, "a");
  assert.equal(checks[1].reply, picks[1].reply);
  assert.ok(checks.slice(2).every(item => item.blocked));
  const mixed = result("switch", { ...concept("Lever"), comparisons: [
    ...comparisons, { ...comparisons[0], evidenceId: "E2", denominator: "All calls", unit: "calls" },
  ] });
  const slide = { id: mixed.id, evidence: [...evidence, { id: "E2", kind: "observation", denominator: "All calls", unit: "calls" }] };
  const [warning] = checkDesigns([{ slide }], [mixed]);
  assert.equal(warning.reviewDenominators, true);
  assert.equal(warning.reply, mixed.reply);
  for (const kind of ["proposal", "illustration"]) {
    const scoped = { ...slide, evidence: [evidence[0], { ...slide.evidence[1], kind }] };
    const observed = result("switch", concept("Lever"));
    assert.equal(checkDesigns([{ slide: scoped }], [observed])[0].reply, observed.reply);
    assert.equal(checkDesigns([{ slide: scoped }], [mixed])[0].blocked, true);
  }
});

test("design uses selected drafts only and requires distinct concepts and grounded beats", () => {
  const [slide] = prepare("draft", plan, ["wait"]).slides;
  const copy = { headline: "How many waited?", revealHeadline: "Two jobs waited", subhead: "One run", captions: ["Where?", "Observe the queue."] };
  for (const revealHeadline of ["placeholder", " HOW  MANY WAITED? ", "E1 shows two jobs", "Two jobs}"]) {
    assert.equal(validCopy({ ...copy, revealHeadline }, slide.evidence), false);
  }
  const reply = { direction: plan.direction, slide, copy };
  const drafts = [{ id: "wait", reply }, { id: "test", blocked: true }];
  assert.deepEqual(approvedPackets(drafts, ["wait"]), { approved: [reply] });
  assert.throws(() => approvedPackets(drafts, ["test"]), /usable draft/);
  const concepts = ["Line", "Clock", "Ledger"].map(name => ({ name, metaphor: name, mechanics: `Reveal ${name}`,
    screens: 1, control: "step", comparisons: [] }));
  const beats = ["Enter", "Wait"].map(visual => ({ visual, assertion: "Two jobs queued", evidence: ["E1"] }));
  const narrative = { thesis: copy.headline, limits: ["One run"], beats };
  const design = { concepts, narrative, pick: "Line", risk: "Hiding the count", rationale: "Visible queue" };
  const designs = [{ id: "wait", reply: design, reviewGeometryWith: "old", reviewDenominators: true }];
  const challenge = challengePacket(plan, drafts, designs);
  assert.deepEqual(challenge.scenes, [{ slide, copy, concept: concepts[0], beats, finale: false }]);
  assert.deepEqual(contractDefects(challenge), []);
  const mixed = structuredClone(plan);
  mixed.slides[0].evidenceIds.push("E2");
  mixed.evidence.E1.denominator = "All jobs";
  mixed.evidence.E1.unit = "jobs";
  mixed.evidence.E2 = { ...plan.evidence.E1, claim: "Three workers started",
    denominator: "All workers", unit: "workers" };
  const [updated] = prepare("draft", mixed, ["wait"]).slides;
  const revised = structuredClone(design);
  revised.concepts[0].comparisons = updated.evidence.map(({ id, denominator, unit }) => ({
    evidenceId: id, denominator, unit, requiresMatched: false, geometry: "other", baseline: "empty", scale: "separate",
  }));
  const packet = challengePacket(mixed, [{ id: "wait", reply: { ...reply, slide: updated } }], [{ id: "wait", reply: revised }]);
  assert.equal(packet.scenes[0].reviewDenominators, true);
  assert.throws(() => challengePacket(plan, drafts, [{ id: "wait", blocked: true }]), /Blocked/);
  assert.throws(() => challengePacket({ ...plan, direction: "Other" }, drafts, designs), /stale design: wait: draft direction/);
  assert.throws(() => challengePacket(mixed, drafts, designs), /wait: refresh draft.slide.*evidence order/);
  assert.throws(() => challengePacket(mixed, [{ id: "wait", reply: { ...reply, slide: updated } }], designs),
    /wait: Comparison denominator differs from evidence/);
  assert.ok(validDesign(slide.evidence, design));
  assert.ok(!validDesign(slide.evidence, { ...design, pick: "Toggle" }));
  assert.ok(!validDesign(slide.evidence, { ...design, concepts: [concepts[0], concepts[1], concepts[0]] }));
  assert.ok(!validDesign(slide.evidence, { ...design, narrative: { ...narrative, beats: beats.slice(1) } }));
  assert.ok(!validDesign(slide.evidence, { ...design, narrative: { ...narrative, beats: [beats[0], { ...beats[1], evidence: ["E2"] }] } }));
});

test("draft gate catches internal IDs and duplicate headlines before design", async () => {
  const copy = { headline: "One queue", subhead: "One run", captions: ["Where?", "Here."] };
  const example = structuredClone(plan);
  example.evidence.E2.kind = "illustration";
  const { slides } = prepare("draft", example, ["wait", "test"]);
  assert.equal(slides[1].evidence[0].kind, "illustration");
  assert.deepEqual(await draftWithRetry(async model => model === "first"
    ? { ...copy, captions: ["Where?", "See [E1]."] } : copy, ["first", "next"], slides[0].evidence), copy);
  const drafts = slides.map(slide => ({ id: slide.id, reply: { slide, copy: { ...copy } } }));
  drafts[1].reply.copy.headline = " ONE   QUEUE ";
  assert.throws(() => approvedPackets(drafts, ["wait", "test"]), /Duplicate headline for test and wait/);
});

test("recheck skips one-pixel sampled width noise only for the same resolved Rank source", () => {
  const measured = structuredClone(records);
  measured[0].fingerprint = "170ee57d38f8";
  const prior = prepare("review", plan, structuredClone(measured));
  const ids = () => recheck(prepare("review", plan, measured), prior, []).reviewIds;
  measured[0].chartBoxes[0].width++;
  assert.deepEqual(ids(), []);
  measured[0].chartBoxes[0].width++;
  assert.deepEqual(ids(), ["wait"]);
  measured[0].chartBoxes[0].width--;
  measured[0].fingerprint = "170ee57d38f9";
  assert.deepEqual(ids(), ["wait"]);
  measured[0].fingerprint = "170ee57d38f8";
  measured[0].text.steps[0] = "Reveal";
  assert.deepEqual(ids(), ["wait"]);
});

test("recheck retains accepted defects through copy edits but drops stale decisions", () => {
  const prior = prepare("review", plan, records);
  const decisions = [
    { id: "wait", evidenceId: "E1", defect: "Missing scope", decision: "dismissed", reason: "Caption says one run" },
    { id: "test", evidenceId: "E2", defect: "Ambiguous", decision: "accepted", reason: "Must say proposed" },
  ];
  const current = structuredClone(prior);
  current.slides[1].steps[0] = "Answer revealed";
  assert.deepEqual(reviewScope(recheck(current, prior, decisions)).history, decisions.slice(1));
  current.slides[1].first = "Proposed";
  assert.deepEqual(recheck(current, prior, decisions), { ...current, history: decisions, reviewIds: ["test"] });
  assert.deepEqual(reviewScope(recheck(prior, prior, decisions)).slides.map(s => s.id), ["test"]);
  current.slides[0].first = "New opening";
  assert.deepEqual(recheck(current, prior, decisions).history, decisions.slice(1));
  current.slides[1].evidence[0].scope = "Two runs";
  assert.deepEqual(recheck(current, prior, decisions).history, []);
  assert.deepEqual(recheck(current, prior, decisions).reviewIds, ["wait", "test"]);
  assert.deepEqual(recheck({ ...prior, audience: "Managers" }, prior, decisions).history, []);
  assert.throws(() => recheck(current, prior, [{ ...decisions[0], evidenceId: "E2" }]), /Invalid editorial/);
});

test("source limitations survive copy edits but not new evidence", () => {
  const prior = prepare("review", plan, records);
  const decisions = [{ id: "wait", evidenceId: "E1", defect: "Missing date", decision: "dismissed",
    reason: "Only relative days available", evidenceLimit: true }];
  const current = structuredClone(prior);
  current.slides[0].first = "New wording";
  assert.deepEqual(reviewScope(recheck(current, prior, decisions)).history, decisions);
  current.slides[0].evidence[0].credit = "Tuesday";
  assert.deepEqual(recheck(current, prior, decisions).history, []);
});

test("editor separates hidden text per frame without changing Rank or repeated labels", () => {
  const text = { ...records[1].text, first: "Guess. Fast won. A or A?", hiddenAtEntry: ["Fast won.", "A"],
    steps: ["Fast won. hidden", "Fast won."], hiddenByStep: [["Fast won.", "hidden"], []] };
  const packet = prepare("review", plan, [records[0], { ...records[1], steps: 2, text }]);
  const slide = packet.slides[1];
  const entry = "Guess. [aria-hidden] A or A?";
  const scoped = reviewScope(packet).slides[1];
  assert.equal(scoped.first, entry);
  assert.deepEqual(scoped.steps, ["[aria-hidden] [aria-hidden]", "Fast won."]);
  assert.deepEqual(slide.steps, ["Fast won. hidden", "Fast won."]);
  assert.equal(reviewScope({ ...packet, reviewIds: [packet.slides[0].id] }).boundaries[0].entry, entry);
  assert.equal(slide.first, "Guess. Fast won. A or A?");
});

test("editor sees both transitions around a revision without re-reviewing unchanged slides", () => {
  const prior = prepare("review", plan, records);
  const [left, middle] = prior.slides;
  const right = { ...left, id: "end", first: "Decide", captions: ["Next"] };
  prior.slides.push(right);
  const groups = [{ label: "Wait", marks: [{ label: "Job A", selected: true }] }];
  const text = { ...records[0].text, hiddenAtEntry: ["5.2×"], diagramLabels: ["Two jobs per run"],
    buttonLabels: ["Try again"], liveFeedback: ["Editing leads"],
    pressedControls: [{ label: "Feedback", pressed: false }] };
  const scoped = reviewScope(prepare("review", plan, [{ ...records[0], text, chartGroups: groups }, records[1]]));
  assert.deepEqual(scoped.slides[0].hiddenAtEntry, ["5.2×"]);
  assert.deepEqual(scoped.slides[0].pressedControls, text.pressedControls);
  assert.deepEqual(scoped.slides[0].buttonLabels, text.buttonLabels);
  assert.deepEqual(scoped.slides[0].liveFeedback, text.liveFeedback);
  assert.deepEqual(scoped.slides[0].diagramLabels, text.diagramLabels);
  assert.deepEqual(scoped.slides[0].chartGroups, groups);
  assert.ok(scoped.slides.every(slide => !("chartBoxes" in slide)));
  assert.deepEqual(reviewScope(recheck(prior, prior, [])).slides, []);
  const revised = { ...middle, captions: ["Open", "Close"] };
  const current = { ...prior, slides: [left, revised, right] };
  const scope = reviewScope(recheck(current, prior, []));
  const { chartBoxes, ...editorial } = revised;
  assert.deepEqual(scope.slides, [editorial]);
  assert.deepEqual(scope.boundaries, [
    { from: left.id, to: middle.id, exit: left.last, entry: middle.first, outgoing: left.captions.at(-1), incoming: "Open" },
    { from: middle.id, to: right.id, exit: middle.last, entry: right.first, outgoing: "Close", incoming: "Next" },
  ]);
  const reordered = { ...prior, slides: prior.slides.toReversed() };
  assert.deepEqual(reviewScope(recheck(reordered, prior, [])).slides.map(s => s.id), reordered.slides.map(s => s.id));
  assert.throws(() => reviewScope({ ...prior, reviewIds: ["unknown"] }), /Invalid editorial/);
});

test("repairs cannot add a verdict to a question or invent an unassigned percentage", async () => {
  const edit = { text: "Who decides?", questionOnly: true, evidence: [{ claim: "43% of calls" }] };
  const repair = replacement => repairWithRetry(edit, async () => ({ replacement }));
  assert.deepEqual(await repair("Decider not yet named. Should we run it?"), { blocked: true, reason: "question-only" });
  assert.deepEqual(await repair("Was it 35%?"), { blocked: true, reason: "unsupported-number" });
  assert.deepEqual(await repair("Was it 43%?"), { replacement: "Was it 43%?" });
  assert.deepEqual(await repair("Was it 43 percent?"), { replacement: "Was it 43 percent?" });
  for (const text of ["Was it 43?", "Was it 43 percentage points?", "Was it 35 percent?"]) {
    assert.deepEqual(await repair(text), { blocked: true, reason: "unsupported-number" });
  }
});

test("repairs retry only once with the reason and keep inclusive word and character limits", async () => {
  const edit = { text: "Old", maxWords: 2, maxChars: 9 };
  assert.deepEqual(await repairWithRetry({ ...edit, avoid: ["cost per"] }, async reason =>
    ({ replacement: reason === "forbidden-phrase" ? "Two jobs!" : "COST  per" })), { replacement: "Two jobs!" });
  assert.deepEqual(await repairWithRetry({ ...edit, evidence: [{ id: "E1" }] }, async () =>
    ({ replacement: "See E1" })), { blocked: true, reason: "internal-evidence-id" });
  for (const [replacement, reason] of [["  Old ", "unchanged"], ["TODO", "invalid-copy"],
    ["a b c", "word-limit"], ["Three jobs", "character-limit"], [" ", "invalid-copy"]]) {
    const attempts = [];
    const result = await repairWithRetry(edit, async why => { attempts.push(why); return { replacement }; });
    assert.deepEqual(attempts, [undefined, reason]);
    assert.deepEqual(result, { blocked: true, reason });
  }
  assert.deepEqual(await repairWithRetry(edit, async why => why ? { replacement: "  Two jobs! " } : null),
    { replacement: "Two jobs!" });
  assert.deepEqual(await repairWithRetry(edit, async why => {
    assert.equal(why, undefined);
    return { replacement: "Two jobs!" };
  }), { replacement: "Two jobs!" });
});

test("spoken multiplier repairs preserve the evidence unit and exact wording", async () => {
  const correct = exactReplacement => repairWithRetry({ text: "Old", exactReplacement,
    evidence: [{ claim: "5.2× the baseline" }] }, assert.fail);
  const replacement = "5.2 times as many tokens";
  assert.deepEqual(await correct(replacement), { replacement });
  for (const text of ["The largest ratio in Figure 2 is 5.2 times.", "5.2 times the tokens of Pi"]) {
    const edit = { text: "Old", exactReplacement: text, evidence: [{ claim: "Figure 2: 5.2× the baseline" }] };
    assert.deepEqual(await repairWithRetry(edit, assert.fail), { replacement: text });
  }
  for (const wrong of ["5.2 times more tokens", "5.2 tokens", "5.2%", "5.3 times as many", "Ran 5.2 times.", "The ratio was 5.2 times more."]) {
    assert.deepEqual(await correct(wrong), { blocked: true, reason: "unsupported-number" });
  }
});

test("exact corrections run the same checks without calling a writer or rewriting a rejection", async () => {
  const edit = { text: "88% of tasks", evidence: [{ claim: "88% of runs passed" }], maxWords: 3 };
  const correct = exactReplacement => repairWithRetry({ ...edit, exactReplacement }, assert.fail);
  assert.deepEqual(await correct("88% of runs"), { replacement: "88% of runs" });
  assert.deepEqual(await correct("99% of runs"), { blocked: true, reason: "unsupported-number" });
  assert.deepEqual(await correct("88% of the runs"), { blocked: true, reason: "word-limit" });
  assert.deepEqual(await correct("88% of tasks"), { blocked: true, reason: "unchanged" });
});

test("synthesis requires a full set of supported pitches, including on resume", () => {
  const pitches = ["Journey", "Mechanics", "Tradeoff"].map(hook => ({
    hook, thesis: "A claim", questions: ["Why?"], payoff: "A decision", evidenceIds: ["E1"], caveats: [],
  }));
  assert.ok(completePitches(pitches));
  assert.deepEqual(pitchSlots([{ ...pitches[0], hook: " " }, ...pitches.slice(1)]),
    [null, pitches[1], pitches[2]]);
  assert.ok(!completePitches(pitches.slice(1)));
  assert.ok(!completePitches([pitches[0], null, pitches[2]]));
  assert.ok(!completePitches([{ ...pitches[0], evidenceIds: [" "] }, ...pitches.slice(1)]));
  const proposal = { arc: pitches[0], rationale: "The question sets up the decision." };
  assert.ok(completeProposal(proposal));
  assert.ok(!completeProposal(null));
  assert.ok(!completeProposal({ ...proposal, rationale: " " }));
  for (const missing of [{ hook: "" }, { thesis: " " }, { payoff: "" }, { questions: ["Why?", ""] }]) {
    assert.ok(!completeProposal({ ...proposal, arc: { ...proposal.arc, ...missing } }));
  }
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

function contractScene({ id = "gap", evidence, copy = {}, comparisons = [], beats, finale = false } = {}) {
  const facts = evidence ?? [
    { id: "E1", kind: "observation", claim: "Pass rate was 42% with the default harness", scope: "SWE tasks" },
    { id: "E2", kind: "observation", claim: "Pass rate was 54% with the tuned harness", scope: "SWE tasks" },
  ];
  return {
    slide: { id, job: "Compare", evidence: facts },
    copy: { headline: "The harness moved the pass rate", subhead: "Same tasks, two harnesses",
      captions: ["Host: what changed?", "Builder: only the harness."], ...copy },
    concept: { name: "Gauge", metaphor: "Dial", mechanics: "Step", screens: 1, control: "step", comparisons },
    beats: beats ?? [{ assertion: "Baseline", visual: "Dial", evidence: [facts[0].id] }],
    finale,
  };
}

test("contract checks reject unsupported figures but accept stated and derived ones", () => {
  const wrong = contractScene({ copy: { headline: "An 88% gap from the harness" } });
  const defects = contractDefects({ scenes: [wrong] });
  assert.deepEqual(defects.map(item => [item.id, item.owner, item.field, item.defect]),
    [["gap", "draft", "headline", "unsupported-number: 88%"]]);
  assert.deepEqual(contractEdits({ scenes: [wrong] }, defects).map(edit => [edit.field, edit.text]),
    [["headline", "An 88% gap from the harness"]]);
  const valid = contractScene({ copy: { headline: "A 12-point gain on the same 2 suites",
    subhead: "From 42% to 54%", captions: ["Host: how much relatively?", "Builder: about 28.6% higher."] } });
  assert.deepEqual(contractDefects({ scenes: [valid] }), []);
});

test("contract matches spoken percentages to evidence without rewriting captions", () => {
  const evidence = [{ id: "F7", kind: "observation", claim: "Reads lead tool calls (43%)" }];
  const copy = { captions: ["Reads lead, at 43 percent of tool calls."] };
  assert.deepEqual(contractDefects({ scenes: [contractScene({ evidence, copy })] }), []);
});

test("contract accepts a possessive multiplier and routes missing or unsupported reveals to repair", () => {
  for (const name of ["Pi's", "Pi’s"]) {
    const evidence = [{ id: "E1", kind: "observation", claim: `OpenCode averaged 5.2 times ${name} tokens` }];
    const copy = { headline: "How large was the gap?", revealHeadline: "OpenCode averaged 5.2× Pi's tokens" };
    const scene = contractScene({ evidence, copy });
    const packet = { scenes: [scene] };
    assert.deepEqual(contractDefects(packet), []);
    for (const text of ["5.2 times more tokens", "5.2% of tokens", "5.2 tokens", undefined]) {
      scene.copy.revealHeadline = text;
      const edits = contractEdits(packet, contractDefects(packet));
      assert.deepEqual(edits.map(edit => [edit.field, edit.text]), [["revealHeadline", text ?? ""]]);
    }
  }
});

test("contract checks keep proposals and illustrations out of measured comparisons", () => {
  const evidence = [
    { id: "E1", kind: "observation", claim: "117 turns per task", scope: "measured runs", denominator: "tasks", unit: "turns" },
    { id: "E5", kind: "proposal", claim: "Test caching per group", scope: "next experiment", denominator: "groups", unit: "turns" },
  ];
  const comparison = evidenceId => ({ evidenceId, denominator: "tasks", requiresMatched: false, unit: "turns",
    baseline: "zero", geometry: "proportional-length", scale: "linear" });
  const proposed = contractScene({ evidence, copy: { headline: "117 turns per task" }, comparisons: [comparison("E1"), comparison("E5")] });
  assert.deepEqual(contractDefects({ scenes: [proposed] }).map(item => [item.owner, item.defect]),
    [["design", "proposal-as-measurement: E5"]]);
  const observed = contractScene({ evidence, copy: { headline: "117 turns per task" }, comparisons: [comparison("E1")] });
  assert.deepEqual(contractDefects({ scenes: [observed] }), []);
});

test("contract checks require reveals, finale decisions and an observed baseline", () => {
  const prediction = contractScene({ copy: { headline: "Which harness wins?" } });
  assert.deepEqual(contractDefects({ scenes: [prediction] }).map(item => item.defect), ["missing-reveal"]);
  const revealed = contractScene({ copy: { headline: "Which harness wins?", revealHeadline: "The tuned harness passed more tasks" } });
  assert.deepEqual(contractDefects({ scenes: [revealed] }), []);
  const proposalOnly = contractScene({ finale: true, copy: { headline: "Should we test caching?" },
    evidence: [{ id: "E5", kind: "proposal", claim: "Test caching per group", scope: "next experiment" }] });
  assert.deepEqual(contractDefects({ scenes: [proposalOnly] }).map(item => [item.owner, item.defect]), [
    ["draft", "finale-decision: question without a stated decision"],
    ["plan", "finale-boundary: proposal without an observed baseline"],
  ]);
  const unknown = contractScene({ beats: [{ assertion: "A", visual: "B", evidence: ["E9"] }] });
  assert.deepEqual(contractDefects({ scenes: [unknown] }).map(item => item.defect), ["unknown-evidence: E9"]);
});
