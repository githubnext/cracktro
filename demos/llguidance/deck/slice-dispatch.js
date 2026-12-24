window.CracktroDeck.slide({
  id: "slice-dispatch",
  scope: true,
  build({ frame, s, label, point, figure, span, sets, region }) {
    const data = {
      id: "slice-dispatch",
      chapter: "Rust",
      title: "Each handled child shrinks the walk",
      lead: "Hatching shows the trie walk left at V. Count a child as handled even if only a descendant qualified in bulk.",
      rows: [
        ["0  ·  literal xyz", "neither W nor A handled", "walk V"],
        ["1  ·  bounded string", "A handled via D", "walk V ∖ A"],
        ["2  ·  W or Y+", "OR W and A", "walk V ∖ (W ∪ A)"],
        ["shared space", "bit 1 OR bit 1", "bit 1"]
      ],
      take: "With both W and A handled, skip their union. The shared space sets one bit: 1 OR 1 = 1.",
      notes: [
        "For a lone literal xyz there is no repeat-bearing lexeme to prove a slice against, so failure propagates to the root and the ordinary trie tests the vocabulary.",
        "For the two-hit example, suppose separate active lexemes match whitespace runs and plain runs, and both checks succeed; a shared space ID is harmless because OR is idempotent.",
        "In the general multiple-hit case the code first walks any unhandled child tries, then the parent trie with every child removed.",
        "A direct match at any node instead ORs its trimmed inclusive mask and returns immediately without testing descendants."
      ],
      source: "parser/src/earley/slicer.rs"
    };

    const multiple = (i, title, walk) => {
      const cover = key => {
        const [x, y, width, height] = sets[key];
        return s("rect", { x, y, width, height, rx: 26, fill: "white" });
      };
      return s("g", { transform: `translate(${10 + 555 * i} 0)` },
        label(265, 39, title, 29),
        s("g", { transform: "translate(0 65) scale(.32 .62)" },
          Array.from({ length: 55 }, (_, n) => {
            const x = 38 * n - 390;
            const a = Math.max(0, 22 - x), b = Math.min(380, 1636 - x);
            return b <= a ? [] : s("path", { d: `M${x+a} ${402-a}L${x+b} ${402-b}`,
              stroke: "var(--soft)", "stroke-width": 5, opacity: .45 });
          }),
          i > 0 ? cover("A") : [], i > 1 ? cover("W") : [],
          ["V", "A", "B", "D", "W"].map(key => region(key,
            key === "W" ? "warm" : key === "V" ? "soft" : "cool", 0, 2))),
        s("g", { stroke: "white", "stroke-width": 8, "paint-order": "stroke" },
          label(47, 111, "V", 28), label(59, 233, "W", 30, "warm"),
          label(421, 150, "A", 29), label(343, 183, "B", 28), label(264, 214, "D", 28)),
        i === 2 ? [point(194, 226, 9), label(194, 255, "␠", 26, "cool")] : [],
        span(15, 516, 349, i * 240), label(265, 398, walk, 32, "cool"));
    };
    const visual = figure(data,
      multiple(0, "0 · literal xyz", "walk V"),
      multiple(1, "1 · A handled via D", "walk V ∖ A"),
      multiple(2, "2 · W and A handled", "walk V ∖ (W ∪ A)"));
    return frame(data, visual, 33, 40);
  },
});
