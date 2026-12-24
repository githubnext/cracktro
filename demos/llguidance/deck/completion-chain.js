window.CracktroDeck.slide({
  id: "completion-chain",
  scope: true,
  build({ frame, s, label, wire, point, figure, phase }) {
    const data = {
      id: "completion-chain",
      chapter: "Nesting",
      title: "Completion looks back to the waiting caller",
      lead: "Read [[x]]. Each arc points back to the completed S’s origin. Advance the caller’s dot in the current row.",
      rows: [
        ["E₁ · first '['", "S → '[' • S ']'  @0", "predict S @1"],
        ["E₂ · second '['", "S → '[' • S ']'  @1", "predict S @2"],
        ["E₃ · 'x'", "S → 'x' •  @2", "E₂ → S → '[' S • ']' @1"],
        ["E₄ · first ']'", "S → '[' S ']' •  @1", "E₁ → S → '[' S • ']' @0"],
        ["E₅ · second ']'", "S → '[' S ']' •  @0", "E₀ → start complete"]
      ],
      take: "Each completion keeps the caller's origin. The final S spans [0,5), so EOS is legal.",
      notes: [
        "At row three, the completed x production spans [2,3), so completion looks in row two and advances the item whose origin is one.",
        "The first closing bracket completes the inner S over [1,4), returning to the waiting item from row one with origin zero.",
        "The second closing bracket completes the outer S, allowing the augmented start item to finish in row five.",
        "Both closing bytes are now determined at '[[x', but does the default sampling mask offer every tokenization of them?"
      ],
      source: "parser/src/earley/parser.rs"
    };

    const x = i => 100 + 292 * i;
    const back = (i, height) => {
      const a = x(i), b = x(5 - i);
      return wire(`M${a} 185C${a} ${height} ${b} ${height} ${b} 185m-11 -17l11 17 11 -17`, (i - 3) * 390);
    };
    const scan = (i, ch) => s("g", {}, label(x(i) - 146, 237, ch, 46),
      point(x(i), 217, 8), label(x(i), 270, `E${"₀₁₂₃₄₅"[i]}`, 32, "cool"));
    const visual = figure(data, point(x(0), 217, 8), label(x(0), 270, "E₀", 32, "cool"),
      phase(0, scan(1, "["), label(x(1), 325, "S → [ • S ] @0", 27), label(x(1), 373, "predict S @1", 26, "soft")),
      phase(1, scan(2, "["), label(x(2), 325, "S → [ • S ] @1", 27), label(x(2), 373, "predict S @2", 26, "soft")),
      phase(2, scan(3, "x"), back(3, 110), label(x(3), 325, "S → x • @2", 27),
        label(x(3), 373, "S → [ S • ] @1", 27, "cool")),
      phase(3, scan(4, "]"), back(4, 36), label(x(4), 325, "S → [ S ] • @1", 27),
        label(x(4), 373, "S → [ S • ] @0", 27, "cool")),
      phase(4, scan(5, "]"), back(5, -41), label(1530, 325, "S → [ S ] • @0", 27),
        label(1530, 373, "S′ → S • @0", 27, "cool")));
    return frame(data, visual, 22, 40);
  },
});
