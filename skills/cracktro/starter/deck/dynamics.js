window.CracktroDeck.slide({ id: "dynamics",
  css: `
    .ct-dynamics-preview { position: absolute; left: 32%; top: 32%; width: 35%; height: 46%; opacity: 0; pointer-events: none; }
    .ct-dynamics-preview text { fill: #f5f7fc; font: 600 24px var(--sans); }
  `,
  build: ({ simLab, s, preview }) => {
    const slide = simLab({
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
    });
    slide.el.querySelectorAll('[data-cr-preview="visual"]').forEach(el => el.removeAttribute("data-cr-preview"));
    slide.el.append(preview(s("svg", {
      class: "ct-dynamics-preview", viewBox: "0 0 520 350",
      role: "img", "aria-label": "Features add debt; after one week, debt slows productivity. Maintenance pays down debt.",
    },
      s("g", { fill: "none", stroke: "#85efd4", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("rect", { x: 175, y: 30, width: 170, height: 55, rx: 12 }),
        s("rect", { x: 15, y: 245, width: 185, height: 55, rx: 12 }),
        s("rect", { x: 320, y: 245, width: 185, height: 55, rx: 12 }),
        s("path", { d: "M175 58H90v160 M78 204l12 14 12-14 M200 273h120 M306 261l14 12-14 12 M430 245V58h-85 M359 46l-14 12 14 12" }),
        s("path", { d: "M260 220V105 M248 119l12-14 12 14" })
      ),
      s("text", { x: 260, y: 66, "text-anchor": "middle" }, "Debt"),
      s("text", { x: 107, y: 280, "text-anchor": "middle" }, "Productivity"),
      s("text", { x: 412, y: 280, "text-anchor": "middle" }, "Features"),
      s("text", { x: 105, y: 145 }, "− 1 week"),
      s("text", { x: 260, y: 254, "text-anchor": "middle" }, "+"),
      s("text", { x: 445, y: 145 }, "+"),
      s("text", { x: 275, y: 200 }, "− maintenance")
    ), "visual", [.04, .35, .92, .6]));
    return slide;
  },
});
