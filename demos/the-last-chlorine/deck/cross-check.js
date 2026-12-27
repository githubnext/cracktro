window.CracktroDeck.slide({
  id: "cross-check",
  scope: true,
  css: `
    .lc-cross { display:grid; grid-template-rows:minmax(0, 1fr) auto; gap:16px; height:100%; min-height:0; }
    .lc-cross-chart { display:block; width:100%; height:100%; min-height:0; }
    .lc-cross-panel { fill:var(--lc-deep); stroke:var(--lc-line); stroke-width:2; }
    .lc-cross-rule { stroke:var(--lc-line); stroke-width:2; }
    .lc-cross-chart text { fill:var(--lc-ink); font-size:30px; }
    .lc-cross-chart .lc-cross-small { fill:var(--lc-muted); font:500 25px var(--lc-mono); }
    .lc-cross-chart .lc-cross-name { font-size:38px; font-weight:750; }
    .lc-cross-chart .lc-cross-value { font:700 35px var(--lc-mono); }
    .lc-cross-eth { fill:var(--lc-cyan); }
    .lc-cross-vc { fill:var(--lc-amber); }
    .lc-cross-day { visibility:hidden; }
    .lc-cross-day.shown, .slide[data-cr-reframe] .lc-cross-day { visibility:visible; }
    .lc-cross-day.shown [data-cr-chart-mark] {
      transform-box:fill-box; transform-origin:center bottom; animation: lc-cross-grow 600ms ease-out both paused;
    }
    @keyframes lc-cross-grow { from { transform:scaleY(0); } to { transform:scaleY(1); } }
    .lc-cross .lc-cross-scope { display:flex; align-items:baseline; gap:20px; margin:0;
      color:var(--lc-muted); font-size:26px; line-height:1.3;
    }
    .lc-cross-scope strong { color:var(--lc-ink); }
    .lc-cross-loss { visibility:hidden; }
    .lc-cross-loss.shown { visibility:visible; }
  `,
  build({ h, s, stepper, lcFrame, lcReadout }) {
    const fmt = (value, digits = 0, unit) =>
      window.CracktroMeasurements?.format({ value, digits, unit }) ?? `${value.toFixed(digits)}${unit ?? ""}`;
    const days = [
      { day: 53, values: [22.4, 112.5] },
      { day: 119, values: [41.9, 48.0] },
    ];
    const compounds = [
      { name: "Ethylene", color: "lc-cross-eth", x: 495 },
      { name: "Vinyl chloride", color: "lc-cross-vc", x: 1255 },
    ];
    const text = (x, y, label, attrs = {}) => s("text", { x, y, ...attrs }, label);
    const y = value => 350 - 1.92 * value;
    const column = (groupX, i) => groupX + (i ? 151 : -151);
    const samples = days.map(({ values }, i) => s("g", { class: "lc-cross-day" },
      compounds.map(({ x, color }, j) => {
        const cx = column(x, i);
        const value = values[j];
        return s("g", {},
          s("rect", { x: cx - 93, y: y(value), width: 186, height: y(0) - y(value), rx: 4, class: color, "data-cr-chart-mark": "" }),
          text(cx, y(value) - 13, fmt(value, 1), { class: "lc-cross-value", "text-anchor": "middle" }));
      })));
    const graph = s("svg", { class: "lc-cross-chart", viewBox: "0 0 1712 428", role: "img", "data-cr-chart": "" },
      s("rect", { x: 1, y: 1, width: 1710, height: 426, rx: 18, class: "lc-cross-panel" }),
      text(32, 50, "Thousand dpm", { class: "lc-cross-small" }),
      [0, 30, 60, 90, 120].map(value => s("g", {},
        s("line", { x1: 128, x2: 1624, y1: y(value), y2: y(value), class: "lc-cross-rule" }),
        text(106, y(value), fmt(value), { class: "lc-cross-small", "text-anchor": "end", "dominant-baseline": "central" }))),
      compounds.map(({ name, color, x }) => s("g", {},
        text(x, 58, name, { class: `lc-cross-name ${color}`, "text-anchor": "middle" }),
        days.map(({ day }, i) => text(column(x, i), 396, `Day ${fmt(day)}`, { "text-anchor": "middle" })))),
      samples);
    const loss = h("span", { class: "lc-cross-loss" }, h("strong", {}, `${fmt(33, 0, "%")} of total activity was lost.`),
      " The measurements do not give a closed balance.");
    const describe = [
      "Reveal day 53 in VI-M6: 22.4 thousand dpm in ethylene and 112.5 in vinyl chloride.",
      "Add day 119: ethylene rose to 41.9 thousand dpm; vinyl chloride fell to 48.0. Total activity fell by 33%.",
    ];
    const readout = lcReadout();
    const el = lcFrame({
      kicker: "Cross-check / Separate follow-up • VI-M6",
      title: "Ethylene gained some of the label.",
      lead: "A different bottle, VI-M6, received a mix of already labeled vinyl chloride and ethylene from the earlier experiment.",
      visual: h("div", { class: "lc-cross" }, graph,
        h("p", { class: "lc-cross-scope" }, h("span", {}, h("strong", {}, "dpm"), " = disintegrations per minute, a measure of radiocarbon activity."), loss)),
      focus: graph,
      readout: readout.el,
      source: "Table 3 and Results, p. 2148",
    });
    return {
      group: "tracing", el,
      ...stepper(2, {
        el, describe,
        onStep(i, total, { instant }) {
          samples.forEach((sample, j) => sample.classList.toggle("shown", j < i));
          loss.classList.toggle("shown", i === total);
          graph.setAttribute("aria-label", ["Absolute radiocarbon activity in bottle VI-M6, in thousands of disintegrations per minute.", ...describe.slice(0, i)].join(" "));
          readout.set([
            "The input already contained labeled ethylene. Would the amount of label in ethylene rise?",
            "Day 53 is the baseline. Labeled ethylene was present from the start of this comparison.",
            "The absolute gain in labeled ethylene supports conversion from vinyl chloride. It does not account for all the lost label.",
          ][i], !instant);
        },
      }),
    };
  },
});
