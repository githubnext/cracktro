/* global CracktroSim */
// Review-queue model for the starter deck's #feature-simulation slide (starter/deck/feature-simulation.js).
// Illustrative fixed-step flow: the rates are made up, not measurements. Simulator models are files the worker
// imports (simulator.md); a deck never passes model code inline.
(() => {
  const unitsPerStep = (/** @type {number} */ rate) => Math.round(rate * 4);
  CracktroSim.simulator({
    service: "cracktro.starter.v1.HumanReviewQueue",
    model: "fixed-step",
    capabilities: { deterministic: true },
    types: {
      Config: { arrivalRate: [1, "double"], prepRate: [2, "double"], reviewRate: [3, "double"] },
      State: {
        prepQueue: [1, "uint32"], reviewQueue: [2, "uint32"], merged: [3, "uint32"],
        agents: [4, "uint32"], arrivalRate: [5, "double"], prepRate: [6, "double"],
        reviewRate: [7, "double"], prepHistory: [8, "double", "repeated"], reviewHistory: [9, "double", "repeated"],
      },
      Input: { agents: [1, "uint32"], burst: [2, "uint32"], arrivals: [3, "double"], prepRate: [4, "double"] },
    },
    config: "Config",
    state: "State",
    input: "Input",
    inputs: {
      agents: { label: "Agents", min: 1, max: 8, default: 1, control: "knob" },
      arrivals: { label: "Arrivals", min: 1, max: 6, step: 0.5, default: 3, unit: "/h", control: "dial" },
      prepRate: { label: "Prep rate / agent", min: 0.5, max: 2.5, step: 0.25, default: 1.25, unit: "/h", control: "fader" },
      burst: { label: "Add work", trigger: true, min: 1, max: 50, default: 10 },
    },
    onInput(/** @type {any} */ q, /** @type {any} */ values) {
      if (values.agents !== undefined) q.agents = values.agents;
      if (values.arrivals !== undefined) q.arrivalUnits = unitsPerStep(values.arrivals);
      if (values.prepRate !== undefined) q.prepUnitsPerAgent = unitsPerStep(values.prepRate);
      q.prepQueue += (values.burst || 0) * 16;
    },
    dt: 0.25,
    speed: 4,
    init(/** @type {any} */ config) {
      return {
        agents: 1,
        arrivalUnits: unitsPerStep(config.arrivalRate),
        prepUnitsPerAgent: unitsPerStep(config.prepRate),
        reviewUnits: unitsPerStep(config.reviewRate),
        prepQueue: 0,
        reviewQueue: 0,
        merged: 0,
        ticks: 0,
        prepHistory: [],
        reviewHistory: [],
      };
    },
    step(/** @type {any} */ q, /** @type {any} */ ctx) {
      const available = q.prepQueue + q.arrivalUnits;
      const prepared = Math.min(available, q.agents * q.prepUnitsPerAgent);
      q.prepQueue = available - prepared;
      const readyForReview = q.reviewQueue + prepared;
      const reviewed = Math.min(readyForReview, q.reviewUnits);
      q.reviewQueue = readyForReview - reviewed;
      q.merged += reviewed;
      q.ticks++;
      if (q.ticks % 4 === 0) {
        q.prepHistory.push(q.prepQueue / 16);
        q.reviewHistory.push(q.reviewQueue / 16);
        if (q.prepHistory.length > 48) q.prepHistory.shift();
        if (q.reviewHistory.length > 48) q.reviewHistory.shift();
      }
      return ctx.time + 0.25;
    },
    publicState: (/** @type {any} */ q) => ({
      prepQueue: q.prepQueue,
      reviewQueue: q.reviewQueue,
      merged: q.merged,
      agents: q.agents,
      arrivalRate: q.arrivalUnits / 4,
      prepRate: q.prepUnitsPerAgent / 4,
      reviewRate: q.reviewUnits / 4,
      prepHistory: q.prepHistory,
      reviewHistory: q.reviewHistory,
    }),
  });
})();
