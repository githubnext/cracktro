window.CracktroDeck.slide({
  id: "transition-miss",
  scope: true,
  css: `.ll-figure [data-lit]:not(.cr-reveal-lit) { visibility: hidden; }`,
  build({ frame, label, wire, figure, ink, phase, edge, slot }) {
    const data = {
      id: "transition-miss",
      chapter: "Lexer",
      title: "A digit miss writes q back into its own row",
      lead: "State q holds (N, D*). Follow the first '3' through the derivative cache. Which work disappears on the next '3'?",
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
      label(164, 293, "row q", 43), label(164, 347, "(N, D*)", 32, "soft"),
      slot(318, 235, 360, 124), slot(678, 235, 268, 124, "soft", .035),
      label(498, 213, "digit", 31), label(812, 213, "','", 31),
      label(812, 313, "DEAD", 45, "soft"),
      phase("0 1", label(498, 313, "MISSING", 45, "warm")),
      phase("0 1 2 3 4",
        ink("warm", wire("M357 232V154Q357 95 416 95H865l-18 -13m18 13l-18 13", 0)),
        label(593, 64, "first '3' · miss", 35, "warm"),
        label(1053, 108, "∂₃D* = D*", 42, "warm")),
      phase("1 2 3 4", edge(1216, 95, 1304, 0),
        label(1474, 74, "intern", 31, "soft"),
        label(1474, 126, "(N, D*)", 41), label(1474, 185, "existing q", 35, "cool")),
      phase("2 3 4",
        wire("M1474 210V331Q1474 402 1403 402H650Q610 402 610 365m-12 16l12 -16 12 16", 0),
        label(1210, 379, "write q", 31, "cool"), label(498, 318, "q", 70, "cool")),
      phase("3 4", label(151, 124, "next '3'", 35, "cool"),
        wire("M32 160H215Q290 160 290 228Q290 297 358 297H444l-16 -12m16 12l-16 12", 0)),
      phase("4", edge(959, 297, 1055, 0, "soft"),
        label(1231, 285, "',' hit", 32, "soft"), label(1231, 329, "no loop", 30, "soft")));
    return frame(data, visual, 8, 40);
  },
});
