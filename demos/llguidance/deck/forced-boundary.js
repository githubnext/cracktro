window.CracktroDeck.slide({
  id: "forced-boundary",
  scope: true,
  build({ frame, label, wire, figure, ink, phase, guide, run, span }) {
    const data = {
      id: "forced-boundary",
      chapter: "Forward",
      title: "Forcing order loses the orderId token",
      lead: "After {\" only orderId and orderName fit. In the documented Llama 3 tokenizer, which route disappears if we commit order?",
      rows: [
        ["forced bytes", "o r d e r │ I d", "orderId  ·  one token"],
        ["same boundary", "o r d e r │ N a m e", "order + Name"],
        ["force order", "order │ Id", "noncanonical split"],
        ["hold order", "orderId still available", "let the model choose"]
      ],
      take: "Both keys remain legal. Committing order forces a noncanonical split for orderId and can bias the choice toward Name.",
      notes: [
        "In the documented Llama 3 tokenizer, order, Id, Name and orderId are tokens, but orderName is not.",
        "Committing order alone removes the single-token route to orderId and can bias the model toward Name even though both keys remain grammatically possible.",
        "The grammar fixes the spelling up to the boundary, not the model’s segmentation of it."
      ],
      source: "docs/fast_forward.md"
    };

    const bytes = (word, y) => [...word].map((ch,i) => label(296+96*i, y, ch, 52));
    const visual = figure(data,
      label(485, 37, "forced bytes", 29, "warm"), guide(728, 12, 337),
      phase(0, bytes("orderId", 106), span(252, 916, 133, 0),
        label(1160, 108, "orderId · one token", 32, "paper", "start")),
      phase(1, bytes("orderName", 206), span(252, 720, 234, 210), span(736, 1108, 234, 340),
        label(1190, 208, "order + Name", 33, "cool", "start")),
      phase(2, label(112, 307, "commit", 29, "warm"), bytes("orderId", 307),
        ink("warm", wire("M695 151L759 114M709 151L773 114", 0)),
        label(112, 110, "lost if", 27, "warm"), label(112, 143, "committed", 27, "warm"),
        span(252, 720, 334, 240), span(736, 916, 334, 370),
        label(1160, 309, "order + Id · legal", 32, "cool", "start")),
      phase(3, label(112, 402, "hold", 29, "cool"), run(713, 1120, 392, 180),
        span(252, 696, 403, 0), label(1156, 402, "keep both routes", 32, "cool", "start")));
    return frame(data, visual, 37, 40);
  },
});
