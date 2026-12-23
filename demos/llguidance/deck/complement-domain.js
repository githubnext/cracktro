window.CracktroDeck.slide({
  id: "complement-domain",
  scope: true,
  build({ frame, label, wire, point, figure, ink, phase }) {
    const data = {
      id: "complement-domain",
      chapter: "Complement",
      title: "Complement does not flip prefix bits",
      lead: "LLGuidance complements over all byte strings. P(L) denotes the prefixes of words in L. Bytes are hex.",
      rows: [
        ["U", "/(?s:.*)/", "all valid UTF-8"],
        ["A", "/(?s:.*)a(?s:.*)/", "valid UTF-8 with 'a'"],
        ["61 · 'a'", "61 ∈ A, so 61 ∉ ~A", "cannot stop in ~A"],
        ["61 80", "invalid UTF-8, so 61 80 ∈ ~A", "61 ∈ P(~A)"],
        ["U & ~A", "valid UTF-8 without 'a'", "61 has no completion"]
      ],
      take: "P(~L) ≠ ~P(L) in general: 61 belongs to both P(A) and P(~A).",
      notes: [
        "In a Lark terminal definition, write the intersection and complement operators outside the regex delimiters.",
        "The empty suffix completes 61 in A, while the stray continuation byte 80 completes it in the byte complement.",
        "Negating the prefix mask for A would therefore discard a viable first byte for ~A.",
        "Intersecting with U rules out every malformed completion, and every valid completion still contains the initial 'a'."
      ],
      source: "docs/syntax.md"
    };

    const visual = figure(data,
      phase(0, label(22, 44, "U = /(?s:.*)/", 32, "cool", "start"),
        label(22, 87, "valid UTF-8", 27, "soft", "start")),
      phase(1, label(715, 44, "A = /(?s:.*)a(?s:.*)/", 32, "cool", "start"),
        label(715, 87, "valid UTF-8 containing 'a'", 27, "soft", "start")),
      label(136, 268, "61 · 'a'", 42), point(277, 253, 8),
      phase(2, wire("M277 253C380 253 370 171 476 171H688l-17 -11m17 11l-17 11", 100),
        label(543, 147, "+ ε", 32, "cool"), label(735, 184, "61 ∈ A", 39, "paper", "start"),
        label(1140, 183, "cannot stop in ~A", 32, "soft", "start")),
      phase(3, wire("M277 253C380 253 370 333 476 333H688l-17 -11m17 11l-17 11", 300),
        label(543, 309, "+ 80", 32, "cool"), label(735, 346, "61 80 ∈ ~A", 39, "paper", "start"),
        label(735, 394, "malformed UTF-8", 27, "soft", "start")),
      phase(4, ink("warm", wire("M1030 333H1110M1110 272V393M1124 272V393", 650)),
        label(1170, 326, "U & ~A", 36, "warm", "start"),
        label(1170, 374, "no suffix for 61", 30, "warm", "start")));
    return frame(data, visual, 18, 40);
  },
});
