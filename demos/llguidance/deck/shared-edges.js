window.CracktroDeck.slide({
  id: "shared-edges",
  scope: true,
  build({ frame, s, label, wire, point, ring, figure }) {
    const data = {
      id: "shared-edges",
      chapter: "Trie",
      title: "Six candidates share three first bytes",
      lead: "Start at [12. A dot marks a token endpoint. The walk can keep going past a dot.",
      rows: [
        ["[12", "├─ 3● ─ , ─ 4 ─ ]●", "allow 3 and 3,4]"],
        ["", "├─ , ┬─ 4●", "allow ,4"],
        ["", "│    └─ ]●", "reject ,]"],
        ["", "└─ ]● ─ 0●", "allow ]  ·  reject ]0"]
      ],
      take: "The edge for 3 does double duty: it sets one bit and starts the path to another.",
      notes: [
        "The root stands for the recognizer state after the committed prefix [12, not for an empty input to the grammar.",
        "A comma is a viable transition even though our six-token vocabulary has no token consisting of just that comma.",
        "At the closing bracket we have the opposite situation: the token is legal, but no extra digit can follow the completed list."
      ],
      source: "docs/toktrie.md"
    };

    const byte = (x, y, value, token, reject = false) => {
      const color = reject ? "warm" : "cool";
      return s("g", { color: `var(--${color})`, tabindex: 0 },
        ring(x, y, 37), label(x, y + 14, value, 46),
        token ? [point(x + 26, y - 26, 9),
          label(x + 55, y - 12, `${reject ? "reject" : "allow"} '${token}'`, 26, color, "start")] : null);
    };
    const visual = figure(data,
      label(15, 183, "PREFIX", 23, "soft", "start"), label(15, 249, data.rows[0][0], 66, "paper", "start"),
      wire("M155 211H220L310 60H393 M220 211H393 M220 211L310 362H393"),
      wire("M467 60H718", 410), wire("M792 60H1048", 820), wire("M1122 60H1328", 1230),
      wire("M467 211H635L745 152H968 M635 211L745 270H968 M467 362H968", 410),
      byte(430, 60, "3", "3"), byte(755, 60, ","), byte(1085, 60, "4"), byte(1365, 60, "]", "3,4]"),
      byte(430, 211, ","), byte(1005, 152, "4", ",4"), byte(1005, 270, "]", ",]", true),
      byte(430, 362, "]", "]"), byte(1005, 362, "0", "]0", true));
    return frame(data, visual, 24, 40);
  },
});
