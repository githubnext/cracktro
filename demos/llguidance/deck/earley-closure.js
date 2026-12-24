window.CracktroDeck.slide({
  id: "earley-closure",
  scope: true,
  css: `
    .ll-figure [data-lit]:not(.cr-reveal-lit) { visibility: hidden; }
    :scope[data-step="3"] .item-dot { transform: translateX(226px); }
    @keyframes cross-tail {
      from { transform: translate(0, 0); }
      50% { transform: translate(113px, -113px); }
      to { transform: translate(226px, 0); }
    }
    @media screen and (prefers-reduced-motion: no-preference) {
      html:not(.motion-off) :scope.active[data-step="3"]:not(.cr-still,.still) .item-dot {
        animation: cross-tail .7s ease-in-out paused;
      }
    }
  `,
  build({ frame, s, label, wire, point, figure, phase, ink, slot, edge, rule }) {
    const data = {
      id: "earley-closure",
      chapter: "Parser",
      title: "An empty tail exposes ']' without a scan",
      lead: "S → '[' N T ']' and T → ',' N T | ε. After scanning '[' and N, close row E₂. What moves when T spans [2,2)?",
      rows: [
        ["Scan N", "S → '[' N • T ']'  @0", "waiting for T"],
        ["Predict T", "T → • ',' N T  @2", "comma exposed"],
        ["Empty T", "T → •  @2", "span [2,2)"],
        ["Complete T", "S → '[' N T • ']'  @0", "close exposed"]
      ],
      take: "The nullable tail exposes ']' without consuming input or losing the comma branch.",
      notes: [
        "Row indices count scanned lexemes, not bytes or model tokens, and @ marks the origin of an item.",
        "Prediction starts the tail in row two, whereas advancing the waiting S item preserves its origin at zero.",
        "The empty production shows the logical inference; the implementation can advance over a known nullable symbol directly.",
        "This row describes the branch where N has ended, not an unconditional commitment at the token boundary."
      ],
      source: "parser/src/earley/parser.rs"
    };

    const visual = figure(data,
      label(88, 218, "E₂", 72, "cool"), rule(186, 54, 186, 392),
      label(317, 209, "S →", 57), label(469, 209, "'['", 57), label(612, 209, "N", 57),
      label(821, 209, "T", 57), label(1042, 209, "']'", 57),
      label(1213, 206, "@0", 46, "soft"),
      label(535, 127, "scanned", 30, "soft"), label(1213, 127, "origin", 30, "soft"),
      s("g", { class: "item-dot" }, point(708, 190, 16)),
      phase("1 2 3", wire("M708 223V291Q708 348 751 348l-16 -12m16 12l-16 12", 0),
        label(488, 363, "predict T", 38, "cool"),
        slot(871, 296, 120, 98), label(818, 361, "T →", 41),
        point(892, 345, 10), label(942, 361, "','", 41, "cool"),
        label(1067, 361, "N T", 41), label(1213, 361, "@2", 41, "soft"),
        edge(1297, 345, 1390, 150), label(1524, 357, "comma", 37, "cool")),
      phase("2 3", ink("warm", wire("M708 154C708 48 934 48 934 154m-13 -18l13 18 13 -18", 0)),
        label(821, 48, "T → • @2", 36, "warm"), label(821, 268, "[2,2)", 32, "warm")),
      phase("3", ink("soft", s("circle", { cx: 708, cy: 190, r: 14, fill: "none",
        stroke: "currentColor", "stroke-width": 3, "stroke-dasharray": "5 5" })),
        slot(980, 141, 124, 98), edge(1297, 190, 1390, 180), label(1524, 202, "close", 37, "cool")));
    return frame(data, visual, 11, 40);
  },
});
