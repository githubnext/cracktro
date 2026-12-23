window.CracktroDeck.slide({
  id: "indexed-derivatives",
  scope: true,
  css: `.ll-figure [data-lit]:not(.cr-reveal-lit) { visibility: hidden; }`,
  build({ frame, label, wire, figure, ink, phase, edge, state }) {
    const data = {
      id: "indexed-derivatives",
      chapter: "Lexer",
      title: "Equal residuals call for different scans",
      lead: "After N, try each punctuation byte separately. Can Earley recover the terminal from the derivative of the union?",
      rows: [
        ["After N", "R = {',', ']'}", "try either byte"],
        ["Union", "∂',' R = ∂']' R = {ε}", "terminal unknown"],
        ["Read ','", "∂',' {','} = {ε}; ∂',' {']'} = ∅", "scan C, expect N"],
        ["Read ']'", "∂']' {']'} = {ε}; ∂']' {','} = ∅", "scan Z, list complete"]
      ],
      take: "Derive each (i,R) to (i,∂cR). Drop empty languages, but keep the tag on {ε}.",
      notes: [
        "Each regex denotes a language, and its derivative by c contains the suffixes that remain after consuming c.",
        "The two punctuation alternatives here are the fresh lexer state after the parser scans a number.",
        "An untagged union would leave the same accepting residual after either punctuation mark, although their parser transitions differ.",
        "LLGuidance caches transitions between indexed states and constructs missing transitions lazily."
      ],
      source: "docs/optimizations.md"
    };

    const visual = figure(data,
      label(210, 228, "{',', ']'}", 48),
      label(210, 284, "after N", 30, "soft"),
      ink("paper", wire("M385 212C451 212 426 112 500 112M385 212C451 212 426 312 500 312", 0)),
      label(571, 129, "','", 52), label(571, 329, "']'", 52),
      phase("0", label(992, 235, "∂c R = ?", 64, "soft")),
      phase("1 2 3",
        ink("soft", wire("M641 112C737 112 714 192 804 192M641 312C737 312 714 232 804 232", 0)),
        state(913, 212, 105, "{ε}", true, "paper", 54)),
      phase("1", edge(1040, 212, 1180, 180, "warm"), label(1394, 230, "scan ?", 56, "warm")),
      phase("2 3", state(210, 61, 45, "C"), edge(267, 61, 1145, 0),
        label(917, 46, "Z → ∅", 29, "warm"),
        label(1388, 74, "scan C · {ε}", 42, "cool"), label(1388, 130, "expect N", 33)),
      phase("3", state(210, 363, 45, "Z"), edge(267, 363, 1145, 0),
        label(917, 408, "C → ∅", 29, "warm"),
        label(1388, 376, "scan Z · {ε}", 42, "cool"), label(1388, 315, "list complete", 33)));
    return frame(data, visual, 4, 40);
  },
});
