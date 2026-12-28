/* global CracktroSim */
// Illustrative: alternating Pareto durations, fixed ON spacing, no arrivals while OFF.
CracktroSim.simulator({
  service:"cracktro.dc.v1.PacketBins",
  model:"fixed-step",
  dt:0.05,
  capabilities:{ deterministic:true },
  types:{
    Config:{
      windowMs:[1,"uint32"], sampleMs:[2,"uint32"], onMinMs:[3,"double"],
      offMinMs:[4,"double"], shape:[5,"double"], gapMs:[6,"double"],
    },
    State:{
      elapsedMs:[1,"uint32"], arrivals:[2,"double","repeated"], onBounds:[3,"double","repeated"],
    },
  },
  config:"Config",
  state:"State",
  init(config) {
    const { windowMs, sampleMs, onMinMs, offMinMs, shape, gapMs } = config;
    if (sampleMs !== 50 || windowMs < sampleMs || windowMs % sampleMs || windowMs / sampleMs > 1000 ||
        onMinMs < 1 || offMinMs < 1 || shape <= 1 || gapMs < 1 || windowMs / gapMs > 1024) {
      throw new RangeError("Invalid synthetic packet window, period or spacing");
    }
    return { config, elapsedMs:0, start:0, end:0, on:false, nextPacket:0, arrivals:[], onBounds:[] };
  },
  step(state, { random }) {
    const { windowMs, sampleMs, onMinMs, offMinMs, shape, gapMs } = state.config;
    if (state.elapsedMs === windowMs) return false;
    const target = state.elapsedMs + sampleMs;
    while (state.elapsedMs < target) {
      if (state.elapsedMs === state.end) {
        state.start = state.end;
        state.on = !state.on;
        let u;
        do u = random(); while (u === 0);
        state.end += (state.on ? onMinMs : offMinMs) / u ** (1 / shape);
        if (state.on) {
          state.nextPacket = state.start;
          state.onBounds.push(state.start, state.start);
        }
      }
      const stop = Math.min(state.end, target);
      if (state.on) {
        while (state.nextPacket < stop) {
          state.arrivals.push(state.nextPacket);
          state.nextPacket += gapMs;
        }
        state.onBounds[state.onBounds.length - 1] = stop;
      }
      state.elapsedMs = stop;
    }
  },
  publicState:({ elapsedMs, arrivals, onBounds }) => ({ elapsedMs, arrivals, onBounds }),
});
