window.CracktroDeck.slide({
  id: "precision-tradeoff",
  scope: true,
  css: `
    .pt-slide { display:grid; grid-template-rows:auto 1fr auto; gap:26px; padding:62px 100px 52px; color:var(--threshold-ink); }
    .pt-kicker { margin:0 0 10px; color:var(--threshold-caution); font:700 20px/1.2 var(--sans); letter-spacing:.09em; text-transform:uppercase; }
    .pt-slide h1 { margin:0; font:700 59px/1.08 var(--display); }
    .pt-sub { margin:12px 0 0; color:var(--threshold-muted); font:500 23px/1.3 var(--sans); }
    .pt-main { display:grid; grid-template-columns:1.15fr .85fr; gap:72px; align-items:center; min-height:0; }
    .pt-figure { margin:0; min-width:0; }
    .pt-figure figcaption { font:700 23px/1.3 var(--sans); }
    .pt-tag { margin:5px 0 0; color:var(--threshold-caution); font:700 19px/1.25 var(--sans); }
    .pt-svg { display:block; width:100%; height:315px; overflow:visible; }
    .pt-axis { fill:none; stroke:var(--threshold-ink); stroke-width:3; }
    .pt-curve { fill:none; stroke:var(--threshold-signal); stroke-width:6; stroke-linecap:round; }
    .pt-svg text { fill:var(--threshold-ink); font:600 20px var(--sans); }
    .pt-reading { margin:0; color:var(--threshold-muted); font:500 21px/1.3 var(--sans); }
    .pt-results { border-left:4px solid var(--threshold-caution); padding-left:28px; }
    .pt-results h2 { margin:0 0 18px; font:700 25px/1.2 var(--sans); }
    .pt-result { margin:0 0 20px; font:500 23px/1.35 var(--sans); }
    .pt-result strong { color:var(--threshold-signal); font:700 35px/1.1 var(--display); }
    .pt-small { margin:0; color:var(--threshold-muted); font:500 19px/1.35 var(--sans); }
    .pt-foot { display:grid; grid-template-columns:1.3fr 1fr; gap:35px; border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent); padding-top:17px; }
    .pt-foot p { margin:0; font:500 20px/1.35 var(--sans); }
    .pt-source { color:var(--threshold-muted); }
    .pt-source a { color:inherit; }
  `,
  build({ h, s }) {
    const reducedMotion = window.CracktroDeck.reducedMotion();
    const curve = s("path", {
      class: "pt-curve cr-motion",
      d: "M105 78 C265 90 470 135 625 225",
      pathLength: 1,
      strokeDasharray: 1,
      strokeDashoffset: 0,
      "data-cr-chart-mark": "",
    });
    const curveReveal = new Animation(
      new KeyframeEffect(curve, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 850,
        easing: "ease-out",
        fill: "both",
      }),
      document.timeline,
    );
    curveReveal.pause();
    return {
      group: "fastlane",
      notes: "What: Figure 3 qualitatively trades safe precision against test-time saved; its curve here is schematic, not digitized.\nWhy: For CommRisk, the page 7 prose reports 8.7% test-time saved and 89.7% pass precision at commit level. Table VIII reports 8.63% saved. The figures differ; do not add them.\nWhen: After AUC, distinguish aggregate ranking from a threshold tradeoff without treating the reported values as a safe policy.",
      graph: {
        signals: { reveal: reducedMotion ? 0 : 850 },
        render({ values }) {
          curveReveal.currentTime = (reducedMotion ? 1 : values["--reveal"]) * 850;
        },
      },
      el: h("section", { class: "slide pt-slide" },
        h("header", {},
          h("p", { class: "pt-kicker" }, "FastLane · threshold tradeoff"),
          h("h1", {}, "Saving more test time trades against precision"),
          h("p", { class: "pt-sub" }, "AUC summarizes ranking; a threshold poses a separate tradeoff.")
        ),
        h("div", { class: "pt-main" },
          h("figure", { class: "pt-figure" },
            h("figcaption", {}, "CommRisk · after Figure 3"),
            h("p", { class: "pt-tag" }, "Schematic / not digitized / not to scale"),
            s("svg", { class: "pt-svg", viewBox: "0 0 700 330", role: "img", "aria-label": "Qualitative schematic of safe precision falling as percent test-time saved increases. No numeric ticks, data points, thresholds, or intervals are shown.", "data-cr-chart": "" },
              s("path", { class: "pt-axis", d: "M80 48 V255 H660" }),
              curve,
              s("text", { x: 85, y: 29 }, "Safe precision"),
              s("text", { x: 245, y: 300 }, "Percent test-time saved")
            ),
            h("p", { class: "pt-reading" }, "More saved test time ↔ lower safe precision, qualitatively.")
          ),
          h("section", { class: "pt-results", "aria-label": "Author-reported results" },
            h("h2", {}, "Authors’ CommRisk results"),
            h("p", { class: "pt-result" }, h("strong", {}, "8.7%"), " test-time saved and ", h("strong", {}, "89.7%"), " pass/safe precision ", h("b", {}, "at commit level"), " · prose, p. 7"),
            h("p", { class: "pt-result" }, h("strong", {}, "8.63%"), " test-time saved · CommRisk alone, Table VIII, p. 9"),
            h("p", { class: "pt-small" }, "The prose and Table VIII differ. Do not add the two savings figures.")
          )
        ),
        h("footer", { class: "pt-foot" },
          h("p", {}, h("b", {}, "No safe policy follows automatically. "), "The figure provides no uncertainty interval or labeled operating point; test-time saved is not deployment wall-clock."),
          h("p", { class: "pt-source" }, "Approximate figure reading; authors’ results not independently reproduced. ", h("a", { href: "https://doi.org/10.1109/ICSE.2019.00054" }, "FastLane"), " · PDF p. 7 Figure 3 and prose; p. 9 Table VIII.")
        )
      ),
    };
  },
});