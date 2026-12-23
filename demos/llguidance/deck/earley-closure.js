window.CracktroDeck.slide({
  id: "earley-closure",
  scope: true,
  build({ frame, label, wire, point, ring, figure, phase }) {
    const data = {
      id: "earley-closure",
      chapter: "Parser",
      title: "Nullable T exposes both ',' and ']'",
      lead: "Write S → '[' N T ']' and T → ',' N T | ε. Close Earley row E₂ after scanning '[' and N.",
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
      phase(0, label(245, 154, "E₂ · scan N", 32, "cool"),
        label(245, 224, "S → '[' N • T ']' @0", 35),
        label(245, 284, "waiting for T", 28, "soft"),
        wire("M488 212H560", 0), point(560, 212, 8)),
      phase(1, wire("M560 212Q560 94 680 94H743", 160),
        label(969, 45, "predict T", 28, "soft"),
        label(969, 107, "T → • ',' N T @2", 36),
        wire("M1190 94H1459l-17 -12M1459 94l-17 12", 400)),
      phase(2, wire("M560 212Q560 321 651 321", 240),
        label(788, 275, "empty T", 28, "soft"),
        label(788, 334, "T → • @2", 35),
        label(788, 391, "span [2,2)", 28, "cool")),
      phase(3, wire("M906 321H994l-15 -10M994 321l-15 10", 450),
        label(1223, 275, "complete T", 28, "soft"),
        label(1223, 333, "S → '[' N T • ']' @0", 32),
        wire("M1435 321H1480l-13 -9M1480 321l-13 9", 690)),
      ring(1564, 94, 62), label(1564, 109, "','", 48, "cool"),
      ring(1564, 321, 62), label(1564, 336, "']'", 48, "cool"));
    return frame(data, visual, 11, 40);
  },
});
