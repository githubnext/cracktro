window.CracktroDeck.slide({ id: "population", build: ({ simLab }) => simLab({
  engine: "Population",
  title: "Who answers RepoTown's survey?",
  description: "Half of RepoTown's maintainers wait 2 hours for review and half wait 10. In the volunteer survey, fast reviewers are nine times as likely to respond on each draw.",
  lesson: "Compare 20 surveys per design. More volunteer responses reduce noise, but do they bring the average error closer to zero?",
  scenarios: CracktroSim => [
    ["Random", "random"], ["Volunteers", "biased"], ["Stratified", "stratified"],
  ].map(([label, method]) => ({
    label,
    ...CracktroSim.population({
      population: { size: 4, data: { columns: [
        { name: "team", labels: ["Fast", "Fast", "Slow", "Slow"] },
        { name: "hours", values: [2, 2, 10, 10] },
        { name: "response", values: [9, 9, 1, 1] },
      ] } },
      outcome: "hours", cohort: "team", count: 20, replacement: true, method,
      weight: method === "biased" ? "response" : undefined,
    }),
    seed: 42,
  })),
  steps: 20, advanceBy: "20 surveys",
  metrics: state => [
    ["Surveys", state.draws],
    ["Population mean", `${state.populationMean} h`],
    ["Last survey mean", state.draws ? `${state.sampleMean.toFixed(1)} h` : "—"],
    ["Fast responses", state.draws ? `${state.cohorts[0].sampleCount} of 20` : "—"],
    ["Team share gap", state.draws ? `${(100 * state.distance).toFixed(0)} pp` : "—"],
    ["Mean signed error", state.draws ? `${state.bias.estimate.toFixed(2)} h` : "—"],
  ],
}) });
