/* global CracktroSim */
// Illustrative what-if: one read, a later assistant message and no invocation exception.
// No model, file access, retries or GitHub writes. Only the two fixture fields are matched.
// Source: earendil-works/pi@d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb:packages/agent/src/agent-loop.ts:922-945
CracktroSim.simulator({
  service: "pi.sim.v1.ReadEvidence",
  model: "event-driven",
  capabilities: { deterministic: true },
  types: {
    Input: { failRead: [1, "bool"], abortAnswer: [2, "bool"] },
    State: {
      content: [1, "string"], matches: [2, "uint32"], isError: [3, "bool"],
      stopReason: [4, "string"], supportedAnswer: [5, "bool"],
    },
  },
  input: "Input",
  inputs: {
    failRead: { label: "Fail the read", default: false },
    abortAnswer: { label: "Abort the answer", default: false },
  },
  state: "State",
  init: () => ({}),
  step: () => false,
  onInput(state, values) { Object.assign(state, values); },
  publicState({ failRead, abortAnswer }) {
    const labels = { login: "Submit", signup: "Submit" };
    const rows = failRead ? [] : Object.entries(labels);
    const content = failRead ? "Error: permission denied" :
      rows.map(([key, value]) => `${key}: "${value}"`).join("\n");
    const matches = rows.filter(([, value]) => value === "Submit").length;
    const stopReason = abortAnswer ? "aborted" : "stop";
    return { content, matches, isError: failRead, stopReason, supportedAnswer: matches > 1 && stopReason === "stop" };
  },
});
