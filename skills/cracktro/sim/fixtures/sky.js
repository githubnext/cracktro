/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/knobs.test.mjs).
CracktroSim.simulator({
  service: "t.v1.Sky", capabilities: { deterministic: true, replay: true, backwardSeek: true },
  types: { State: { gusts: [1, "uint32"] }, Input: { clouds: [1, "double"], style: [2, "Style"], hue: [3, "double"], lo: [4, "double"],
    hi: [5, "double"], stars: [6, "double"], night: [7, "bool"], gust: [8, "bool"] } },
  enums: { Style: ["PIXAR", "STYLE", "REAL", "NOIR"] },
  state: "State", input: "Input",
  inputs: { clouds: { label: "Clouds", min: 0, max: 1, default: 0.5 }, style: { label: "Style", control: "knob" },
    hue: { label: "Colour", min: 0, max: 360, step: 1, default: 200, control: "dial" }, lo: { label: "Spectrum", min: 380, max: 750, step: 1, default: 400 },
    hi: { label: "High", min: 380, max: 750, step: 1, default: 700 }, stars: { label: "Stars", min: 0, max: 100, step: 1, default: 40, control: "fader" },
    night: { label: "Day/Night", default: false }, gust: { label: "Gust", trigger: true } },
  init: () => ({ gusts: 0 }),
  onInput(s, v) { if (v.gust) s.gusts++; },
  step() {},
  publicState: (s) => ({ gusts: s.gusts }),
});
