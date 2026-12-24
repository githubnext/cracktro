import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

function usable(text) {
  return typeof text === "string" && !!text.trim() &&
    !/^(?:placeholder|todo|tbd|lorem ipsum)\b|\[(?:insert\b.*|headline|subhead|caption|placeholder|todo|tbd)\]|\{\{.+?\}\}/i.test(text.trim());
}

export function validCopy(copy) {
  return usable(copy.headline) && usable(copy.subhead) &&
    copy.captions.length > 0 && copy.captions.every(usable);
}

export function approvedPackets(drafts, ids) {
  return { approved: ids.map(id => {
    const matches = drafts.filter(draft => draft.id === id);
    const packet = matches[0]?.reply;
    if (matches.length !== 1 || packet?.slide?.id !== id || !packet.copy || !validCopy(packet.copy)) {
      throw new Error(`Expected one usable draft for ${id}`);
    }
    return packet;
  }) };
}

export function validDesign(evidence, design) {
  const { concepts, pick, risk, rationale, narrative: { thesis, limits, beats } } = design;
  const ids = new Set(evidence.map(fact => fact.id));
  const distinct = key => new Set(concepts.map(c => c[key].trim().toLowerCase())).size === 3;
  return concepts.length === 3 && concepts.every(c => [c.name, c.metaphor, c.mechanics].every(usable)) &&
    distinct("name") && distinct("metaphor") && distinct("mechanics") && concepts.some(c => c.name === pick) &&
    [risk, rationale, thesis, ...limits].every(usable) && thesis.length <= 220 && limits.length > 0 &&
    beats.length >= 2 && beats.length <= 5 && beats.every(beat =>
      usable(beat.assertion) && usable(beat.visual) && beat.evidence.length && beat.evidence.every(id => ids.has(id)));
}

export function validReview(slides, issues) {
  return issues.every(issue => usable(issue.defect) && usable(issue.fix) &&
    slides.some(slide => slide.id === issue.id && slide.evidence.some(fact => fact.id === issue.evidenceId)));
}

export function recheck(current, previous, decisions) {
  const prior = new Map(previous.slides.map(slide => [slide.id, slide]));
  const now = new Map(current.slides.map(slide => [slide.id, slide]));
  const history = decisions.filter(({ id, evidenceId, defect, decision, reason }) => {
    if (!prior.get(id)?.evidence.some(fact => fact.id === evidenceId) || !usable(defect) ||
        !["accepted", "dismissed"].includes(decision) || !usable(reason)) {
      throw new Error(`Invalid editorial decision for ${id}`);
    }
    return current.audience === previous.audience && isDeepStrictEqual(now.get(id), prior.get(id));
  });
  return { ...current, history };
}

export function checkedRepair(edit, reply) {
  const text = reply?.replacement?.trim();
  if (!usable(text) || text === edit.text.trim() ||
      (edit.maxWords !== undefined && text.split(/\s+/u).length > edit.maxWords) ||
      (edit.maxChars !== undefined && Array.from(text).length > edit.maxChars)) return null;
  return { replacement: text };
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
          !usable(fact.scope) || !["observation", "proposal"].includes(fact.kind)) {
        throw new Error(`Missing or invalid evidence ${key} for ${id}`);
      }
      return { id: key, kind: fact.kind, claim: fact.claim, scope: fact.scope };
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
  if (items.length !== ids.length || items.some((record, i) => record.id !== ids[i])) {
    throw new Error("Rank records must match the complete plan in presentation order");
  }
  return { audience, slides: items.map(({ id, text, captions }) => {
    if (typeof text?.first !== "string" || typeof text.last !== "string" || !Array.isArray(captions)) {
      throw new Error(`Incomplete Rank record: ${id}`);
    }
    return { id, first: text.first, last: text.last, captions, evidence: assignment(id).evidence };
  }) };
}

if (import.meta.main) {
  const [stage, source, ...args] = process.argv.slice(2);
  const read = file => JSON.parse(readFileSync(file, "utf8"));
  if (!source || !args.length || (stage === "repair" && args.length !== 1) ||
      (stage === "review" && ![1, 3].includes(args.length))) {
    throw new Error("Usage: packets.mjs draft PLAN ID... | design DRAFTS ID... | review PLAN RECORDS [PREVIOUS DECISIONS] | repair PLAN EDITS");
  }
  const packet = stage === "design" ? approvedPackets(read(source), args)
    : prepare(stage, read(source), stage === "draft" ? args : read(args[0]));
  console.log(JSON.stringify(stage === "review" && args.length === 3
    ? recheck(packet, read(args[1]), read(args[2])) : packet));
}
