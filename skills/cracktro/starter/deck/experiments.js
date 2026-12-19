window.CracktroDeck.slide({ id: "experiments", build: ({ simLab }) => simLab({
  engine: "Monte Carlo",
  title: "When will the project ship?",
  description: "Illustrative April 1 start. Implementation and review times are independent triangular draws. If review takes half as long, by which midnight do an estimated 90% finish?",
  lesson: "Compare the mean with the 90th percentile. Each pair uses the same implementation draw, so only review time changes.",
  scenarios: CracktroSim => [{
    label: "Usual vs. faster review",
    ...CracktroSim.monteCarlo({
      batch: 1000, quantiles: [0.9],
      experiments: [
        { name: "Usual", inputs: [
          { kind: "triangular", min: 4, mode: 8, max: 15 },
          { kind: "triangular", min: 1, mode: 3, max: 8 },
        ] },
        { name: "Faster", inputs: [
          { kind: "triangular", min: 4, mode: 8, max: 15 },
          { kind: "triangular", min: 0.5, mode: 1.5, max: 4 },
        ] },
      ],
    }),
    seed: 42,
  }],
  steps: 10, advanceBy: "10,000 trials",
  metrics: state => {
    const [usual, faster] = state.results;
    const mean = index => state.samples ? state.report.estimates[index].estimate.toFixed(2) : "—";
    const date = result => state.samples ? `April ${1 + Math.ceil(result.quantiles[0])}` : "—";
    return [
      ["Paired trials", state.samples],
      ["Usual · mean days", mean(0)],
      ["Faster · mean days", mean(1)],
      ["Usual · P90 finish", date(usual)],
      ["Faster · P90 finish", date(faster)],
      ["Mean days saved", state.samples ? (-faster.deltaMean).toFixed(2) : "—"],
    ];
  },
}) });
