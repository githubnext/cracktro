window.CracktroDeck.slide({
  id: "contextual-lexer",
  scope: true,
  build({ frame, label, wire, point, figure, ink, phase }) {
    const data = {
      id: "contextual-lexer",
      chapter: "Parser",
      title: "A comma blocks ']' until another N scans",
      lead: "Each set gives the fresh lexer entries after closure. At E₂, take the comma branch. When can the list close again?",
      rows: [
        ["E₀ · start", "S → • '[' N T ']'", "{'['}"],
        ["E₁ · after '['", "S → '[' • N T ']'", "{N}"],
        ["E₂ · after N", "T → • ',' N T  or  S → … • ']'", "{',', ']'}"],
        ["E₃ · after ','", "T → ',' • N T", "{N}"],
        ["E₄ · after N", "T → ',' N • T", "{',', ']'}"]
      ],
      take: "E₃ requires a number. Once it scans, E₄ offers the same two exits as E₂: comma or close.",
      notes: [
        "Follow the scans across the top. E₀ requires an opening bracket, then E₁ requires a number.",
        "At E₂ the bracket track begins. Both a comma and a close can start here. Predict what happens if we scan the comma.",
        "The gap at E₃ marks the missing close. Only N can start, so a closing bracket would fail.",
        "After another number scans, the nullable tail restores the close at E₄. These sets describe fresh lexer entries, not digits extending an active number."
      ],
      source: "parser/src/earley/parser.rs"
    };

    const visual = figure(data,
      phase(0, label(85, 92, "E₀", 46), label(85, 157, "start", 29, "soft"),
        label(85, 233, "{'['}", 35, "cool")),
      phase(1, wire("M142 78H347l-15 -10m15 10l-15 10", 0), label(244, 51, "'['", 32),
        label(407, 92, "E₁", 46), label(407, 157, "after '['", 29, "soft"),
        label(407, 233, "{N}", 35, "cool")),
      phase(2, wire("M468 78H666l-15 -10m15 10l-15 10", 0), label(567, 51, "N", 32),
        label(730, 92, "E₂", 46), label(730, 157, "after N", 29, "soft"),
        label(730, 233, "{',', ']'}", 35, "cool"),
        wire("M591 305H946V332M591 317H934V332", 220), point(730, 311, 12)),
      phase(3, wire("M791 78H1055l-15 -10m15 10l-15 10", 0), label(923, 51, "','", 32),
        label(1120, 92, "E₃", 46), label(1120, 157, "after ','", 29, "soft"),
        label(1120, 233, "{N}", 35, "warm")),
      label(18, 322, "Can ']' start here?", 36, "paper", "start"),
      ink("warm", label(1120, 325, "']'", 46, "warm"),
        wire("M1072 344L1168 277", 240), label(1120, 398, "blocked", 33, "warm")),
      label(730, 398, "yes", 33, "cool"),
      phase(4, wire("M1182 78H1445l-15 -10m15 10l-15 10", 0), label(1313, 51, "N", 32),
        label(1507, 92, "E₄", 46), label(1507, 157, "after N", 29, "soft"),
        label(1507, 233, "{',', ']'}", 35, "cool"),
        wire("M1294 332V305H1644M1306 332V317H1644", 220), point(1507, 311, 12),
        label(1507, 398, "restored", 33, "cool")));
    return frame(data, visual, 12, 40);
  },
});
