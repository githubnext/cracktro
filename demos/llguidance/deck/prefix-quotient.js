window.CracktroDeck.slide({
  id: "prefix-quotient",
  scope: true,
  build({ frame, label, wire, point, figure, ink, edge }) {
    const data = {
      id: "prefix-quotient",
      chapter: "Contract",
      title: "Tokens need a witness; EOS needs ε",
      lead: "Q(p) = p⁻¹L = {z | pz ∈ L}. With no_forcing, can we stop at '[12'? Can we sample '3'?",
      rows: [
        ["Residual", "Q(p) = {z | pz ∈ L}", "p⁻¹L"],
        ["Token t", "b = bytes(t)", "Q(pb) = b⁻¹Q(p)"],
        ["Keep t", "∃z : pbz ∈ L", "Q(pb) ≠ ∅"],
        ["End of sequence", "p ∈ L", "EOS ⇔ ε ∈ Q(p)"]
      ],
      take: "Keep t iff Q(pb) = b⁻¹Q(p) ≠ ∅. Allow EOS iff ε ∈ Q(p). Default forcing can narrow the mask.",
      notes: [
        "This is the grammar-only test for ordinary byte tokens with unrestricted continuation length and byte coverage; default forcing can narrow the sampling mask.",
        "Equivalently, the extended prefix must belong to the prefix closure of L, not necessarily to L itself.",
        "End of sequence is a separate control decision, not an ordinary token whose payload happens to be empty."
      ],
      source: "README.md"
    };

    const visual = figure(data,
      label(154, 131, "prefix p", 31, "soft"), label(154, 237, "[12", 96),
      ink("paper", wire("M268 207H323", 0), point(323, 207, 8)),
      ink("warm", wire("M323 207Q323 105 422 105H759 M762 73V137", 110)),
      label(568, 71, "EOS · stop now", 31, "warm"),
      label(568, 158, "no new bytes", 27, "soft"),
      label(936, 122, "blocked", 47, "warm"), label(1350, 120, "ε ∉ Q(p)", 45, "warm"),
      ink("cool", wire("M323 207Q323 310 422 310H759m-16 -12l16 12 -16 12", 300)),
      label(568, 275, "b = bytes(t) = '3'", 29),
      label(905, 331, "[123", 66), label(905, 390, "keep t", 29, "cool"),
      edge(1020, 310, 1339, 500), label(1180, 275, "z = ']'", 36, "cool"),
      label(1489, 331, "[123]", 66, "cool"), label(1489, 390, "pbz ∈ L", 29, "cool"));
    return frame(data, visual, 2, 40);
  },
});
