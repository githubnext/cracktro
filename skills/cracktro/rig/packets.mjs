import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

function usable(text) {
  return typeof text === "string" && !!text.trim() &&
    !/^(?:placeholder|todo|tbd|lorem ipsum)\b|\[(?:insert\b.*|headline|subhead|caption|placeholder|todo|tbd)\]|\{\{.+?\}\}/i.test(text.trim());
}

function usableProse(text) {
  return usable(text) && !/^x+$/i.test(text.trim());
}

function usableCopy(text) {
  if (!usableProse(text) || text.includes("](") ||
      /,\s*["'](?:headline|subhead|revealHeadline|captions)["']\s*:/i.test(text)) return false;
  let depth = 0;
  for (const character of text) {
    if (character === "{") depth++;
    if (character === "}" && --depth < 0) return false;
  }
  return depth === 0;
}

function leaksId(text, evidence) {
  const tokens = text.match(/\bE\d+\b/gi) ?? [];
  return tokens.some(token => evidence.some(fact => fact.id.toLowerCase() === token.toLowerCase()));
}

export function validCopy(copy, evidence = []) {
  if (!Array.isArray(copy.captions) || copy.captions.length < 2) return false;
  const fields = [copy.headline, copy.subhead, ...copy.captions];
  if (copy.revealHeadline !== undefined) fields.push(copy.revealHeadline);
  return fields.every(text => usableCopy(text) && !leaksId(text, evidence)) &&
    (copy.revealHeadline === undefined || normalizedHeading(copy.revealHeadline) !== normalizedHeading(copy.headline));
}

function normalizedHeading(text) {
  return text.trim().replace(/\s+/gu, " ").toLowerCase();
}

export function approvedPackets(drafts, ids) {
  const headings = new Map();
  return { approved: ids.map(id => {
    const matches = drafts.filter(draft => draft.id === id);
    const packet = matches[0]?.reply;
    if (matches.length !== 1 || packet?.slide?.id !== id || !packet.copy || !validCopy(packet.copy, packet.slide.evidence)) {
      throw new Error(`Expected one usable draft for ${id}`);
    }
    const heading = normalizedHeading(packet.copy.headline);
    if (headings.has(heading)) throw new Error(`Duplicate headline for ${id} and ${headings.get(heading)}; repair before design`);
    headings.set(heading, id);
    return packet;
  }) };
}

export function validDesign(evidence, design) {
  const { concepts, pick, risk, rationale, narrative: { thesis, limits, beats } } = design;
  const ids = new Set(evidence.map(fact => fact.id));
  const distinct = key => new Set(concepts.map(c => c[key].trim().toLowerCase())).size === 3;
  return concepts.length === 3 && concepts.every(c => [c.name, c.metaphor, c.mechanics].every(usableProse)) &&
    distinct("name") && distinct("metaphor") && distinct("mechanics") && concepts.some(c => c.name === pick) &&
    [risk, rationale, thesis, ...limits].every(usableProse) && thesis.length <= 220 && limits.length > 0 &&
    beats.length >= 2 && beats.length <= 5 && beats.every(beat =>
      usableProse(beat.assertion) && usableProse(beat.visual) && beat.evidence.length && beat.evidence.every(id => ids.has(id)));
}

/** @template Design
 * @param {Array<{id: string}>} evidence
 * @param {(correction?: string) => Promise<Design | null>} ask
 */
export async function designWithRetry(evidence, ask) {
  const design = await ask();
  if (!design || validDesign(evidence, design)) return design;
  console.error("Rig design: invalid proposal, retrying");
  const revised = await ask("Replace the incomplete proposal. Supply three distinct concepts, an exact pick, risk, rationale, a thesis within 220 characters, limits and 2-5 beats with assigned evidence IDs. No filler.");
  if (revised && validDesign(evidence, revised)) return revised;
  console.error("Rig design: correction failed, blocked");
  return null;
}

// Compare neighboring word pairs as well as full names: "Tape Splice" and
// "The Tape-Splice Desk" should not both win independent design calls.
function worldKeys(concept) {
  return [concept.name, concept.metaphor].flatMap(value => {
    const words = (value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
      .filter(word => !["a", "an", "the", "of", "in", "on", "with", "and"].includes(word));
    if (words.length < 2) return words.filter(word => word !== "none");
    return words.slice(1).map((word, i) => `${words[i]} ${word}`);
  });
}

function designConflict(concept, visuals, evidence, used) {
  const interaction = /\b(?:drag(?:s|ging|ged)?|scroll(?:s|ing|ed)?|(?:multiple|several|multi|two|three|four|[2-9]|\d{2,})[ -]+(?:screens?|pages?|monitors?))\b/i;
  if (concept.screens !== 1 || !["step", "automatic"].includes(concept.control) ||
      [concept.mechanics, ...visuals].some(text => {
        const actions = text.replace(/\b(?:no|without|never)\b[^.;]*/gi, "");
        return interaction.test(actions) ||
          /\barrow keys?\b[^.;]*\b(?:set|select|pick|choose|adjust|lock|move (?:an? |the )?(?:marker|cursor|slider))\b|\b(?:press|presses|hit|hits) Enter to (?:lock|submit|confirm)\b/i.test(actions);
      })) {
    return "Requires single-screen redesign";
  }
  const expected = evidence.filter(fact => fact.denominator);
  if (concept.comparisons.length !== expected.length || expected.some(fact =>
    !concept.comparisons.some(c => c.evidenceId === fact.id && c.denominator === fact.denominator &&
      (!c.requiresMatched || fact.matched === true)))) {
    return "Comparison denominator differs from evidence";
  }
  for (const comparison of concept.comparisons) {
    const fact = expected.find(f => f.id === comparison.evidenceId);
    if (!usable(fact.unit) || comparison.unit !== fact.unit || !usable(comparison.scale) ||
        !usable(comparison.baseline) || !["proportional-length", "other"].includes(comparison.geometry) ||
        (comparison.geometry === "proportional-length" && comparison.baseline !== "zero")) {
      return "Check comparison unit, scale and baseline";
    }
  }
  for (const key of worldKeys(concept)) {
    if (used.has(key)) return `Repeated visual world with ${used.get(key)}`;
  }
}

export function checkDesigns(approved, results) {
  const used = new Map();
  let previousLength;
  return results.map((result, index) => {
    if (result.blocked) return result;
    const { id, reply } = result;
    const { slide } = approved[index];
    if (slide.id !== id) throw new Error(`Unexpected design order: ${id}`);
    const pick = reply.concepts.find(c => c.name === reply.pick);
    const reason = designConflict(pick, reply.narrative.beats.map(beat => beat.visual), slide.evidence, used);
    const candidate = reason ? reply.concepts.find(c =>
      c !== pick && !designConflict(c, [], slide.evidence, used)) : pick;
    if (candidate) for (const key of worldKeys(candidate)) used.set(key, id);
    // A different concept needs new beats and approval, not the old rationale.
    if (reason) return { id, blocked: true, reason, alternative: candidate, concepts: reply.concepts };
    const length = pick.comparisons.some(c => c.geometry === "proportional-length");
    const neighbor = previousLength;
    previousLength = length ? id : undefined;
    const checked = length && neighbor ? { ...result, reviewGeometryWith: neighbor } : result;
    const denominators = new Set(pick.comparisons.map(c => c.denominator));
    return denominators.size > 1 ? { ...checked, reviewDenominators: true } : checked;
  });
}

function findingProblem(item) {
  for (const field of ["defect", "fix"]) {
    const value = item[field];
    if (typeof value !== "string") return `${field} missing or not text`;
    if (!value.trim()) return `${field} blank`;
    if (!usableProse(value)) return `${field} placeholder`;
  }
}

function parseChallenge(report) {
  const answer = report?.answer?.trim();
  const issues = [];
  if (!answer) return { issues, problem: "missing challenge response" };
  if (/^clear$/i.test(answer)) return { issues };
  if (/^uncertain$/i.test(answer)) return { issues, problem: "uncertain verdict" };
  let problem;
  for (const [index, line] of answer.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const [ref, defect, fix, extra] = line.split("|").map(part => part.trim());
    if (!/^[1-9]\d*$/.test(ref) || !Number.isSafeInteger(Number(ref)) || fix === undefined || extra !== undefined) {
      problem ??= `line ${index + 1}: expected ref | defect | fix`;
      continue;
    }
    const issue = { ref: Number(ref), defect, fix };
    issues.push(issue);
    const error = findingProblem(issue);
    if (error) problem ??= `line ${index + 1}: ${error}`;
  }
  return { issues, problem };
}

export async function challengeWithFallback(assignments, models, ask, relink) {
  const choices = [...new Set(models)].slice(0, 2);
  const findings = [], errors = [];
  for (const [index, model] of choices.entries()) {
    const { issues, problem } = parseChallenge(await ask(model));
    for (const item of issues) {
      if (!findings.some(prior => isDeepStrictEqual(prior, item))) findings.push(item);
    }
    if (!problem) {
      // An independent verdict can replace filler, never erase a substantive concern.
      const result = await resolveChallenge(assignments, findings.filter(item => !findingProblem(item)), relink);
      return { ...result, attempts: index + 1 };
    }
    errors.push(`Attempt ${index + 1}: ${problem}`);
    console.error(`Rig challenge: ${choices[index + 1] ? "fallback" : "blocked"}, first assignment ${assignments[0].ref}, ${problem}`);
  }
  const result = await resolveChallenge(assignments, findings, relink);
  return { ...result, blocked: true, errors: [...errors, ...(result.errors ?? [])],
    assignments, unresolved: result.unresolved ?? [], attempts: choices.length };
}

export async function resolveChallenge(assignments, findings, relink) {
  if (!Array.isArray(findings)) throw new Error("Missing challenge findings array");
  const pairs = new Map(assignments.map(item => [item.ref, item]));
  const invalid = findings.filter(item => !pairs.has(item.ref) && !findingProblem(item));
  const refs = invalid.length ? await relink(invalid) : [];
  const corrections = new Map();
  if (refs?.length === invalid.length) invalid.forEach((item, i) => corrections.set(item, refs[i]));
  const issues = [], errors = [], unresolved = [];
  for (const [index, item] of findings.entries()) {
    const { ref, defect, fix } = item;
    const pair = pairs.get(ref) ?? pairs.get(corrections.get(item));
    const problem = findingProblem(item);
    if (!pair || problem) {
      errors.push(`Finding ${index + 1}: ${problem ?? "unknown assignment"} for ref ${ref}`);
      unresolved.push(item);
    } else issues.push({ id: pair.id, evidenceId: pair.evidenceId, defect, fix });
  }
  return errors.length ? { blocked: true, errors, assignments, unresolved, issues } : { issues };
}

export function combineChallenges(results, jobs) {
  const issues = [], errors = [], assignments = [], unresolved = [], reviewedIds = [], blockedIds = [];
  const verdicts = [];
  for (const { id, reply } of results) {
    verdicts.push({ id, verdict: !reply || reply.blocked ? "uncertain" : reply.issues.length ? "concerns" : "clear",
      attempts: reply?.attempts ?? 1 });
    if (!reply || reply.blocked) {
      blockedIds.push(id);
      if (!reply) {
        errors.push(`${id}: missing challenge response`);
        assignments.push(...jobs.find(job => job.id === id).assignments);
      }
      else {
        errors.push(...reply.errors.map(error => `${id}: ${error}`));
        assignments.push(...reply.assignments);
        unresolved.push(...reply.unresolved);
      }
    } else reviewedIds.push(id);
    if (reply) issues.push(...reply.issues);
  }
  return { issues, reviewedIds, verdicts, ...(blockedIds.length && { blocked: true, blockedIds, errors, assignments, unresolved }) };
}

export function resolveReview(slides, answer) {
  const ids = slides.map(slide => slide.id);
  const issues = [], errors = [], unresolved = [];
  const blocked = new Set();
  const text = answer.trim();
  if (/^clear$/i.test(text)) return { issues, reviewedIds: ids };
  if (!text || /^uncertain$/i.test(text)) {
    return { blocked: true, blockedIds: ids, reviewedIds: [], issues, unresolved,
      errors: [text ? "Uncertain review" : "Empty review"] };
  }
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const fields = line.split("|").map(part => part.trim());
    const [id, evidenceId, defect, fix, extra] = fields;
    const slide = slides.find(item => item.id === id);
    const issue = { id, evidenceId, defect, fix };
    const problem = fields.length !== 4 ? `expected slide id | evidence id | defect | fix; got ${fields.length} fields`
      : !slide ? "unassigned slide ID"
      : !slide.evidence.some(fact => fact.id === evidenceId) ? `unassigned evidence ID for ${id}`
      : findingProblem(issue);
    if (!problem) {
      issues.push(issue);
      continue;
    }
    errors.push(`Line ${index + 1}: ${problem}`);
    if (slide) blocked.add(id);
    else for (const key of ids) blocked.add(key);
    if (extra === undefined && fix !== undefined) unresolved.push(issue);
  }
  return { issues, reviewedIds: ids.filter(id => !blocked.has(id)),
    ...(errors.length && { blocked: true, blockedIds: ids.filter(id => blocked.has(id)), errors, unresolved }) };
}

function sameTranscript(slide, prior) {
  if (isDeepStrictEqual(slide, prior)) return true;
  if (!prior || !slide.fingerprint || slide.fingerprint !== prior.fingerprint ||
      !isDeepStrictEqual({ ...slide, chartBoxes: prior.chartBoxes }, prior)) return false;
  // Animation sampling can round the same bar width to adjacent CSS pixels.
  return slide.chartBoxes.length === prior.chartBoxes.length && slide.chartBoxes.every((box, i) => {
    const old = prior.chartBoxes[i];
    return Math.abs(box.width - old.width) <= 1 && Math.min(box.width, old.width) > 0 &&
      isDeepStrictEqual({ ...box, width: old.width }, old);
  });
}

export function recheck(current, previous, decisions) {
  const prior = new Map(previous.slides.map(slide => [slide.id, slide]));
  const now = new Map(current.slides.map(slide => [slide.id, slide]));
  const sameSequence = current.audience === previous.audience &&
    isDeepStrictEqual([...now.keys()], [...prior.keys()]);
  const changed = new Set(current.slides.filter(slide =>
    !sameSequence || !sameTranscript(slide, prior.get(slide.id))).map(slide => slide.id));
  const history = decisions.filter(({ id, evidenceId, defect, decision, reason, evidenceLimit }) => {
    if (!prior.get(id)?.evidence.some(fact => fact.id === evidenceId) || !usable(defect) ||
        !["accepted", "dismissed"].includes(decision) || !usable(reason) ||
        (evidenceLimit !== undefined && (typeof evidenceLimit !== "boolean" || decision !== "dismissed"))) {
      throw new Error(`Invalid editorial decision for ${id}`);
    }
    return sameSequence && (!changed.has(id) || ((decision === "accepted" || evidenceLimit) &&
      isDeepStrictEqual(prior.get(id).evidence, now.get(id).evidence)));
  });
  for (const item of history) if (item.decision === "accepted") changed.add(item.id);
  return { ...current, history, reviewIds: [...now.keys()].filter(id => changed.has(id)) };
}

function editorialFrame(frame, hidden = []) {
  // Don't guess which occurrence is hidden when a visible label repeats it.
  const spans = [];
  for (const label of hidden) {
    const start = frame.indexOf(label);
    if (!label || start < 0 || start !== frame.lastIndexOf(label)) continue;
    spans.push({ start, end: start + label.length });
  }
  let result = "", offset = 0;
  for (const { start, end } of spans.sort((a, b) => a.start - b.start)) {
    if (start >= offset) result += frame.slice(offset, start) + "[aria-hidden]";
    offset = Math.max(offset, end);
  }
  return result + frame.slice(offset);
}

// Keep the full transcript on disk for the next comparison, not in every model call.
export function reviewScope(packet) {
  const { audience, slides, history = [], reviewIds } = packet;
  const ids = new Set(reviewIds ?? slides.map(slide => slide.id));
  const selected = slides.filter(slide => ids.has(slide.id));
  if (selected.length !== ids.size || (reviewIds && reviewIds.length !== ids.size) ||
      history.some(item => item.decision === "accepted" && !ids.has(item.id))) {
    throw new Error("Invalid editorial review scope");
  }
  const boundaries = [];
  for (let i = 1; i < slides.length; i++) {
    const left = slides[i - 1], right = slides[i];
    if (ids.has(left.id) === ids.has(right.id)) continue;
    boundaries.push({ from: left.id, to: right.id, exit: left.last, entry: editorialFrame(right.first, right.hiddenAtEntry),
      outgoing: left.captions.at(-1) ?? "", incoming: right.captions[0] ?? "" });
  }
  // Keep sampled geometry for change detection, not as evidence of a rendered ratio.
  return { audience, slides: selected.map(({ chartBoxes, hiddenByStep, ...slide }) => ({
    ...slide, first: editorialFrame(slide.first, slide.hiddenAtEntry),
    steps: slide.steps.map((frame, i) => editorialFrame(frame, hiddenByStep?.[i])),
  })),
    boundaries, history: history.filter(item => ids.has(item.id)) };
}

function numbersIn(value) {
  // A sentence-ending count ("ran 5 times") isn't necessarily a ratio.
  return value.replace(/(\d)\s+percent\b/giu, "$1%")
    .replace(/(\d)\s+times(?=\s+(?:as\b|[\p{L}\d_-]+['’]s\b|the\s+\w+\s+of\b))/giu, "$1×")
    .replace(/(\bratio\b[^.!?;\n]*?\b(?:is|was|of)\s+\d+(?:[.,]\d+)?)\s+times(?=\s*(?:[.!?;,]|$))/giu, "$1×")
    .match(/\d+(?:[.,]\d+)*(?:%|×)?/gu) ?? [];
}

function evidenceNumbers(evidence) {
  return new Set(evidence.flatMap(({ claim, scope, denominator, unit, credit }) =>
    numbersIn([claim, scope, denominator, unit, credit].join(" "))));
}

const numericValue = token => Number(token.replace(/[%×]$/u, "").replace(/,(?=\d{3}\b)/g, "").replace(",", "."));

// Copy may restate evidence figures, small counts, or one difference or ratio of two figures.
function derivable(token, evidence) {
  if (evidence.has(token)) return true;
  const value = numericValue(token);
  if (!/[%×]$/u.test(token) && Number.isInteger(value) && value <= 10) return true;
  const decimals = token.replace(/[%×]$/u, "").split(/[.,]/)[1]?.length ?? 0;
  const tolerance = 0.5 * 10 ** -decimals + 1e-9;
  const facts = [...evidence].map(numericValue).filter(Number.isFinite);
  for (const a of facts) for (const b of facts) {
    if (a === b || !b) continue;
    if ([Math.abs(a - b), a / b, (100 * (a - b)) / b].some(candidate => Math.abs(candidate - value) <= tolerance)) return true;
  }
  return false;
}

/** Deterministic contract checks on an approved challenge packet. Semantic judgment stays with the Editor. */
export function contractDefects(packet) {
  const defects = [];
  const add = (id, owner, field, defect, fix) => defects.push({ id, owner, field, defect, fix });
  for (const scene of packet.scenes) {
    const { slide, copy, concept, beats, finale } = scene;
    const id = slide.id;
    const byId = new Map(slide.evidence.map(fact => [fact.id, fact]));
    const numbers = evidenceNumbers(slide.evidence);
    const fields = [["headline", copy.headline], ["subhead", copy.subhead],
      ...copy.captions.map((text, i) => [`captions[${i}]`, text]),
      ...(copy.revealHeadline === undefined ? [] : [["revealHeadline", copy.revealHeadline]])];
    for (const [field, text] of fields) {
      const unsupported = numbersIn(text).filter(token => !derivable(token, numbers));
      if (unsupported.length) {
        add(id, "draft", field, `unsupported-number: ${unsupported.join(", ")}`,
          "Use a figure from the assigned evidence, or one difference or ratio of two assigned figures");
      }
    }
    for (const beat of beats) {
      for (const ref of beat.evidence) if (!byId.has(ref)) add(id, "design", "beats", `unknown-evidence: ${ref}`, "Cite only evidence assigned to this slide");
    }
    for (const comparison of concept.comparisons) {
      const fact = byId.get(comparison.evidenceId);
      if (!fact) add(id, "design", "comparisons", `unknown-evidence: ${comparison.evidenceId}`, "Compare only assigned evidence");
      else if (fact.kind !== "observation") {
        add(id, "design", "comparisons", `${fact.kind}-as-measurement: ${fact.id}`,
          fact.kind === "proposal" ? "Show the proposed test as a plan connected to the observed baseline, not a measured result"
            : "Label the illustration as an example; don't draw it as measured data");
      }
    }
    const question = /[?？]\s*$/u.test(copy.headline.trim());
    if (question && copy.revealHeadline === undefined) {
      add(id, "draft", "revealHeadline", finale ? "finale-decision: question without a stated decision" : "missing-reveal",
        "Add a revealHeadline stating the scoped result or decision");
    }
    if (finale) {
      const kinds = new Set(slide.evidence.map(fact => fact.kind));
      if (kinds.has("proposal") && !kinds.has("observation")) {
        add(id, "plan", "evidence", "finale-boundary: proposal without an observed baseline",
          "Assign the observed baseline the proposed test follows from");
      }
    }
  }
  return defects;
}

// Copy defects become repair.ts edits; everything else returns to its owning stage.
export function contractEdits(packet, defects) {
  const scenes = new Map(packet.scenes.map(scene => [scene.slide.id, scene]));
  return defects.flatMap(item => {
    const caption = /^captions\[(\d+)\]$/.exec(item.field);
    if (item.owner !== "draft" || !(caption || ["headline", "revealHeadline", "subhead"].includes(item.field))) return [];
    const { copy } = scenes.get(item.id);
    return [{ id: item.id, field: caption ? "caption" : item.field,
      text: caption ? copy.captions[Number(caption[1])] : copy[item.field] ?? "",
      defect: item.defect, constraints: item.fix }];
  });
}

function rejection(edit, reply) {
  const text = reply?.replacement?.trim();
  if (!usableCopy(text)) return "invalid-copy";
  if (leaksId(text, edit.evidence ?? [])) return "internal-evidence-id";
  const normalize = value => value.trim().toLowerCase().replace(/\s+/gu, " ");
  if (edit.avoid?.some(phrase => normalize(text).includes(normalize(phrase)))) return "forbidden-phrase";
  if (edit.questionOnly && !/^[^.!?。！？]+[?？]$/u.test(text.replace(/(\d)\.(?=\d)/g, "$1"))) return "question-only";
  if (edit.evidence?.length) {
    const supported = evidenceNumbers(edit.evidence);
    if (numbersIn(text).some(number => !supported.has(number))) return "unsupported-number";
  }
  if (text === edit.text.trim()) return "unchanged";
  if (edit.maxWords !== undefined && text.split(/\s+/u).length > edit.maxWords) return "word-limit";
  if (edit.maxChars !== undefined && Array.from(text).length > edit.maxChars) return "character-limit";
}

export async function repairWithRetry(edit, write) {
  if (edit.exactReplacement !== undefined) {
    const replacement = edit.exactReplacement.trim();
    const reason = rejection(edit, { replacement });
    return reason ? { blocked: true, reason } : { replacement };
  }
  let reason;
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await write(reason);
    reason = rejection(edit, reply);
    if (!reason) return { replacement: reply.replacement.trim() };
  }
  return { blocked: true, reason };
}

export function challengePacket(plan, drafts, designs) {
  const ids = designs.map(item => item.id);
  const { approved } = approvedPackets(drafts, ids);
  const ordered = plan.slides.filter(slide => ids.includes(slide.id)).map(slide => slide.id);
  if (!ids.length || !isDeepStrictEqual(ids, ordered)) throw new Error("Expected designs in plan order");
  const { slides } = prepare("draft", plan, ids);
  // Recompute warnings after the coordinator substitutes a saved alternative.
  const picks = designs.map(({ id, reply, blocked }) => ({ id, reply, blocked }));
  const scenes = checkDesigns(approved, picks).map(({ id, reply, blocked, reason, reviewGeometryWith, reviewDenominators }, index) => {
    const slide = slides[index];
    const draft = approved[index];
    if (draft.direction !== plan.direction) throw new Error(`Blocked or stale design: ${id}: draft direction differs from plan`);
    if (!isDeepStrictEqual(draft.slide, slide)) {
      throw new Error(`Blocked or stale design: ${id}: refresh draft.slide from packets.mjs draft (check job, evidence order and metadata)`);
    }
    if (blocked) throw new Error(`Blocked or stale design: ${id}: ${reason ?? "no approved proposal"}`);
    if (!validDesign(slide.evidence, reply)) throw new Error(`Blocked or stale design: ${id}: check concepts, pick, narration and beat evidence IDs`);
    return { slide, copy: draft.copy, concept: reply.concepts.find(c => c.name === reply.pick),
      beats: reply.narrative.beats, finale: id === plan.slides.at(-1).id,
      ...(reviewGeometryWith && { reviewGeometryWith }), ...(reviewDenominators && { reviewDenominators }) };
  });
  return { audience: plan.audience, scenes };
}

export function prepare(stage, plan, items) {
  const { audience, direction, evidence, slides } = plan;
  const ids = slides.map(slide => slide.id);
  if (!usable(audience) || !usable(direction)) throw new Error("Missing audience or direction");
  if (!ids.length || !ids.every(usable) || new Set(ids).size !== ids.length) {
    throw new Error("Expected distinct, nonblank plan IDs");
  }
  const assigned = new Map(slides.map(({ id, job, evidenceIds }) => {
    if (!usable(job) || !Array.isArray(evidenceIds) || !evidenceIds.length ||
        new Set(evidenceIds).size !== evidenceIds.length) throw new Error(`Invalid assignment: ${id}`);
    const facts = evidenceIds.map(key => {
      const fact = evidence?.[key];
      if (!usable(key) || !usable(fact?.claim) || !Object.hasOwn(evidence, key) ||
          !usable(fact.scope) || !["observation", "proposal", "illustration"].includes(fact.kind)) {
        throw new Error(`Missing or invalid evidence ${key} for ${id}`);
      }
      const { kind, claim, scope, denominator, matched, source, sampleSize, window, unit } = fact;
      if (kind === "observation" && ![source, sampleSize, window].every(usableCopy)) {
        throw new Error(`Missing source, sampleSize or window for ${key}`);
      }
      if (denominator !== undefined && !usableCopy(unit)) throw new Error(`Missing comparison unit for ${key}`);
      if (denominator !== undefined && !usable(denominator)) throw new Error(`Invalid denominator for ${key}`);
      if (matched !== undefined && (!denominator || typeof matched !== "boolean")) {
        throw new Error(`Expected a denominator and boolean matched flag for ${key}`);
      }
      return { id: key, kind, claim, scope,
        ...(kind === "observation" && { credit: `${source} · ${sampleSize} · ${window}` }),
        ...(denominator !== undefined && { denominator, unit, matched: matched ?? false }) };
    });
    return [id, { id, job, evidence: facts }];
  }));
  function assignment(id) {
    if (!assigned.has(id)) throw new Error(`Unknown slide: ${id}`);
    return assigned.get(id);
  }
  if (stage === "draft") return { direction, slides: items.map(assignment) };
  if (stage === "repair") {
    return { rejected: items.map(item => ({ ...item, evidence: assignment(item.id).evidence })) };
  }
  if (stage !== "review") throw new Error("Expected draft, repair or review");
  // Generated band headers and definitions sit outside the plan; authored slides must all match it.
  items = items.filter(record => assigned.has(record.id) || !["header", "definition"].includes(record.kind));
  if (items.length !== ids.length || items.some((record, i) => record.id !== ids[i])) {
    throw new Error("Rank records must match the complete plan in presentation order");
  }
  return { audience, slides: items.map(({ id, text, captions, steps, chartMotion, chartBoxes, chartGroups, stepMotion, flags, evidence, fingerprint, unresolved }) => {
    if (typeof text?.first !== "string" || typeof text.last !== "string" || !Array.isArray(captions) ||
        !Array.isArray(text.steps) || text.steps.length !== steps || !chartMotion || !Array.isArray(flags) ||
        !Array.isArray(chartBoxes) || typeof evidence !== "boolean") {
      throw new Error(`Incomplete Rank record: ${id}`);
    }
    return { id, first: text.first, last: text.last, captions, evidence: assignment(id).evidence,
      ...(text.hiddenAtEntry?.length && { hiddenAtEntry: text.hiddenAtEntry }),
      ...(text.hiddenByStep?.length && { hiddenByStep: text.hiddenByStep }),
      ...(text.pressedControls?.length && { pressedControls: text.pressedControls }),
      ...(text.buttonLabels?.length && { buttonLabels: text.buttonLabels }),
      ...(text.liveFeedback?.length && { liveFeedback: text.liveFeedback }),
      ...(text.diagramLabels?.length && { diagramLabels: text.diagramLabels }),
      ...(!unresolved && /^[a-f0-9]{12}$/.test(fingerprint) && { fingerprint }),
      ...(chartGroups && { chartGroups }),
      steps: text.steps, chartMotion, chartBoxes, stepMotion: stepMotion ?? null, flags, evidenceControl: evidence };
  }) };
}

if (import.meta.main) {
  const [stage, source, ...args] = process.argv.slice(2);
  const read = file => JSON.parse(readFileSync(file, "utf8"));
  if (!source || !args.length || (stage === "repair" && args.length !== 1) || (stage === "challenge" && args.length !== 2) ||
      (stage === "contract" && args.length !== 2) ||
      (stage === "review" && ![1, 3].includes(args.length))) {
    throw new Error("Usage: packets.mjs draft PLAN ID... | design DRAFTS ID... | challenge PLAN DRAFTS DESIGNS | contract PLAN DRAFTS DESIGNS | review PLAN RECORDS [PREVIOUS DECISIONS] | repair PLAN EDITS");
  }
  if (stage === "contract") {
    const packet = challengePacket(read(source), read(args[0]), read(args[1]));
    const defects = contractDefects(packet);
    console.log(JSON.stringify({ ok: !defects.length, defects, edits: contractEdits(packet, defects) }));
    if (defects.length) process.exitCode = 1;
  } else {
    const packet = stage === "design" ? approvedPackets(read(source), args)
      : stage === "challenge" ? challengePacket(read(source), read(args[0]), read(args[1]))
      : prepare(stage, read(source), stage === "draft" ? args : read(args[0]));
    console.log(JSON.stringify(stage === "review" && args.length === 3
      ? recheck(packet, read(args[1]), read(args[2])) : packet));
  }
}
