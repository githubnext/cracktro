window.CracktroDeck.slide({
  id: "four-byte-token",
  scope: true,
  build({ frame, s, label, wire, point, figure, rule }) {
    const data = {
      id: "four-byte-token",
      chapter: "Trace",
      title: "Only delimiters advance the chart here",
      lead: "Start at '[12' in E₁ with number residual D*. Each phase consumes one byte of the candidate '3,4]'.",
      rows: [
        ["1 · '3'", "D* → D*", "E₁ · N now '123'"],
        ["2 · ','", "end N → E₂ → scan ','", "E₃ · expect N"],
        ["3 · '4'", "D+ → D*", "E₃ · N now '4'"],
        ["4 · ']'", "end N → E₄ → scan ']'", "E₅ · S complete"]
      ],
      take: "Four bytes finish two numbers and scan two delimiters. The suffix witness is ε.",
      notes: [
        "The first digit extends the pending number without advancing the Earley row.",
        "Each delimiter ends a nullable number match and is itself consumed under the next row's lexical context, exactly once.",
        "These are logical scan steps, independent of whether an implementation delays reporting a terminal until lookahead.",
        "The candidate ends at '[123,4]', so the next decision can admit EOS."
      ],
      source: "docs/optimizations.md"
    };

    const visual = figure(data,
      ["E₁", "E₂", "E₃", "E₄", "E₅"].map((row, i) => {
        const y = 356 - i * 60;
        return s("g", {}, label(44, y + 11, row, 31, "soft"), rule(108, y, 1636, y));
      }),
      ["'3'", "','", "'4'", "']'"].map((byte, i) => {
        const x = 326 + 342 * i;
        return s("g", {}, label(x, 47, byte, 42, "cool"), rule(x, 63, x, i < 1 ? 334 : i < 3 ? 214 : 94));
      }),
      wire("M110 356H326", 0), point(326, 356, 9),
      wire("M326 356H668V236", 225), point(668, 296, 7), point(668, 236, 9),
      wire("M668 236H1010", 475), point(1010, 236, 9),
      wire("M1010 236H1352V116H1628", 700), point(1352, 176, 7), point(1352, 116, 9),
      label(326, 405, "123 · D* → D*", 28), label(694, 283, "end N", 26, "soft", "start"),
      label(694, 224, "expect N", 26, "cool", "start"), label(1086, 283, "4 · D+ → D*", 28),
      label(1378, 164, "end N", 26, "soft", "start"), label(1497, 102, "S complete", 30, "cool"));
    return frame(data, visual, 13, 40);
  },
});
