/* global CracktroSim */
// Illustrative offered-load estimate, from Ball et al. (PLDI 2024), §5.4.1.
// No electrical signaling, contention, retransmission, batching or USB timing is simulated.
CracktroSim.simulator({
  service: "jacdac.lab.v1.WireLoad",
  model: "event-driven",
  state: "State",
  types: {
    Input: { devices: [1, "uint32", "optional"], hz: [2, "uint32", "optional"], payload: [3, "uint32", "optional"] },
    State: { advertisements: [1, "double"], reports: [2, "double"], percent: [3, "double"] },
  },
  input: "Input",
  inputs: {
    devices: { label: "Streaming devices", min: 1, max: 32, default: 10 },
    hz: { label: "Reports per device (Hz)", min: 0, max: 200, default: 50 },
    payload: { label: "Bytes per report", min: 0, max: 236, default: 4 },
  },
  init() { return { devices: 10, hz: 50, payload: 4 }; },
  step() { return false; },
  onInput(state, input) { Object.assign(state, input); },
  publicState({ devices, hz, payload }) {
    const advertisements = devices * 2 * 464;
    const reports = devices * hz * (384 + 10 * payload);
    return { advertisements, reports, percent: (advertisements + reports) / 10_000 };
  },
});
