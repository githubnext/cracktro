/* global CracktroSim */
// Illustrative subset of github/gh-aw@1fddaf7d74d08f31f881b3ab8f2d012cc15badf8:actions/setup/js/pi_session.cjs:311-331,539-562.
// One agent and conversation, ordered records, explicit isError only. No tool or agent runs.
CracktroSim.simulator({
  service: "pi.sim.v1.ReadTrace",
  model: "event-driven",
  capabilities: { deterministic: true },
  types: {
    Input: { includeResult: [1, "bool"], isError: [2, "bool"] },
    State: { observations: [1, "uint32"], completions: [2, "uint32"], success: [3, "bool"] },
  },
  input: "Input",
  inputs: {
    includeResult: { label: "Include toolResult", default: false },
    isError: { label: "Simulate read error", default: false },
  },
  state: "State",
  init: () => ({}),
  step: () => false,
  onInput(trace, values) { Object.assign(trace, values); },
  publicState({ includeResult, isError }) {
    const call = { toolCallId: "r1", toolName: "read" };
    const records = [
      { type: "tool_execution_start", ...call, args: { path: "labels.yml" } },
      { type: "tool_execution_end", ...call, isError },
    ];
    if (includeResult) records.push({ type: "message_end", message: { role: "toolResult", ...call, isError } });

    const completions = new Map();
    for (const record of records) {
      const result = record.type === "tool_execution_end" ? record : record.message;
      if (result && !completions.has(result.toolCallId)) {
        completions.set(result.toolCallId, { success: !result.isError });
      }
    }
    return {
      observations: records.length,
      completions: completions.size,
      success: completions.get(call.toolCallId).success,
    };
  },
});
