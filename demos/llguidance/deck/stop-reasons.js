window.CracktroDeck.slide({
  id: "stop-reasons",
  scope: true,
  build({ frame, s, label, wire, point, figure, ink, run }) {
    const data = {
      id: "stop-reasons",
      chapter: "Runtime",
      title: "A viable prefix is not a return value",
      lead: "The parser still allows a closing bracket. Does the caller have a list if the token budget runs out before it arrives?",
      rows: [
        ["completed list", "[12]  +  accepted EOS", "EndOfSentence"],
        ["token cap", "[12  +  no budget left", "MaxTokensTotal"],
        ["complexity limit", "parser cannot finish the step", "ParserTooComplex"],
        ["cancellation", "caller interrupts generation", "Cancelled"]
      ],
      take: "Check completion before returning a value. Preserve the stop reason when a limit or cancellation interrupts the parse.",
      notes: [
        "The grammar allows the prefix [12 because it has continuations, not because it is already a complete list.",
        "The token parser reports operational stops separately from normal completion, including cancellation and exhaustion of the total token allowance.",
        "An integration should preserve those reasons rather than treating a truncated buffer as a successful structured result."
      ],
      source: "parser/src/tokenparser.rs"
    };

    const visual = figure(data,
      label(140, 163, "prefix", 30, "soft"), label(140, 253, "[12", 88),
      point(325, 219, 10), wire("M252 219H325Q366 219 399 165L446 90H576l-13-10m13 10-13 10", 0),
      label(725, 130, "[12", 126), wire("M856 32H898V158H856", 300),
      wire("M862 38H892V152H862", 330),
      label(1014, 108, "+ EOS", 44, "cool"), run(1117, 1252, 95, 620),
      label(1443, 81, "return [12]", 45, "cool"), label(1443, 134, "EndOfSentence", 29, "soft"),
      ink("warm", wire("M325 219Q362 219 401 260L453 310H575l-13-10m13 10-13 10", 100)),
      label(725, 349, "[12", 126, "warm"),
      s("path", { d:"M856 251H898V377H856", fill:"none", stroke:"var(--warm)", "stroke-width":4, "stroke-dasharray":"8 10" }),
      label(730, 412, "no value", 28, "warm"),
      ink("warm", wire("M930 310H974Q1015 310 1053 270L1098 232H1170M974 310H1170M974 310Q1015 310 1053 350L1098 388H1170", 510)),
      ["MaxTokensTotal", "ParserTooComplex", "Cancelled"].map((reason,i) =>
        [ink("warm", point(1170,232+78*i,7)), label(1200, 242+78*i, reason, 31, "warm", "start")]));
    return frame(data, visual, 39, 40);
  },
});
