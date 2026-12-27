window.CracktroDeck.slide({ id: "agents",
  css: `
    .ct-agents-preview { position: absolute; left: 32%; top: 32%; width: 35%; height: 46%; opacity: 0; pointer-events: none; }
    .ct-agents-preview text { fill: #f5f7fc; font: 600 25px var(--sans); }
  `,
  build: ({ simLab, s, preview }) => {
    const slide = simLab({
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
    });
    slide.el.querySelectorAll('[data-cr-preview="visual"]').forEach(el => el.removeAttribute("data-cr-preview"));
    const diagram = preview(s("svg", {
      class: "ct-agents-preview", viewBox: "0 0 520 350",
      role: "img", "aria-label": "Eight developers and eight coding agents submit checks to shared CI runners.",
    },
      s("g", { fill: "none", stroke: "#85efd4", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("path", { d: "M185 90h70l70 80 M185 260h70l70-80 M310 159l15 11-2-19 M310 191l15-11-2 19" }),
        s("rect", { x: 330, y: 112, width: 165, height: 126, rx: 14 }),
        s("path", { d: "M348 145h128 M348 175h128 M348 205h128" })
      ),
      s("g", { fill: "#85efd4" },
        ...[0, 1].flatMap(row => Array.from({ length: 8 }, (_, i) =>
          s("circle", { cx: 28 + (i % 4) * 40, cy: 71 + row * 170 + Math.floor(i / 4) * 38, r: 12 })))
      ),
      s("text", { x: 20, y: 29 }, "Developers"),
      s("text", { x: 20, y: 199 }, "Coding agents"),
      s("text", { x: 412, y: 275, "text-anchor": "middle" }, "3 or 8 runners")
    ), "visual", [.04, .35, .92, .6]);
    slide.el.append(diagram);
    return slide;
  },
});
