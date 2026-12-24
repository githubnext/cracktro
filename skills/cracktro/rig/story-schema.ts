import { s } from "rig";

export const evidence = s.nonEmptyArray(s.object({
  id: s.nonEmptyString, kind: s.enum("observation", "proposal", "illustration"),
  claim: s.nonEmptyString, scope: s.nonEmptyString,
  denominator: s.optional(s.nonEmptyString),
  matched: s.optional(s.boolean),
  credit: s.optional(s.nonEmptyString),
  unit: s.optional(s.nonEmptyString),
}));

export const slide = s.object({ id: s.nonEmptyString, job: s.nonEmptyString, evidence });
const copyFields = {
  headline: s.nonEmptyString, subhead: s.nonEmptyString, captions: s.nonEmptyArray(s.nonEmptyString),
};
// Strict response formats require every key. Saved packets still omit absent reveals.
export const draftCopy = s.object({ ...copyFields, revealHeadline: s.nullable(s.nonEmptyString) });
export const copy = s.object({ ...copyFields, revealHeadline: s.optional(s.nonEmptyString) });
export const concept = s.object({
  name: s.nonEmptyString, metaphor: s.nonEmptyString, mechanics: s.nonEmptyString,
  screens: s.int, control: s.enum("step", "automatic", "other"),
  comparisons: s.array(s.object({
    evidenceId: s.nonEmptyString, denominator: s.nonEmptyString, requiresMatched: s.boolean,
    unit: s.nonEmptyString, baseline: s.nonEmptyString,
    geometry: s.enum("proportional-length", "other"), scale: s.nonEmptyString,
  })),
});
export const beats = s.nonEmptyArray(s.object({
  assertion: s.nonEmptyString, visual: s.nonEmptyString, evidence: s.nonEmptyArray(s.nonEmptyString),
}));
export const findings = s.object({ issues: s.array(s.object({
  id: s.nonEmptyString, evidenceId: s.nonEmptyString, defect: s.nonEmptyString, fix: s.nonEmptyString,
})) });

export const brief = s.object({ audience: s.string, intent: s.string, evidence: s.string });
export const pitch = s.object({
  hook: s.string, thesis: s.string, questions: s.nonEmptyArray(s.string),
  payoff: s.string, evidenceIds: s.nonEmptyArray(s.string), caveats: s.array(s.string),
});
