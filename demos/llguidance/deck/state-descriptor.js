window.CracktroDeck.slide({
  id: "state-descriptor",
  scope: true,
  build({ frame, label, wire, figure, ink }) {
    const data = {
      id: "state-descriptor",
      chapter: "Lexer",
      title: "Matching does not force emission",
      lead: "Compare three isolated StateDesc examples for ordinary greedy lexemes. Which matches can still grow?",
      rows: [
        ["Residual", "possible │ greedy_accepting", "lazy_accepting"],
        ["N · D+", "{N} │ ∅", "∅"],
        ["N · D*", "{N} │ {N}", "∅"],
        ["Comma C · {ε}", "{C} │ {C}", "{C} · forced end"]
      ],
      take: "The comma must end. The number merely can end. Both match, but only one emits immediately.",
      notes: [
        "Each example isolates one active lexeme; possible is a LexemeSet bitset containing every surviving index, including a match that cannot grow.",
        "For ordinary regexes, compute_state_desc adds nullable entries to greedy_accepting, whose MatchingLexemes representation stores one or two IDs inline.",
        "Despite its name, lazy_accepting can also carry greedy matches when all alternatives force the end of the lexeme.",
        "A nonempty immediate set marks the returned StateID so Lexer::advance can detect it without searching the vector."
      ],
      source: "parser/src/earley/regexvec.rs"
    };

    const visual = figure(data,
      ...["possible", "matches", "emits now"].map((name, i) => {
        const left = 24 + i * 492, right = 1636 - i * 40, r = 193 - i * 37;
        const x = [299, 800, 1282][i];
        return ink(i ? "cool" : "paper",
          wire(`M${left + r} ${212 - r}H${right - r}a${r} ${r} 0 0 1 0 ${2 * r}H${left + r}a${r} ${r} 0 0 1 0 ${-2 * r}Z`, i * 250),
          label(x, 140 + i * 11, name, 34, i ? "cool" : "paper"),
          label(x, 236, ["N : D+", "N : D*", "C : {ε}"][i], 50),
          label(x, 311 - i * 12, ["needs a digit", "greedy_accepting", "lazy_accepting"][i], 26, "soft"));
      }));
    return frame(data, visual, 9, 40);
  },
});
