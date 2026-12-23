window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build({ frame, label, wire, figure, ink, edge, state }) {
    const data = {
      id: "title",
      chapter: "Mask",
      title: "One extra byte can veto a token",
      lead: "After '[12', which token can finish exactly one number list: ']' or ']0'?",
      rows: [
        ["Number list", "prefix '[12'", "next token?"],
        ["']'", "'[12]' → complete", "1  keep"],
        ["']0'", "'[12]' → stray '0'", "0  block"]
      ],
      take: "If a token passes validation, must LLGuidance let the sampler choose it?",
      notes: [
        "In our toy vocabulary each candidate is a single ID. The sampler cannot take just the bracket from the longer token.",
        "Now predict whether a valid ID can ever get a zero bit. Would you give the same answer with no_forcing and with default forcing?",
        "Start with the grammar alone. What suffix would prove that a token can still lead to a complete list?"
      ],
      source: "README.md"
    };

    const visual = figure(data,
      label(192, 73, "prefix", 32, "soft"),
      label(192, 250, "[12", 134),
      edge(355, 200, 708, 0), label(531, 159, "]", 98, "cool"),
      state(820, 200, 106, "1", true, "cool", 107),
      label(820, 54, "complete list", 34, "cool"),
      label(820, 381, "keep  ']'", 43, "cool"),
      edge(933, 200, 1278, 390, "warm"), label(1106, 159, "0", 98, "warm"),
      ink("warm", wire("M1326 128L1372 94H1460L1506 128V272L1460 306H1372L1326 272Z", 650)),
      label(1416, 236, "0", 107, "warm"), label(1416, 54, "stray byte", 34, "warm"),
      label(1416, 381, "block  ']0'", 43, "warm"));
    return frame(data, visual, 1, 40);
  },
});
