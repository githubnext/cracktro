window.CracktroDeck.slide({
  id: "slice-tree",
  scope: true,
  build({ frame, label, wire, point, figure, ink, enclosure }) {
    const data = {
      id: "slice-tree",
      chapter: "Rust",
      title: "Sibling masks can share token IDs",
      lead: "Rust nests masks by regex inclusion. Inside vocabulary V, whitespace W overlaps the plain runs A without containing them.",
      rows: [
        ["root V", "all vocabulary IDs", "turtle ∈ V"],
        ["├─ W", "[ \\n\\r\\t]+", "turtle ∉ W"],
        ["└─ A", "Y+", "turtle ∈ A"],
        ["   └─ B", "Y{1,30}", "turtle ∈ B"],
        ["      └─ D", "Y{1,10}", "turtle ∈ D"]
      ],
      take: "A space belongs to both siblings. The ID for turtle belongs to D, B and A, but not W.",
      notes: [
        "At construction the slicer checks pairwise regex inclusion, adds an all-vocabulary root and arranges the slices by containment.",
        "Each nonroot mask includes every nonempty token spelling that matches its own regex, independently of the other masks.",
        "Whitespace W also admits a raw newline, which Y excludes, so neither W nor A contains the other.",
        "Each node prepares a full trie, a trie excluding all children, and one trie per child excluding just that child."
      ],
      source: "parser/src/earley/slicer.rs"
    };

    const visual = figure(data, enclosure(),
      label(44, 61, "V  vocabulary", 33, "paper", "start"),
      label(395, 89, "A  Y+", 30, "cool", "start"),
      label(470, 141, "B  Y{1,30}", 30, "cool", "start"),
      label(808, 201, "D  Y{1,10}", 28, "cool"),
      label(194, 163, "W  [ \\n\\r\\t]+", 29, "warm"),
      ink("warm", point(192, 236, 10)), label(192, 291, "newline", 31),
      point(602, 236, 10), label(602, 291, "space", 31),
      point(825, 236, 10), label(825, 291, "turtle", 32),
      wire("M1378 77H1290Q1260 77 1260 106V128H1020Q992 128 992 159V182H960m12-10 -12 10 12 10", 160),
      label(1074, 267, "a¹⁵", 38), label(1321, 267, "a³¹", 38),
      label(1543, 267, "quote", 30));
    return frame(data, visual, 31, 40);
  },
});
