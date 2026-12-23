window.CracktroDeck.slide({
  id: "row-reuse",
  scope: true,
  build({ frame, s, label, wire, figure, phase, edge, line, slot }) {
    const data = {
      id: "row-reuse",
      chapter: "Earley",
      title: "Rewind leaves a reusable N row behind",
      lead: "From '[12', try '3,4]' and then ',4'. Watch the active row move back while the chart retains the first scan.",
      rows: [
        ["trial A", "123  →  scan N", "build row r + 1"],
        ["rewind", "active row  →  r", "retain valid suffix"],
        ["trial B", "12   →  scan N", "reuse row r + 1"],
        ["cache miss", "invalid slot or different ID", "scan afresh"]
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
          .ll:not(.cr-still,.still) .ll-row-rail:has(:is([data-lit="1"],[data-lit="2"]).cr-reveal-lit) .ll-row-cursor {
            transform: translateX(-360px);
          }
          .ll:not(.cr-still,.still) .ll-row-rail:has(.cr-reveal-lit) [data-lit="3"]:not(.cr-reveal-lit) {
            visibility: hidden;
          }
        }
        @media screen and (prefers-reduced-motion: no-preference) {
          html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-row-cursor { --cr-tween: transform .55s ease-in-out; }
        }`),
      phase(0, label(1260, 44, "1   123,  builds N", 34, "cool"),
        wire("M1180 65H1100Q1010 65 1010 93", 0)),
      phase(1, label(400, 44, "2   rewind to [12", 34),
        wire("M978 77H650m18 -13l-18 13 18 13", 0)),
      line("M470 157H1190", "soft", 2),
      s("g", { class: "ll-row-cursor" },
        label(1010, 133, "active row", 29, "cool"),
        s("path", { d: "M981 142H1039L1010 179Z", fill: "var(--cool)" })),
      ["start", "r", "r + 1", "…"].map((name, i) => {
        const x = 290 + i * 360;
        const color = i === 2 ? "cool" : "soft";
        return s("g", {}, slot(x - 180, 186, 360, 108, color, i === 2 ? .12 : .025),
          label(x, 226, name, 31, color),
          label(x, 274, ["ε", "scan [", "ID = N", ""][i], 37, i === 2 ? "cool" : "paper"));
      }),
      phase(2, label(438, 350, "3   12,  scans N", 34),
        label(438, 399, "Build again or reuse?", 28, "soft"),
        edge(675, 349, 812, 0)),
      phase(3, wire("M834 349H980Q1010 349 1010 319V302m-13 17l13 -17 13 17", 0),
        label(1320, 350, "4   reuse r + 1", 35, "cool"),
        label(1320, 399, "valid slot · same ID", 28, "cool"))));
    return frame(data, visual, 27, 40);
  },
});
