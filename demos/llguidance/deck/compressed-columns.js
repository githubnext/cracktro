window.CracktroDeck.slide({
  id: "compressed-columns",
  scope: true,
  build({ frame, label, wire, point, figure, ink }) {
    const data = {
      id: "compressed-columns",
      chapter: "Lexer",
      title: "Equivalent bytes share one allocated column",
      lead: "RegexVec allocates a full row in Vec<StateID> for each new live state. Here no regex distinguishes the digits.",
      rows: [
        ["Regex roots", "AlphabetInfo::from_exprset", "A = alpha.len()"],
        ["New live state q", "append A × StateID::MISSING", "one contiguous row"],
        ["Byte b", "i = alpha.map_state(q, b)", "row q · class of b"],
        ["Table read", "state_table[i]", "MISSING or target ID"]
      ],
      take: "Compression narrows each row. Laziness postpones computing its targets, not allocating its cells.",
      notes: [
        "Alphabet classes come from the expression set, not just the alternatives active in the current row.",
        "If no expression distinguishes two digits, they share a column even though the input still contains their original byte values.",
        "The table holds successor IDs; a parallel state_descs vector holds per-state metadata rather than duplicating it in every cell.",
        "The reserved DEAD and MISSING rows are initialized to lead to DEAD, unlike a newly discovered live row."
      ],
      source: "parser/src/earley/regexvec.rs"
    };

    const visual = figure(data,
      label(24, 63, "input byte", 30, "soft", "start"),
      ...Array.from("0123456789", (digit, i) => ink("cool",
        label(290 + i * 120, 65, digit, 47),
        wire(`M${290 + i * 120} 88L830 194`, 45 * i))),
      ink("cool", point(830, 194, 7), wire("M830 194V235m-12 -14l12 14 12 -14", 450)),
      label(1135, 204, "one digit class", 30, "cool"),
      label(24, 296, "row q", 34, "paper", "start"),
      ink("soft", wire("M205 241H1455V332H205Z M455 241V332 M1205 241V332", 0)),
      ink("cool", wire("M705 241H955V332H705Z", 530)),
      ...[330,580,830,1080,1330].map((x, i) => label(x, 299, "MISSING", 35, i === 2 ? "cool" : "paper")),
      label(1550, 299, "…", 46, "soft"),
      label(830, 395, "i = alpha.map_state(q, b)   →   state_table[i]", 30, "cool"));
    return frame(data, visual, 7, 40);
  },
});
