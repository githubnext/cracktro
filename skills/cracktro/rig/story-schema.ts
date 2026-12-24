import { s } from "rig";

export const brief = s.object({ audience: s.string, intent: s.string, evidence: s.string });
export const pitch = s.object({
  hook: s.string, thesis: s.string, questions: s.nonEmptyArray(s.string),
  payoff: s.string, evidenceIds: s.nonEmptyArray(s.string), caveats: s.array(s.string),
});
