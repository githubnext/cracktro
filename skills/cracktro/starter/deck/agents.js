window.CracktroDeck.slide({ id: "agents", build: ({ simLab }) => simLab({
  engine: "Agent-based simulation",
  title: "Who gets a CI runner?",
  description: "Illustrative: eight developers and eight coding agents share CI. Agents submit more often. Each check takes one tick. How does adding runners change who waits?",
  lesson: "Compare completed checks with waiting counts. More runners change the competition, not the submission probabilities.",
  scenarios: CracktroSim => [3, 8].map(capacity => ({
    label: `${capacity} runners`,
    ...CracktroSim.agents({
      resources: [{ name: "CI", capacity, refill: capacity }],
      types: ["Developers", "Coding agents"].map((name, i) => ({
        name, count: 8, state: "Writing",
        attributes: [{ name: "Checks", value: 0 }],
        rules: [
          { from: "Writing", to: "Waiting", chance: i ? 0.8 : 0.4 },
          { from: "Waiting", resource: "CI", to: "Writing", attribute: "Checks", add: 1 },
        ],
      })),
    }),
    seed: 42,
  })),
  steps: 10, advanceBy: "10 ticks",
  metrics: state => [
    ["Developers waiting", state.types[0].states[1].count],
    ["Agents waiting", state.types[1].states[1].count],
    ["Developer checks", state.types[0].attributes[0].total],
    ["Agent checks", state.types[1].attributes[0].total],
    ["Idle runners", state.resources[0].available],
    ["Total checks", state.resources[0].consumed],
  ],
}) });
