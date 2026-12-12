/* global CracktroSim */
// Runner capacity model for the slider-first example (example.js): queued jobs under a fixed and a staggered schedule.
CracktroSim.simulator({
  service: "cracktro.sim.examples.v1.Capacity",
  model: "fixed-step",
  types: { State: { fixed: [1, "uint32"], staggered: [2, "uint32"] }, Input: { slots: [1, "uint32"] } },
  state: "State", input: "Input",
  inputs: { slots: { label: "Runner slots", min: 3, max: 12, step: 1, default: 3 } },
  init: () => ({ slots: 3 }),
  onInput: (s, v) => { if (v.slots !== undefined) s.slots = v.slots; },
  step() {},
  publicState: s => ({ fixed: Math.max(0, 8 - s.slots), staggered: Math.max(0, 4 - s.slots) }),
});
