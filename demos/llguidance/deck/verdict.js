window.CracktroDeck.slide({
  id: "verdict",
  scope: true,
  build({ frame, s, label, wire, point, ring, figure }) {
    const data = {
      id: "verdict",
      chapter: "Verdict",
      title: "A valid token can have a zero bit",
      lead: "After '[12', the extra zero kills ']0'. After '[[x', both closes in ']]' are legal, yet default forcing omits their combined ID.",
      rows: [
        ["[12", "└─ ]●", "bit 1  ·  [12]"],
        ["", "   └─ 0●", "bit 0  ·  [12]0"],
        ["", "      ↑", "first dead edge"]
      ],
      take: "At '[[x', ID 261 validates in both modes. Its bit is 1 with no_forcing and 0 by default.",
      notes: [
        "The list ends at the bracket. No suffix can repair the extra zero, and that dead edge cannot invalidate the shorter token.",
        "In the nested example the bytes are mandatory. Only the split changes: the default encoder path starts with a single bracket, ID 93.",
        "When a bit is missing, ask two questions. Do the token’s bytes leave a completion? Does the sampling policy offer that ID?"
      ],
      source: "parser/src/tokenparser.rs"
    };

    const endpoint = (y, bit, text, color) => s("g", { color: `var(--${color})`, tabindex: 0 },
      point(1020, y, 14), label(1070, y + 21, text, 68, "paper", "start"),
      label(1400, y + 10, "BIT", 30, color), ring(1530, y, 81), label(1530, y + 43, bit, 121, color));
    const visual = figure(data,
      label(15, 161, "PREFIX", 27, "soft", "start"), label(12, 253, data.rows[0][0], 97, "paper", "start"),
      s("g", { color: "var(--cool)" },
        wire("M237 211H443 M577 211H630L736 103H1020"), ring(510, 211, 67),
        label(510, 238, "]", 86), label(852, 74, "stop here", 33, "cool")),
      s("g", { color: "var(--warm)" }, wire("M630 211L736 319H773 M887 319H1020", 690), ring(830, 319, 57)),
      label(830, 342, "0", 73), label(830, 414, data.rows[2][2], 26, "warm"),
      endpoint(103, "1", "[12]", "cool"), endpoint(319, "0", "[12]0", "warm"));
    return frame(data, visual, 40, 40);
  },
});
