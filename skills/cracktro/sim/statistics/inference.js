window.CracktroDeck.slide({ id: "inference", build: ({ simLab }) => simLab({
  engine: "Statistical inference",
  title: "Does the agent finish sooner?",
  description: "Eight tasks, two workflows each, randomized order. Compare baseline A with review agent B. What changes if time was one of five outcomes?",
  lesson: "Negative B minus A means faster. The same paired shuffles give the same p-value, but five planned tests lower the cutoff from 0.05 to 0.01.",
  scenarios: CracktroSim => [1, 5].map(comparisons => ({
    label: comparisons === 1 ? "Time alone" : "Five outcomes · Bonferroni",
    ...CracktroSim.inference({
      method: "paired", a: "baseline", b: "agent", batch: 1000, comparisons,
      data: { columns: [
        { name: "baseline", values: [12, 19, 15, 10, 13, 20, 18, 11] },
        { name: "agent", values: [10, 16, 11, 8, 10, 18, 14, 12] },
      ] },
    }),
    seed: 42,
  })),
  steps: 10, advanceBy: "10,000 resamples",
  metrics: ({ samples, result, cutoff, pValue, reject }) => [
    ["Resamples", samples],
    ["B minus A · min", result.estimate.toFixed(2)],
    [`${Math.round(100 * (1 - cutoff))}% bootstrap CI`, samples ? `${result.low.toFixed(2)} to ${result.high.toFixed(2)}` : "—"],
    ["Permutation p", samples ? pValue.toFixed(4) : "—"],
    ["Cutoff", cutoff.toFixed(2)],
    ["No-effect null", samples ? (reject ? "Reject" : "Do not reject") : "—"],
  ],
}) });
