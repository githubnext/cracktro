window.CracktroDeck.slide({ id: "dynamics", build: ({ simLab }) => simLab({
  engine: "System dynamics",
  title: "When does maintenance pay off?",
  description: "Illustrative model: features add technical debt, which slows engineering a week later. Does reserving time for maintenance ever deliver more features?",
  lesson: "Compare delivery after five weeks and again after 25 weeks. Maintenance costs time now but lowers the debt that slows later work.",
  scenarios: CracktroSim => [0, 0.25].map(share => ({
    label: share ? "25% maintenance" : "Features only",
    ...CracktroSim.dynamics({
      interval: 0.5,
      stocks: [{ name: "debt", initial: 20 }, { name: "delivered", initial: 0 }],
      auxiliaries: [
        { name: "productivity", equation: { op: "div", args: [
          { value: 10 },
          { op: "add", args: [{ value: 1 }, { op: "div", args: [{ ref: "debt", lag: 2 }, { value: 30 }] }] },
        ] } },
        { name: "features", equation: { op: "mul", args: [{ ref: "productivity" }, { value: 1 - share }] } },
      ],
      flows: [
        { name: "ship", to: "delivered", rate: { ref: "features" } },
        { name: "accrue", to: "debt", rate: { op: "mul", args: [{ ref: "features" }, { value: 0.2 }] } },
        { name: "repay", from: "debt", rate: { op: "mul", args: [{ ref: "productivity" }, { value: share * 1.5 }] } },
      ],
    }),
    seed: 42,
  })),
  steps: 10, advanceBy: "5 weeks",
  metrics: state => [
    ["Week", state.time],
    ["Technical debt (points)", state.stocks[0].value.toFixed(1)],
    ["Productivity (points/week)", state.auxiliaries[0].value.toFixed(1)],
    ["Features (points/week)", state.flows[0].value.toFixed(1)],
    ["Delivered (points)", state.stocks[1].value.toFixed(1)],
  ],
}) });
