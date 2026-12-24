import { s } from "rig";

export const evidence = s.nonEmptyArray(s.object({
  id: s.nonEmptyString, kind: s.enum("observation", "proposal"),
  claim: s.nonEmptyString, scope: s.nonEmptyString,
  denominator: s.optional(s.nonEmptyString),
  matched: s.optional(s.boolean),
}));

export const slide = s.object({ id: s.nonEmptyString, job: s.nonEmptyString, evidence });
export const copy = s.object({
  headline: s.nonEmptyString, subhead: s.nonEmptyString, captions: s.nonEmptyArray(s.nonEmptyString),
});

export const brief = s.object({ audience: s.string, intent: s.string, evidence: s.string });
export const pitch = s.object({
  hook: s.string, thesis: s.string, questions: s.nonEmptyArray(s.string),
  payoff: s.string, evidenceIds: s.nonEmptyArray(s.string), caveats: s.array(s.string),
});
