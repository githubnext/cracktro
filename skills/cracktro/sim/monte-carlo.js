/* global CracktroSim */
// Reference simulator: Monte Carlo estimation of pi, deliberately compute-heavy (millions of samples per step).
// Faithful: the estimator and its standard error are exact for uniform sampling. Uses crypto-quality
// Math.random() on purpose, so runs are not reproducible: it declares no deterministic/replay capability.
// Exercises: monte-carlo clock (one step = one batch), cooperative cancellation inside a long step.
CracktroSim.simulator({
  service: "cracktro.sim.examples.v1.MonteCarloPi",
  model: "monte-carlo",
  capabilities: { deterministic: false },
  types: {
    Config: { batch: [1, "uint32"] },
    State: {
      samples: [1, "double"], inside: [2, "double"], estimate: [3, "double"], stderr: [4, "double"],
      history: [5, "float", "repeated"],
    },
  },
  config: "Config",
  state: "State",
  // A small number of large states: the worker publishes at most ~30 snapshots per second regardless of speed.
  publishHz: 20,

  init: config => ({ batch: config.batch || 2_000_000, samples: 0, inside: 0, history: [] }),
  async step(s, ctx) {
    let inside = 0;
    for (let i = 0; i < s.batch; i++) {
      const x = Math.random(), y = Math.random();
      if (x * x + y * y <= 1) inside++;
      // Cooperative cancellation: give the worker event loop a turn every slice (Cancel, Dispose, deadlines).
      if ((i & 0xffff) === 0 && ctx.shouldYield()) await ctx.yield();
    }
    s.samples += s.batch;
    s.inside += inside;
    const p = s.inside / s.samples;
    s.history.push(4 * p);
    if (s.history.length > 64) s.history.shift();
  },
  publicState: s => {
    const p = s.samples ? s.inside / s.samples : 0;
    return { samples: s.samples, inside: s.inside, estimate: 4 * p, stderr: s.samples ? 4 * Math.sqrt(p * (1 - p) / s.samples) : 0, history: s.history };
  },
});
