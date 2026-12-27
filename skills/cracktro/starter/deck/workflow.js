window.CracktroDeck.slide({ id: "workflow",
  css: `
    .ct-workflow-preview { position: absolute; left: 32%; top: 32%; width: 35%; height: 46%; opacity: 0; pointer-events: none; color: #85efd4; }
    .ct-workflow-preview text { fill: #f5f7fc; font: 600 26px var(--sans); }
  `,
  build: ({ simLab, s, preview }) => {
    const slide = simLab({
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
    });
    slide.el.querySelector('[data-cr-preview="visual"]')?.removeAttribute("data-cr-preview");
    const diagram = preview(s("svg", {
      class: "ct-workflow-preview", viewBox: "0 0 520 390",
      role: "img", "aria-label": "Implement forks into parallel tests and lint, which join at review; review can return work to implementation.",
    },
      s("g", { fill: "none", stroke: "currentColor", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("rect", { x: 170, y: 15, width: 180, height: 65, rx: 12 }),
        s("rect", { x: 20, y: 140, width: 180, height: 65, rx: 12 }),
        s("rect", { x: 320, y: 140, width: 180, height: 65, rx: 12 }),
        s("rect", { x: 170, y: 270, width: 180, height: 65, rx: 12 }),
        s("path", { d: "M260 80v30H110v30m-10-14 10 14 10-14 M260 110h150v30m-10-14 10 14 10-14 M110 205v35h150v30m-10-14 10 14 10-14 M410 205v35H260 M350 303h160V48H350m14-10-14 10 14 10" })
      ),
      s("text", { x: 260, y: 57, "text-anchor": "middle" }, "Implement"),
      s("text", { x: 110, y: 182, "text-anchor": "middle" }, "Tests"),
      s("text", { x: 410, y: 182, "text-anchor": "middle" }, "Lint"),
      s("text", { x: 260, y: 312, "text-anchor": "middle" }, "Review")
    ), "visual", [.04, .35, .92, .6]);
    slide.el.append(diagram);
    return slide;
  },
});
