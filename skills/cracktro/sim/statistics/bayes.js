window.CracktroDeck.slide({ id: "bayes", build: ({ simLab }) => simLab({
  engine: "Bayes",
  title: "Does a red CI check mean a regression?",
  description: "Two GitHub projects run the same six checks on a pull request. Each fails on 90% of regressions but also on 10% of clean changes. Only the prior risk differs.",
  lesson: "Advance one check at a time. Compare regression risk after the first failure, then after a pass. The example assumes independent checks given regression status; real CI jobs often share dependencies.",
  scenarios: CracktroSim => [0.01, 0.5].map(baseRate => ({
    label: `Prior risk: ${baseRate * 100}%`,
    ...CracktroSim.bayes({
      family: "binary", baseRate, sensitivity: 0.9, falsePositive: 0.1,
      column: "failed", data: { columns: [{ name: "failed", values: [1, 0, 1, 1, 0, 1] }] },
    }),
    seed: 42,
  })),
  steps: 1, maxSteps: 6, advanceBy: "1 check",
  metrics: state => {
    const percent = p => `${(100 * p).toFixed(1)}%`;
    return [
      ["Checks observed", `${state.observations} of 6`],
      ["Latest check", state.observations ? (state.last ? "Failed" : "Passed") : "Not run"],
      ["Failures", state.likelihood.successes],
      ["Regression risk now", percent(state.posterior.estimate)],
      ["Next check fails", percent(state.predictive.estimate)],
    ];
  },
}) });
