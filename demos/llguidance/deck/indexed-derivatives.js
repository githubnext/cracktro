window.CracktroDeck.slide({
  id: "indexed-derivatives",
  scope: true,
  build({ frame, label, wire, figure, ink, phase, edge, state }) {
    const data = {
      id: "indexed-derivatives",
      chapter: "Lexer",
      title: "The tag tells Earley which punctuation matched",
      lead: "For each possible byte c, derive every (i,R) to (i,∂cR). Hide the tags: can you tell which scan follows?",
      rows: [
        ["After a number", "{(C,','), (Z,']')}", "C comma · Z close"],
        ["Read ','", "∂',' {','} = {ε}", "C survives"],
        ["Same byte", "∂',' {']'} = ∅", "Z drops out"],
        ["New state", "{(C,{ε})}", "scan C, not Z"]
      ],
      take: "A union recognizes a match. Its surviving indices tell Earley which terminal matched.",
      notes: [
        "Each regex denotes a language, and its derivative by c contains the suffixes that remain after consuming c.",
        "The two punctuation alternatives here are the fresh lexer state after the parser scans a number.",
        "An untagged union would leave the same accepting residual after either punctuation mark, although their parser transitions differ.",
        "LLGuidance caches transitions between indexed states and constructs missing transitions lazily."
      ],
      source: "docs/optimizations.md"
    };

    const visual = figure(data,
      phase(0, label(182, 138, "after N", 31, "soft"),
        label(182, 215, "C : {','}", 41), label(182, 279, "Z : {']'}", 41),
        ink("paper", wire("M333 212Q410 212 410 140T478 105 M333 212Q410 212 410 284T478 319", 0)),
        label(534, 121, "','", 46), label(534, 335, "']'", 46)),
      phase(1, label(799, 51, "union alone", 28, "soft"),
        ...[105,319].map(y => ink("paper", edge(598, y, 719, 0, "paper"), label(799, y + 16, "{ε}", 49)))),
      phase(2, label(1030, 51, "tag", 28, "cool"),
        edge(875, 105, 975, 0), state(1030, 105, 44, "C", false, "cool", 43),
        edge(875, 319, 975, 0), state(1030, 319, 44, "Z", false, "cool", 43),
        label(800, 174, "Z → ∅", 27, "warm"), label(800, 388, "C → ∅", 27, "warm")),
      phase(3, edge(1085, 105, 1210, 0), edge(1085, 319, 1210, 0),
        label(1420, 107, "scan comma", 39, "cool"), label(1420, 162, "expect N", 31),
        label(1420, 321, "scan close", 39, "cool"), label(1420, 376, "list complete", 31)));
    return frame(data, visual, 4, 40);
  },
});
