window.CracktroDeck.slide({
  id: "commrisk-roc",
  scope: true,
  css: `
    .cr-slide { display:grid; grid-template-rows:auto 1fr auto; gap:20px; padding:64px 100px 54px; color:var(--threshold-ink); }
    .cr-kicker { margin:0 0 10px; color:var(--threshold-caution); font:700 20px/1.2 var(--sans); letter-spacing:.09em; text-transform:uppercase; }
    .cr-slide h1 { margin:0; font:700 59px/1.08 var(--display); }
    .cr-sub { margin:12px 0 0; color:var(--threshold-muted); font:500 23px/1.3 var(--sans); }
    .cr-main { display:grid; grid-template-columns:.8fr 1.2fr; align-items:center; gap:70px; min-height:0; }
    .cr-metric { border-top:4px solid var(--threshold-caution); padding-top:24px; }
    .cr-label { margin:0; font:700 21px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.07em; }
    .cr-number { margin:8px 0 4px; color:var(--threshold-signal); font:700 116px/1 var(--display); font-variant-numeric:tabular-nums; }
    .cr-metric p:not(.cr-label):not(.cr-number) { margin:14px 0; font:500 23px/1.35 var(--sans); }
    .cr-metric strong { font-weight:700; }
    .cr-chart { min-width:0; }
    .cr-chart-title { margin:0 0 6px; font:700 22px/1.2 var(--sans); }
    .cr-schematic { margin:0; color:var(--threshold-caution); font:700 19px/1.25 var(--sans); }
    .cr-svg { display:block; width:100%; height:315px; overflow:visible; }
    .cr-axis { fill:none; stroke:var(--threshold-ink); stroke-width:3; }
    .cr-random { fill:none; stroke:var(--threshold-muted); stroke-width:3; stroke-dasharray:9 8; }
    .cr-curve { fill:none; stroke:var(--threshold-signal); stroke-width:6; stroke-linecap:round; }
    :where(.slide.active) .cr-curve.cr-motion { stroke-dasharray:1; stroke-dashoffset:1; animation:cr-roc-reveal 900ms cubic-bezier(.3,.7,.2,1) 120ms both; }
    .cr-svg text { fill:var(--threshold-ink); font:600 19px var(--sans); }
    .cr-svg .muted { fill:var(--threshold-muted); font-size:17px; }
    html.motion-off .cr-curve.cr-motion, .cr-still .cr-curve.cr-motion { animation:none; stroke-dasharray:none; stroke-dashoffset:0; }
    @media (prefers-reduced-motion:reduce) {
      .cr-curve.cr-motion { animation:none; stroke-dasharray:none; stroke-dashoffset:0; }
    }
    @keyframes cr-roc-reveal { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    .cr-foot { display:grid; grid-template-columns:1.55fr 1fr; gap:35px; border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent); padding-top:17px; }
    .cr-foot p { margin:0; font:500 20px/1.35 var(--sans); }
    .cr-warning { border-left:4px solid var(--threshold-caution); padding-left:17px; }
    .cr-source { color:var(--threshold-muted); }
    .cr-source a { color:inherit; }
  `,
  build({ h, s }) {
    const math = window.CracktroDeck.explain({
      title: "What the ROC summarizes",
      text: "FastLane, PDF page 7 Figure 2 and page 8 Table V. CommRisk classifies commits as safe or risky. The horizontal axis is the false-positive rate; the vertical axis is safe recall. AUC summarizes ranking discrimination across thresholds. The sketch is not the measured curve and cannot provide a threshold, precision, or uncertainty interval.",
      math: ["false-positive rate = FP / (FP + TN)"],
    });
    return {
      group: "fastlane",
      notes: "What: The paper reports CommRisk commit-level AUC 0.8357 versus 0.5 for random.\nWhy: Ranking across thresholds is not a safe operating threshold or per-test regression recall; the schematic is not digitized.\nWhen: Read the axes and missing uncertainty before moving to the precision-time tradeoff.",
      el: h("section", { class: "slide cr-slide" },
        h("header", {},
          h("p", { class: "cr-kicker" }, "FastLane · commit-risk ranking"),
          h("h1", {}, "Ranking is not a safe skip setting"),
          h("p", { class: "cr-sub" }, "CommRisk classifies commits as safe or risky—not individual test regressions.")
        ),
        h("div", { class: "cr-main" },
          h("section", { class: "cr-metric", "aria-label": "Author-reported AUC" },
            h("p", { class: "cr-label" }, "Paper-reported AUC"),
            h("p", { class: "cr-number" }, "0.8357"),
            h("p", {}, h("strong", {}, "FastTree · boosted trees"), " · Table V"),
            h("p", {}, "Random classifier: ", h("strong", {}, "0.5"), " AUC"),
            h("p", {}, "AUC summarizes ranking discrimination across thresholds."),
            math
          ),
          h("section", { class: "cr-chart", "data-cr-chart": "", "aria-label": "Schematic receiver operating characteristic" },
            h("p", { class: "cr-chart-title" }, "CommRisk ROC · after Figure 2"),
            h("p", { class: "cr-schematic" }, "Schematic, not digitized / not to scale"),
            s("svg", { class: "cr-svg", viewBox: "0 0 660 330", role: "img", "aria-label": "Schematic ROC curve above the dashed random classifier diagonal. No coordinates or thresholds are shown. Horizontal axis: false-positive rate FP divided by FP plus TN. Vertical axis: safe recall." },
              s("path", { class: "cr-axis", d: "M85 35 V255 H610" }),
              s("path", { class: "cr-random", d: "M85 255 L610 35" }),
              s("path", { class: "cr-curve cr-motion", d: "M85 255 C110 125 220 50 610 35", pathLength: 1, "data-cr-chart-mark": "" }),
              s("text", { x: 90, y: 22 }, "Safe recall"),
              s("text", { x: 125, y: 295 }, "False-positive rate  FP / (FP + TN)"),
              s("text", { x: 405, y: 154, class: "muted" }, "random classifier")
            )
          )
        ),
        h("footer", { class: "cr-foot" },
          h("p", { class: "cr-warning" }, h("strong", {}, "AUC is not a safe skip setting. "), "It gives no chosen threshold or threshold-specific precision; no uncertainty interval or exact operating points are supplied."),
          h("p", { class: "cr-source" }, "Authors’ report, not independently reproduced. ", h("a", { href: "https://doi.org/10.1109/ICSE.2019.00054" }, "FastLane"), " · PDF p. 7 Figure 2; p. 8 Table V.")
        )
      ),
    };
  },
});