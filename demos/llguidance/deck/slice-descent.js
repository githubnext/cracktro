window.CracktroDeck.slide({
  id: "slice-descent",
  scope: true,
  build({ frame, label, wire, figure, ink, phase, run, enclosure }) {
    const data = {
      id: "slice-descent",
      chapter: "Rust",
      title: "Walk only the parent’s remainder",
      lead: "With 20 places left, neither A nor B fits in full. Descend to D, then test the remaining IDs on the way back up.",
      rows: [
        ["V → W", "raw newline ∉ P(L)", "no proof"],
        ["V → A → B", "a²¹ ∈ A and B, not P(L)", "descend twice"],
        ["D", "Y{1,10} ⊆ P(L)", "OR D  ·  turtle ✓"],
        ["B then A", "walk B ∖ D, then A ∖ B", "a¹⁵ ✓  ·  a²¹ ✗"],
        ["V", "walk V ∖ A", "closing quote ✓"]
      ],
      take: "Testing B ∖ D finishes all of B, including rejected IDs. A can now skip B, not just D.",
      notes: [
        "Assume an empty token-start prefix, an eligible lexer state and a successful proof for D; the example spellings stand for candidate token IDs.",
        "The wildcard root never matches directly, and neither unbounded A nor the 30-character B fits the residual string budget.",
        "On the way back up, each parent has one successful child and runs the prefiltered trie excluding that child, testing the remaining IDs rather than accepting them wholesale.",
        "The quote lies outside A, so the last walk still checks the token that can finish the string."
      ],
      source: "parser/src/earley/slicer.rs"
    };

    const visual = figure(data, enclosure(),
      label(56, 60, "V", 32), label(391, 90, "A", 30), label(469, 142, "B", 30),
      phase(0, ink("warm", wire("M57 79Q57 133 121 133H183l-13-10m13 10-13 10", 0)),
        label(216, 143, "W", 33, "warm"), label(201, 242, "raw newline", 29),
        label(201, 289, "no proof", 29, "warm")),
      phase(1, label(862, 88, "A and B both admit a²¹", 29, "warm"),
        wire("M424 80H520Q548 80 548 106V128H690Q722 128 722 154V180l-10-13m10 13 10-13", 170)),
      phase(2, label(811, 227, "OR D", 34, "cool"),
        label(811, 285, "turtle ✓", 30, "cool"), run(550, 660, 255, 450)),
      phase(3, label(1076, 192, "test B ∖ D", 28),
        label(1076, 244, "a¹⁵ ✓", 31, "cool"), label(1076, 291, "a²¹ ✗", 31, "warm"),
        label(1320, 192, "test A ∖ B", 28), label(1320, 266, "a³¹ ✗", 31, "warm"),
        run(893, 1076, 326, 630), run(1096, 1320, 326, 840)),
      phase(4, label(1543, 192, "test V ∖ A", 27), label(1543, 266, "quote ✓", 30, "cool"),
        run(1340, 1543, 326, 1050)));
    return frame(data, visual, 32, 40);
  },
});
