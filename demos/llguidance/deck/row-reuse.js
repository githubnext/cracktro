window.CracktroDeck.slide({
  id: "row-reuse",
  scope: true,
  build({ frame, s, label, wire, figure, phase, line, point }) {
    const data = {
      id: "row-reuse",
      chapter: "Earley",
      title: "123 and 12 can share one speculative row",
      lead: "Start at '[12'. Try '3,4]', rewind, then try ',4'. In both trials the comma ends a number with lexeme ID N.",
      rows: [
        ["1 · trial A", "123 → scan N", "build row r + 1"],
        ["2 · rewind", "active row → r", "retain row r + 1"],
        ["3 · trial B", "12 → scan N", "check the retained row"],
        ["4 · reuse", "valid slot and same ID", "advance to r + 1"]
      ],
      take: "Speculative scans compare lexeme IDs, not digit strings. An invalid slot or a different ID requires a fresh scan.",
      notes: [
        "Here r denotes the chart row after the opening bracket, while the lexer holds the digits of the unfinished number.",
        "On the second branch the parser can reuse the next row only if it is still in the valid range and the scanned lexeme index agrees.",
        "This shortcut applies to speculative scans, not definitive consumption of a sampled token; it is not a global cache keyed by terminal name."
      ],
      source: "parser/src/earley/parser.rs"
    };

    const visual = figure(data, s("g", { class: "ll-row-rail" },
      s("style", {}, `
        @media screen {
          .ll:is([data-step="1"],[data-step="2"]):not(.cr-still,.still) .ll-row-cursor {
            transform: translateX(-1140px);
          }
          .ll[data-step="0"]:not(.cr-still,.still) .ll-row-rail [data-lit="1"],
          .ll:is([data-step="0"],[data-step="1"]):not(.cr-still,.still) .ll-row-rail [data-lit="2"],
          .ll:not(.cr-still,.still) .ll-row-rail [data-lit="3"]:not(.cr-reveal-lit) {
            opacity: 0;
          }
        }
        @media screen and (prefers-reduced-motion: no-preference) {
          html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-row-cursor { transition: transform .8s ease-in-out; }
        }`),
      phase(0, wire("M310 210C480 210 420 55 595 55H665 M844 55H915C1090 55 1030 210 1200 210"),
        label(755, 79, "123", 72, "cool"),
        label(755, 126, "1 · build", 30)),
      phase(1, label(755, 199, "2 · rewind", 31, "warm"),
        line("M1060 218H450m20 -13l-20 13 20 13", "warm", 4)),
      phase(2, wire("M310 210C480 210 420 365 595 365H665 M844 365H915C1090 365 1030 210 1200 210"),
        label(755, 389, "12", 72, "cool"),
        label(755, 311, "3 · check", 30)),
      point(310, 210, 10), point(1200, 210, 10),
      line("M1200 210H1264m-20 -14l20 14 -20 14", "cool", 6),
      s("circle", { cx: 220, cy: 210, r: 90, fill: "white", stroke: "var(--paper)", "stroke-width": 4 }),
      label(220, 233, "r", 75),
      label(220, 355, "after [", 34, "soft"),
      s("circle", { cx: 1360, cy: 210, r: 90, fill: "var(--cool)" }),
      label(1360, 242, "N", 96, "white"),
      label(1360, 355, "retained r + 1", 34, "cool"),
      phase(3, s("circle", { cx: 1360, cy: 210, r: 100, fill: "none", stroke: "var(--cool)", "stroke-width": 4 }),
        label(1360, 402, "4 · reuse", 32, "cool")),
      s("g", { class: "ll-row-cursor" },
        label(1360, 42, "active row", 32, "warm"),
        s("path", { d: "M1327 57H1393L1360 99Z", fill: "var(--warm)" }))));
    return frame(data, visual, 27, 40);
  },
});
