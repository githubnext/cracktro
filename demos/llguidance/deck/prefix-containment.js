window.CracktroDeck.slide({
  id: "prefix-containment",
  scope: true,
  build({ frame, label, wire, point, figure, ink, phase, edge, line, slot }) {
    const data = {
      id: "prefix-containment",
      chapter: "Slices",
      title: "Length 21 blocks a blanket proof",
      lead: "After the opening quote, at most 20 JSON characters or escapes (C) fit. Y contains only plain characters in C.",
      rows: [
        ["residual L", "C{0,20} · '\"'", "20 places left"],
        ["prefix closure", "P(L) = {w | ∃q : wq ∈ L}", "q may be just '\"'"],
        ["Y ⊆ C", "Y{1,10} ⊆ P(L)", "OR the short mask"],
        ["a repeated 21 times", "a²¹ ∈ Y{11,30} ∖ P(L)", "walk the next trie"]
      ],
      take: "One counterexample rules out accepting the whole band. Walk its trie to find the tokens that still fit.",
      notes: [
        "A plain run of ten letters is not itself in L because it lacks the closing quote, but appending that quote witnesses prefix membership.",
        "The 11–30 band in the flat example contains a word that exceeds the remaining budget, even though many shorter members still fit. The same counterexample rules out the Rust implementation’s inclusive 1–30 slice.",
        "That counterexample defeats the bulk proof for the regex; it does not imply that every token in the group is invalid."
      ],
      source: "docs/optimizations.md"
    };

    const x = n => 75 + 50 * n;
    const visual = figure(data,
      phase(0, label(75, 42, `L = C{0,20} · '"'`, 32, "paper", "start"),
        label(x(20), 42, "limit", 29, "cool"),
        Array.from({ length: 30 }, (_, j) => slot(x(j), 74, 50, 40, j < 20 ? "cool" : "soft", j < 20 ? .1 : 0)),
        [0, 5, 10, 15, 20, 25, 30].map(n => label(x(n), 150, String(n), 26, "soft")),
        line(`M${x(20)} 53V116M${x(20)} 164V297M${x(20)} 319V360`, "cool", 4)),
      phase(1, label(75, 213, "P(L) = {w | ∃q : wq ∈ L}", 29, "paper", "start"),
        label(815, 213, `a¹⁰ + '"' ∈ L`, 31, "cool"), edge(547, 202, 650, 0)),
      phase(2, wire("M75 254v54h500v-54", 280), label(325, 291, "Y{1,10} ⊆ P(L)", 31, "cool"),
        label(325, 372, "OR the slice mask", 29, "cool")),
      phase(3, ink("warm", wire("M580 254v54h995v-54", 540), point(x(21), 308, 9)),
        label(824, 291, "Y{11,30}", 31, "warm"),
        label(1330, 291, "a²¹ ∉ P(L)", 32, "warm"),
        ink("warm", wire("M1125 320v28l20 20h55", 820)),
        label(1220, 381, "walk this trie", 31, "warm", "start")));
    return frame(data, visual, 29, 40);
  },
});
