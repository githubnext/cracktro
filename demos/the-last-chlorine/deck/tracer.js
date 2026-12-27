window.CracktroDeck.slide({
  id: "tracer",
  scope: true,
  css: `
    .lc-tracer { display:grid; grid-template-rows:minmax(0, 1fr) auto; gap:16px; height:100%; min-height:0; }
    .lc-tracer-chart { display:block; width:100%; height:100%; min-height:0; }
    .lc-tracer-panel { fill:var(--lc-deep); stroke:var(--lc-line); stroke-width:2; }
    .lc-tracer-rule { stroke:var(--lc-line); stroke-width:2; }
    .lc-tracer-chart text { fill:var(--lc-ink); font-size:29px; }
    .lc-tracer-chart .lc-tracer-heading { font-size:42px; font-weight:750; }
    .lc-tracer-chart .lc-tracer-meta, .lc-tracer-chart .lc-tracer-tick {
      fill:var(--lc-muted); font:500 24px var(--lc-mono);
    }
    .lc-tracer-chart .lc-tracer-value { font:700 34px var(--lc-mono); }
    .lc-tracer-chart .lc-tracer-eth { fill:var(--lc-cyan); }
    .lc-tracer-chart .lc-tracer-vc { fill:var(--lc-amber); }
    .lc-tracer-sample { visibility:hidden; }
    .lc-tracer-sample.shown, .slide[data-cr-reframe] .lc-tracer-sample { visibility:visible; }
    .lc-tracer-sample.shown [data-cr-chart-mark] {
      transform-box:fill-box; transform-origin:left center; animation: lc-tracer-grow 560ms ease-out both paused;
    }
    @keyframes lc-tracer-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .lc-tracer-footer { display:flex; gap:28px; justify-content:space-between; align-items:center; }
    .lc-tracer-footer .lc-tracer-caveat { margin:0; color:var(--lc-muted); font-size:25px; line-height:1.28; }
    .lc-tracer-footer strong { color:var(--lc-ink); }
    .lc-tracer .lc-tracer-footer button.lc-tracer-next {
      flex:none; padding:13px 20px; border:2px solid var(--lc-cyan); border-radius:8px;
      background:var(--lc-deep); color:var(--lc-cyan); font:650 24px var(--lc-mono); cursor:pointer;
    }
    .lc-tracer .lc-tracer-footer button.lc-tracer-next[aria-disabled="true"] {
      border-color:var(--lc-line); color:var(--lc-muted); cursor:default;
    }
  `,
  build({ h, s, stepper, lcFrame, lcReadout }) {
    const fmt = (value, digits = 0, unit) =>
      window.CracktroMeasurements?.format({ value, digits, unit }) ?? `${value.toFixed(digits)}${unit ?? ""}`;
    const bottles = [
      { id: "VI-M5", donor: "Methanol", operation: 80, incubation: 30, additions: 28, shares: [[68.7, 1], [26.7, 1]] },
      { id: "VI-G5", donor: "Glucose", operation: 90, incubation: 24, additions: 24, shares: [[7.67, 2], [87.9, 1]] },
    ];
    const compounds = [["Ethylene", "lc-tracer-eth"], ["Vinyl chloride", "lc-tracer-vc"]];
    const text = (x, y, label, attrs = {}) => s("text", { x, y, ...attrs }, label);
    const x = value => 229 + 4.93 * value;
    const panels = bottles.map((bottle, i) => {
      const { id, donor, operation, incubation, additions, shares } = bottle;
      const bars = s("g", { class: "lc-tracer-sample" },
        shares.map(([value, digits], row) => {
          const y = 176 + row * 104;
          const color = compounds[row][1];
          return s("g", {},
            s("rect", { x: x(0), y: y - 25, width: x(value) - x(0), height: 50, rx: 4, class: color, "data-cr-chart-mark": "" }),
            text(x(value) + 13, y, fmt(value, digits, "%"), { class: `lc-tracer-value ${color}`, "dominant-baseline": "central" }));
        }));
      const panel = s("g", { transform: `translate(${i * 877} 0)` },
        s("rect", { x: 1, y: 1, width: 833, height: 426, rx: 18, class: "lc-tracer-panel" }),
        text(32, 60, `${id} · ${donor}`, { class: "lc-tracer-heading" }),
        text(32, 103, `${fmt(operation)} + ${fmt(incubation)} days · ${fmt(additions)} additions`, { class: "lc-tracer-meta" }),
        [0, 25, 50, 75, 100].map(value => s("g", {},
          s("line", { x1: x(value), x2: x(value), y1: 132, y2: 331, class: "lc-tracer-rule" }),
          text(x(value), 366, fmt(value, 0, "%"), { class: "lc-tracer-tick", "text-anchor": "middle" }))),
        compounds.map(([name, color], row) =>
          text(32, 176 + row * 104, name, { class: color, "dominant-baseline": "central" })),
        s("line", { x1: x(0), x2: x(100), y1: 331, y2: 331, class: "lc-tracer-rule" }),
        bars,
        text(475, 403, "Share of remaining radiocarbon", { class: "lc-tracer-tick", "text-anchor": "middle" }));
      return { panel, bars };
    });
    const graph = s("svg", { class: "lc-tracer-chart", viewBox: "0 0 1712 428", role: "img", "data-cr-chart": "" },
      panels.map(({ panel }) => panel));
    const describe = [
      "Reveal VI-M5, the methanol bottle: 68.7% ethylene and 26.7% vinyl chloride.",
      "Add VI-G5, the glucose bottle: 7.67% ethylene and 87.9% vinyl chloride.",
    ];
    const readout = lcReadout();
    const more = h("button", { class: "lc-tracer-next", type: "button" });
    more.addEventListener("click", () => {
      if (more.getAttribute("aria-disabled") !== "true") window.CracktroDeck.deck()?.step(1);
    });
    const visual = h("div", { class: "lc-tracer" }, graph,
      h("div", { class: "lc-tracer-footer" },
        h("p", { class: "lc-tracer-caveat" }, h("strong", {}, "Remaining label per bottle, not starting yield."), " Corrected for impurities in the labeled stock; other species not shown.",
          h("br"), "Days are semicontinuous operation + incubation. Dosing also differed."),
        more));
    const el = lcFrame({
      kicker: "Tracer / Where did the carbon go?",
      title: "Tagged carbon from PCE reached ethylene.",
      lead: "The researchers put a radioactive carbon tag on PCE. Then they looked for it in vinyl chloride and ethylene.",
      visual,
      readout: readout.el,
      source: "Table 2, p. 2148; Table 1, p. 2145",
    });
    return {
      group: "tracing", el,
      ...stepper(2, {
        el, describe,
        onStep(i, total, { instant }) {
          panels.forEach(({ bars }, j) => bars.classList.toggle("shown", j < i));
          graph.setAttribute("aria-label", ["Two bottles on the same percent scale for radiocarbon remaining per bottle.", ...describe.slice(0, i)].join(" "));
          more.textContent = ["Show methanol →", "Show glucose →", "Comparison shown"][i];
          more.setAttribute("aria-disabled", String(i === total));
          readout.set([
            "Disappearance alone cannot tell you where the carbon went. Look for the tag in the products.",
            "In VI-M5, most of the remaining tag was in ethylene. That ties ethylene to the labeled starting material.",
            "The remaining tag mostly sat in vinyl chloride in VI-G5. Different timings and doses prevent a donor-only comparison.",
          ][i], !instant);
        },
      }),
    };
  },
});
