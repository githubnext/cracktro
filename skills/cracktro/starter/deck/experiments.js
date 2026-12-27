window.CracktroDeck.slide({ id: "experiments",
  css: `
    .ct-experiments-preview { position: absolute; left: 32%; top: 32%; width: 35%; height: 46%; opacity: 0; pointer-events: none; }
    .ct-experiments-preview text { fill: #f5f7fc; font: 600 24px var(--sans); }
  `,
  build: ({ simLab, s, preview }) => {
    const slide = simLab({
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
    });
    slide.el.querySelectorAll('[data-cr-preview="visual"]').forEach(el => el.removeAttribute("data-cr-preview"));
    slide.el.append(preview(s("svg", {
      class: "ct-experiments-preview", viewBox: "0 0 520 350",
      role: "img", "aria-label": "Each paired trial shares an implementation time, then compares usual review with review taking half as long.",
    },
      s("g", { fill: "none", stroke: "#85efd4", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("rect", { x: 120, y: 30, width: 280, height: 70, rx: 12 }),
        s("rect", { x: 10, y: 235, width: 230, height: 70, rx: 12 }),
        s("rect", { x: 280, y: 235, width: 230, height: 70, rx: 12 }),
        s("path", { d: "M260 100v60H125v75m-10-14 10 14 10-14 M260 160h135v75m-10-14 10 14 10-14" })
      ),
      s("text", { x: 260, y: 73, "text-anchor": "middle" }, "Same implementation"),
      s("text", { x: 125, y: 278, "text-anchor": "middle" }, "Usual review"),
      s("text", { x: 395, y: 278, "text-anchor": "middle" }, "Half review")
    ), "visual", [.04, .35, .92, .6]));
    return slide;
  },
});
