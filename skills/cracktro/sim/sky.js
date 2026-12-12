/* global CracktroSim */
// Sky model for the knob-panel example (example.js): control hints pick knob, dial and fader.
CracktroSim.simulator({
  service: "cracktro.sim.examples.v1.Sky",
  model: "fixed-step",
  types: {
    State: { stars: [1, "double"] },
    Input: { clouds: [1, "double"], style: [2, "Style"], hue: [3, "double"], lo: [4, "double"], hi: [5, "double"], stars: [6, "double"], night: [7, "bool"] },
  },
  enums: { Style: ["PIXAR", "STYLE", "REAL"] },
  state: "State", input: "Input",
  inputs: {
    clouds: { label: "Clouds", min: 0, max: 1, default: 0.5, control: "knob" },
    style: { label: "Style", control: "knob" },
    hue: { label: "Colour", min: 0, max: 360, step: 1, default: 200, control: "dial" },
    lo: { label: "Visible spectrum", min: 380, max: 750, step: 1, default: 420, unit: "nm" },
    hi: { label: "High", min: 380, max: 750, step: 1, default: 700, unit: "nm" },
    stars: { label: "Stars", min: 0, max: 100, step: 1, default: 40, control: "fader" },
    night: { label: "Day/Night", default: false, control: "switch" },
  },
  init: () => ({ stars: 40, night: false }),
  onInput: (s, v) => { if (v.stars !== undefined) s.stars = v.stars; if (v.night !== undefined) s.night = v.night; },
  step() {},
  publicState: s => ({ stars: s.night ? s.stars / 100 : 0 }),
});
