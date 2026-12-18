window.CracktroDeck.slide({ id: "causal", build: ({ simLab }) => simLab({
  engine: "Causal modeling",
  title: "Does extra review slow down PRs?",
  description: "In this fictional repo, 90% of hard pull requests get extra review versus 10% of easy ones. Compare same-day merge rates as you add PRs.",
  lesson: "Extra review helps within each difficulty level but looks harmful overall. Replaying each PR both ways removes the mix-up. Filtering to highlighted PRs introduces selection bias.",
  scenarios: CracktroSim => [{
    label: "Extra review minus usual review",
    ...CracktroSim.causal({
      batch: 500, treatment: "extra", outcome: "fast", stratum: "hard", selection: "highlight",
      assumptions: "Difficulty alone confounds review and merge. Both reviews are possible at each level. Consistent treatment, independent PRs, no interference.",
      nodes: [
        { name: "hard", draw: { kind: "bernoulli", p: 0.5 } },
        { name: "extra", probability: { op: "add", args: [
          { value: 0.1 }, { op: "mul", args: [{ value: 0.8 }, { ref: "hard" }] },
        ] } },
        { name: "help", equation: { op: "mul", args: [{ value: 0.1 }, { ref: "extra" }] } },
        { name: "fast", probability: { op: "add", args: [
          { op: "sub", args: [{ value: 0.8 }, { op: "mul", args: [{ value: 0.6 }, { ref: "hard" }] }] },
          { ref: "help" },
        ] } },
        { name: "highlight", equation: { op: "max", args: [{ ref: "extra" }, { ref: "fast" }] } },
      ],
    }),
    seed: 42,
  }],
  steps: 10, advanceBy: "5,000 PRs",
  metrics: state => {
    const [all, easy, hard, highlighted] = state.groups;
    const points = result => result ? `${(100 * result.estimate).toFixed(1)} pp` : "—";
    return [
      ["PRs", state.samples],
      ["Observed · all", points(all.association)],
      ["Observed · easy", points(easy.association)],
      ["Observed · hard", points(hard.association)],
      ["Observed · highlighted", points(highlighted.association)],
      ["Paired intervention", points(all.effect)],
    ];
  },
}) });
