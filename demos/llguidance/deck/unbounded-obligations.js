window.CracktroDeck.slide({
  id: "unbounded-obligations",
  scope: true,
  build({ frame, s, label, wire, figure, ink, line }) {
    const data = {
      id: "unbounded-obligations",
      chapter: "Nesting",
      title: "Every depth needs a distinct quotient",
      lead: "For S → '[' S ']' | 'x', try the same suffix ']]' at two depths. Each opener needs exactly one closer.",
      rows: [
        ["Prefix p", "Only legal suffix", "Q(p)"],
        ["'x'", "ε", "{ε}"],
        ["'[x'", "']'", "{']'}"],
        ["'[[x'", "']]'", "{']]'}"],
        ["'['ⁿ 'x'", "']'ⁿ", "{']'ⁿ}"]
      ],
      take: "The suffix ']'ⁿ distinguishes depth n from every other depth. No finite DFA can recognize this language.",
      notes: [
        "The flat list repeats a regular separator-number pair, so a finite automaton would suffice for that example.",
        "In the nested grammar, let pₙ be n opening brackets followed by x, for any nonnegative n.",
        "Appending exactly n closing brackets accepts pₙ and rejects every pₘ with m different from n.",
        "For prefix viability rather than acceptance, use the deeper prefix's closing suffix: it overshoots the shallower one."
      ],
      source: "docs/optimizations.md"
    };

    const match = (x, depth) => {
      const shallow = depth === 1;
      const color = shallow ? "warm" : "cool";
      return s("g", {},
        label(x, 36, `depth ${depth}`, 30, "soft"),
        wire(`M${x - 125} 207C${x - 125} 100 ${x + 125} 100 ${x + 125} 207`, 0),
        shallow
          ? ink("warm", wire(`M${x + 232} 167l36 36m-36 0l36 -36`, 520))
          : wire(`M${x - 250} 207C${x - 250} 11 ${x + 250} 11 ${x + 250} 207`, 520),
        [..."[[x]]"].slice(2 - depth).map((ch, i) =>
          label(x + (i - depth) * 125, 280, ch, 75, i === depth + 2 ? color : "paper")),
        line(`M${x + 72} 301v12h231v-12`, color, 3),
        label(x + 187, 362, shallow ? "extra ]  →  ∅" : "exact  →  {ε}", 32, color),
        label(x - 134, 362, shallow ? "prefix [x" : "prefix [[x", 30));
    };
    const visual = figure(data, match(390, 1), match(1190, 2));
    return frame(data, visual, 20, 40);
  },
});
