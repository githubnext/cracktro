/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/sim.test.mjs).
CracktroSim.simulator({
  service: "t.v1.Inputs", capabilities: { deterministic: true, replay: true, backwardSeek: true },
  types: { State: { total: [1, "double"], rate: [2, "double"], kicks: [3, "uint32"] },
    Input: { rate: [1, "double"], on: [2, "bool"], mode: [3, "Mode"], kick: [4, "uint32"] } },
  enums: { Mode: ["SLOW", "FAST"] },
  state: "State", input: "Input",
  inputs: { rate: { label: "Rate", min: 0, max: 10, default: 2, unit: "/s", control: "knob" }, on: { label: "On", default: true },
    mode: { label: "Mode" }, kick: { label: "Kick", trigger: true, min: 1, max: 100, default: 5 } },
  init: () => ({ total: 0, rate: 0, on: false, kicks: 0, applies: 0 }),
  onInput(s, v) {
    s.applies++;
    if (v.rate !== undefined) s.rate = v.rate;
    if (v.on !== undefined) s.on = v.on;
    if (v.kick) { s.total += v.kick; s.kicks++; }
  },
  step(s) { if (s.on) s.total += s.rate; },
  publicState: (s) => ({ total: s.total, rate: s.rate, kicks: s.kicks }),
});
