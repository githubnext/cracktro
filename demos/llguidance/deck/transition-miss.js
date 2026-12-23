window.CracktroDeck.slide({
  id: "transition-miss",
  scope: true,
  build({ frame, label, wire, figure, ink, phase, edge }) {
    const data = {
      id: "transition-miss",
      chapter: "Lexer",
      title: "A digit miss fills a cell, not a new row",
      lead: "State q holds (N, D*). Predict the digit slot after the first '3'. Which work disappears on the next '3'?",
      rows: [
        ["Miss · '3'", "transition_inner → ∂₃D* = D*", "nonempty: retain N"],
        ["Intern", "rx_sets.insert([N, id(D*)])", "existing state q"],
        ["Publish", "state_table[i] ← q", "no new row"],
        ["Hit · '3'", "state_table[i] → q", "skip derivative loop"],
        ["Hit · DEAD", "cached empty successor", "also skip the loop"]
      ],
      take: "MISSING means uncomputed. DEAD is a computed answer, and the table can reuse it.",
      notes: [
        "For ordinary regexes, transition_inner asks DerivCache for each active derivative and uses a fuel-limited relevance check to discard empty languages.",
        "The surviving lexeme and expression IDs form a flat sequence of u32 pairs that VecHashCons interns as a state.",
        "Only a genuinely new state needs a descriptor and a fresh transition row; this self-loop needs neither.",
        "Any non-MISSING cell bypasses even the per-expression caches, including a DEAD result on a different edge."
      ],
      source: "parser/src/earley/regexvec.rs"
    };

    const visual = figure(data,
      phase(0, label(298, 397, "before · row q", 31, "soft"),
        ink("paper", wire("M35 216H560V321H35Z M353 216V321", 0)),
        label(456, 184, "','", 29, "soft"), label(456, 281, "DEAD", 36, "soft"),
        label(194, 283, "MISSING", 43, "warm"),
        ink("warm", wire("M194 215V149Q194 96 247 96H755m-16 -12l16 12 -16 12", 130)),
        label(523, 64, "first '3' · ∂₃D* = D*", 31, "warm")),
      phase(1, edge(771, 96, 1197, 0),
        label(1033, 64, "intern (N, D*) → q", 31, "cool")),
      phase(2, ink("cool", wire("M1206 96Q1260 96 1260 149V210m-12 -16l12 16 12 -16", 0),
        wire("M1101 216H1419V321H1101Z", 175)),
        ink("paper", wire("M1419 216H1626V321H1419", 175)),
        label(1260, 282, "q", 55, "cool"),
        label(1364, 397, "after · same row q", 31, "soft")),
      phase(3, edge(641, 268, 1091, 0),
        label(866, 230, "next '3' · hit", 35, "cool"),
        label(866, 321, "skip derivation", 29, "cool")),
      phase(4, label(1522, 184, "',' hit", 29, "warm"),
        label(1522, 281, "DEAD", 36, "warm"),
        ink("cool", wire("M1130 339H1597", 0))));
    return frame(data, visual, 8, 40);
  },
});
