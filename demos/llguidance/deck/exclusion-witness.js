window.CracktroDeck.slide({
  id: "exclusion-witness",
  scope: true,
  build({ frame, label, wire, ring, figure, ink, phase, edge }) {
    const data = {
      id: "exclusion-witness",
      chapter: "Slices",
      title: "cat stays live because cats! can finish",
      lead: "Take X = [a-z] and exclude the complete word cat. A fourth letter escapes the exclusion before the required !.",
      rows: [
        ["lexeme L", "(X{1,4} ∖ {cat}) · '!'", "n = 4"],
        ["exclusion E", "max word length = 3", "3 < n"],
        ["cat", "cat!  ✗      cats!  ✓", "cat ∈ P(L)"],
        ["slice Y{1,3}", "Y = [a-t] ⊆ X  ·  3 ≤ 4", "bulk proof succeeds"]
      ],
      take: "Every run in Y{1,3} can reach four letters, beyond the exclusion bound. The entire slice is viable.",
      notes: [
        "For a residual of the form (X{m,n} minus E) followed by a satisfiable tail, the shortcut checks that n exceeds an upper bound on excluded word length and X contains a nonempty word.",
        "In this ASCII example any excluded run can grow beyond the exclusion bound before the required exclamation mark is appended.",
        "The documented sufficient test checks base-language inclusion and the upper repetition bound; the lower bound can be met by completing the prefix.",
        "These checks are sufficient, not a complete inclusion decision procedure."
      ],
      source: "docs/optimizations.md"
    };

    const state = (x, y, ch, color = "cool") => ink(color, ring(x, y, 40), label(x, y + 14, ch, 42, color));
    const visual = figure(data,
      phase(0, label(22, 42, "L = (X{1,4} ∖ {cat}) · '!'", 33, "paper", "start"),
        state(75, 188, "c"), edge(120, 188, 241, 0),
        state(287, 188, "a"), edge(332, 188, 453, 170), state(499, 188, "t")),
      phase(1, label(890, 42, "max |e| = 3 < 4", 31, "soft"),
        ink("warm", wire("M541 176C650 176 650 107 785 107m-16 -12l16 12 -16 12", 340)),
        state(831, 107, "!", "warm"), edge(876, 107, 1090, 530, "warm"),
        label(1130, 120, "cat!  ×  excluded", 35, "warm", "start")),
      phase(2, wire("M541 200C650 200 650 269 785 269m-16 -12l16 12 -16 12", 560),
        state(831, 269, "s"), edge(877, 269, 977, 730), state(1023, 269, "!"),
        ink("cool", ring(1023, 269, 48)), label(1130, 282, "cats!  ✓  accepts", 35, "cool", "start"),
        label(285, 286, "cat ∈ P(L)", 34, "cool")),
      phase(3, label(22, 385, "Y = [a-t]  ⇒  Y{1,3} ⊆ P(L)", 32, "cool", "start"),
        label(1635, 385, "If inconclusive: walk the trie", 27, "soft", "end")));
    return frame(data, visual, 30, 40);
  },
});
