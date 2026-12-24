window.CracktroDeck.slide({
  id: "nullable-number",
  scope: true,
  build({ frame, s, label, wire, figure, ink }) {
    const data = {
      id: "nullable-number",
      chapter: "Lexer",
      title: "At '[12' only the number can stop",
      lead: "Let D = [0-9] and N = D+. Predict what another digit, a comma or a closing bracket would do.",
      rows: [
        ["Number bytes", "Residual of N", "live / nullable"],
        ["ε", "D+", "yes / no"],
        ["'12'", "D*", "yes / yes"],
        ["'123'", "D*", "yes / yes"],
        ["'12,'", "∅", "no / no"]
      ],
      take: "A comma kills the number derivative, not the list. The parser can scan 12 and start the next lexeme.",
      notes: [
        "Here nullable refers to the current derivative, not to the original nonempty number language.",
        "The residual D* contains both the empty word and nonempty digit strings, so acceptance does not force a cut.",
        "A comma kills the number derivative but can begin the next lexeme because the preceding residual accepted.",
        "The whole list therefore remains viable after '[12,' even though the number alone cannot consume that comma."
      ],
      source: "docs/optimizations.md"
    };

    const visual = figure(data,
      ink("warm", wire("M870 41H67V328H870", 0)),
      label(204, 229, "[", 142),
      ink("cool", wire("M330 80H783V288H330Z", 150)),
      label(555, 207, "12", 131), label(555, 263, "N · ε ∈ D*", 32, "cool"),
      ink("warm", wire("M870 41H935V92 M870 328H935V277", 290)),
      s("text", { x: 925, y: 229, "font-size": 142, "text-anchor": "middle",
        fill: "none", stroke: "var(--warm)", "stroke-width": 3, "stroke-dasharray": "9 8" }, "]"),
      label(507, 391, "list open · ε ∉ Q('[12')", 36, "warm"),
      label(1325, 61, "one more byte", 30, "soft"),
      label(1325, 145, "'3'  →  N still D*", 36),
      label(1325, 234, "','  →  N dead, list live", 32),
      label(1325, 321, "']'  →  list complete", 34, "cool"));
    return frame(data, visual, 6, 40);
  },
});
