window.CracktroDeck.slide({
  id: "comma-overread",
  scope: true,
  build({ frame, label, wire, figure, ink, phase, edge, bracket, state }) {
    const data = {
      id: "comma-overread",
      chapter: "Lexer",
      title: "One comma ends N and starts its own scan",
      lead: "Lexer::advance tries ',' against N and reaches DEAD. The previous state q matched '12', so it can hand off.",
      rows: [
        ["After '2'", "LexerResult::State(q, '2')", "N still open"],
        ["Read ','", "LexerResult::Lexeme(pre)", "idx = GreedyAccepting(q)"],
        ["PreLexeme", "byte = Some(',')", "byte_next_row = true"],
        ["Scan N = '12'", "transition_start_state on ','", "comma → ForcedEOI"],
        ["Scan comma", "byte_next_row = false", "expect another N"]
      ],
      take: "One input byte triggers two scans. It ends the number by failing, then belongs only to the comma.",
      notes: [
        "On a dead transition, advance first checks that the byte can start some lexeme globally and that the previous state has a greedy match; otherwise it returns Error.",
        "The parser excludes the carried byte from N, scans the number and tests the comma against the new row's contextual start state, which can still reject it.",
        "Here check_for_single_byte_lexeme sees ForcedEOI and creates a second PreLexeme with the same byte but byte_next_row false.",
        "The recursive scan folds the two lexer stack entries into one, so rolling back one input byte also undoes both scans."
      ],
      source: "parser/src/earley/lexer.rs"
    };

    const visual = figure(data,
      phase(0, label(25, 132, "row N", 31, "soft", "start"),
        label(25, 340, "next row", 31, "soft", "start"),
        label(347, 136, "1  2", 61), bracket(210, 151, 484, 27, "cool", 0),
        label(347, 225, "q matches 12", 28, "cool")),
      phase(1, state(601, 115, 50, ",", false, "paper", 60),
        edge(661, 115, 967, 0, "warm"), label(814, 81, "fails on N", 30, "warm"),
        label(1058, 129, "DEAD", 40, "warm"),
        label(1390, 128, "GreedyAccepting(q)", 31)),
      phase(2, ink("cool", wire("M601 165V329m-12 -16l12 16 12 -16", 0)),
        label(638, 220, "byte_next_row = true", 29, "cool", "start")),
      phase(3, label(356, 340, "scan N = 12", 31), edge(612, 329, 998, 100),
        label(805, 300, "retry comma", 29, "cool"),
        label(1110, 341, "ForcedEOI", 32, "cool")),
      phase(4, edge(1210, 329, 1380, 0), label(1295, 296, "scan C", 28),
        label(1510, 341, "expect N", 35, "cool"),
        label(1295, 400, "byte_next_row = false", 27, "soft")));
    return frame(data, visual, 10, 40);
  },
});
