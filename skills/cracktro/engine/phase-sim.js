// A logical CracktroSim step is one output sample. State.time is in model units.
(() => {
  "use strict";
  if (typeof module === "object") {
    require("./phase.js");
    require("./phase-models.js");
  } else importScripts("phase.js", "phase-models.js");
  const { CracktroDynamics: D, CracktroSim: sim } = globalThis;
  function sample(s, steps, overrides = {}) {
    try {
      return D.run(s.name, { ...s.options, start: s.time, initial: s.x, steps, ...overrides }).samples.at(-1);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw new sim.SimError(sim.Code.INVALID_ARGUMENT, error.message);
    }
  }
  const publicState = ({ time, x, options }) => ({ time, x,
    parameters: Object.entries(options.parameters).map(([name, value]) => ({ name, value })) });
  sim.simulator({
    service: "cracktro.sim.v1.Phase", model: "fixed-step", dt: 1,
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      Parameter: { name: [1, "string"], value: [2, "double"] },
      Config: { name: [1, "string"], parameters: [2, "Parameter", "repeated"], initial: [3, "double", "repeated"],
        dt: [4, "double", "optional"], method: [5, "string", "optional"] },
      State: { time: [1, "double"], x: [2, "double", "repeated"], parameters: [3, "Parameter", "repeated"] },
    },
    config: "Config", state: "State",
    init({ name, parameters, initial, dt, method }, { seed }) {
      const s = { name, x: initial.length ? initial : undefined, time: 0, options: { seed, dt, method,
        parameters: Object.fromEntries(parameters.map(({ name, value }) => [name, value])) } };
      const at = sample(s, 0);
      s.x = at.x;
      s.options.parameters = at.parameters;
      return s;
    },
    step(s, { step }) {
      const dt = s.options.dt ?? D.models[s.name].dt;
      // Match run()'s absolute output grid rather than repeatedly adding dt.
      const at = sample(s, 1, { dt: (step + 1) * dt - s.time });
      s.time = at.t;
      s.x = at.x;
      if (at.rng !== undefined) s.options.seed = at.rng;
    },
    publicState,
    commands: {
      SetParameter: {
        request: "Parameter", response: "State",
        handle(s, { name, value }) {
          const parameters = { ...s.options.parameters, [name]: value };
          s.options.parameters = sample(s, 0, { parameters }).parameters;
          return publicState(s);
        },
      },
    },
    checkpoint: s => structuredClone(s), restore: data => structuredClone(data), maxCheckpoints: 8,
  });
})();
