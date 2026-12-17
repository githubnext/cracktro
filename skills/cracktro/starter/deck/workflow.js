window.CracktroDeck.slide({ id: "workflow", build: ({ simLab }) => simLab({
  engine: "Workflow graph",
  title: "An agentic software factory",
  description: "Illustrative model: agents implement changes. CI runs tests and lint in parallel. Review waits for both and can send a change back twice.",
  lesson: "Follow a change through both checks. A retry spends implementation and CI capacity again without increasing the shipped count.",
  scenarios: CracktroSim => [{
    label: "Two agents, one reviewer",
    ...CracktroSim.pipeline({
      graph: {
        entry: "Implement",
        arrival: { kind: "exponential", rate: 0.65 },
        nodes: [
          { name: "Implement", workers: 2, capacity: 12, service: { kind: "triangular", min: 1, mode: 2, max: 4 },
            routing: "all", next: ["Tests", "Lint"], join: "Review" },
          { name: "Tests", workers: 2, capacity: 4, service: { kind: "uniform", min: 1, max: 2 }, next: ["Review"] },
          { name: "Lint", capacity: 4, service: { kind: "constant", value: 0.5 }, next: ["Review"] },
          { name: "Review", capacity: 5, service: { kind: "uniform", min: 1, max: 2 },
            retry: { to: "Implement", p: 0.3, limit: 2 } },
        ],
      },
    }),
    seed: 42,
  }],
  steps: 20, advanceBy: "20 events",
  metrics: state => [
    ["Shipped", state.completed],
    ["Rework loops", state.retries],
    ["Review queue", state.stages[3].queued],
    ["Reviewer busy", `${(100 * state.stages[3].utilization).toFixed(0)}%`],
    ["Mean lead time", `${state.meanLatency.toFixed(1)} s`],
    ["Throughput", `${state.throughput.toFixed(2)}/s`],
  ],
}) });
