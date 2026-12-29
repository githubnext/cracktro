/* global CracktroSim */
// Illustrative lookup_label: two fixed strings, one required argument and one optional filter.
// No Pi, schema library, file access or writes. Only the sample tool requires a unique match.
// Source: earendil-works/pi@d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb:packages/coding-agent/docs/extensions.md:172-176,2280-2316
CracktroSim.simulator({
  service: "pi.sim.v1.LabelLookup",
  model: "event-driven",
  capabilities: { deterministic: true },
  types: {
    Input: { includeText: [1, "bool"], includeField: [2, "bool"] },
    State: {
      request: [1, "string"], valid: [2, "bool"], matches: [3, "string", "repeated"], result: [4, "string"],
    },
  },
  input: "Input",
  inputs: {
    includeText: { label: "Send text", default: false },
    includeField: { label: "Send field", default: false },
  },
  state: "State",
  init: () => ({}),
  step: () => false,
  onInput(state, values) { Object.assign(state, values); },
  publicState({ includeText, includeField }) {
    const args = {};
    if (includeText) args.text = "Submit";
    if (includeField) args.field = "login";
    const request = JSON.stringify(args, null, 2);
    if (typeof args.text !== "string") {
      return { request, valid: false, matches: [], result: "Pi rejects the request before execute runs." };
    }
    const labels = { login: "Submit", signup: "Submit" };
    const matches = Object.keys(labels).filter(key =>
      labels[key] === args.text && (args.field === undefined || key === args.field));
    const result = matches.length === 1
      ? `One match. The tool returns the ${matches[0]} field.`
      : `${matches.length} matches. The tool returns isError: true.`;
    return { request, valid: true, matches, result };
  },
});
