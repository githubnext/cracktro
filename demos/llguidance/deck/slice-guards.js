window.CracktroDeck.slide({
  id: "slice-guards",
  scope: true,
  build({ frame, s, label, wire, point, figure, ink, run }) {
    const data = {
      id: "slice-guards",
      chapter: "Rust",
      title: "A lazy rule blocks this state’s search",
      lead: "Start with an empty token prefix and a live, error-free lexer. If a literal replaces the lazy rule, can the repeat prove D?",
      rows: [
        ["start ≠ ε", "e.g. token prefix a", "walk V from start"],
        ["dead state or error", "subsume_possible = false", "bypass slices"],
        ["any active lazy rule", "or dynamic integer range", "bypass slices"],
        ["eligible state", "D ⊆ P(Lᵢ) for some eligible i", "one witness suffices"],
        ["no witness", "proof error counts as a miss", "try children or defer"]
      ],
      take: "An active lazy rule or dynamic integer range vetoes the state. A literal only drops out of the witness search.",
      notes: [
        "The slicer requires configured children, an empty start argument and a lexer state that passes subsume_possible; start is a token prefix, not the committed text [12.",
        "With both a bounded string and a lazy alternative active, the gate fails before the string can witness D; replacing that alternative with an ordinary literal allows the check.",
        "The slicer supplies a budget of 1,000 per slice query, and RegexVec debits expression cost across unsuccessful attempts against nonlazy lexemes marked as containing a repeat.",
        "A failed proof does not authorize any bits; if nothing applies, the caller walks the full trie unless cancellation has stopped the work."
      ],
      source: "parser/src/earley/regexvec.rs"
    };

    const gate = blocked => s("g", { transform:`translate(${blocked ? 0 : 844} 0)` },
      label(402, 44, blocked ? "State gate closed" : "State gate open", 35, blocked ? "warm" : "cool"),
      label(276, 150, blocked ? "lazy rule" : "literal xyz", 33, blocked ? "warm" : "soft", "end"),
      label(276, 271, "same repeat", 33, "paper", "end"),
      blocked ? [
        ink("warm", wire("M395 89V310M380 89H410M380 310H410", 0),
          wire("M302 139H384M302 260H384", 260), point(383,139,8), point(383,260,8)),
        label(593, 212, "no proof test", 31, "warm"),
        label(402, 382, "walk the full trie", 32, "warm")
      ] : [
        wire("M395 89V217M395 310V296M382 217H408M382 296H408", 160),
        ink("soft", wire("M302 139H325Q352 139 352 111V100H322l12-10m-12 10 12 10", 310)),
        label(590, 150, "skip literal", 30, "soft"),
        run(302, 459, 260, 450), label(622, 272, "D ⊆ P(Lᵢ) ✓", 34, "cool"),
        wire("M622 294V333l-10-12m10 12 10-12", 730),
        label(480, 382, "one witness → OR D", 32, "cool")
      ]);
    const visual = figure(data, gate(true), gate(false),
      s("path", { d:"M825 14V401", stroke:"var(--soft)", opacity:.35, "stroke-width":2 }));
    return frame(data, visual, 34, 40);
  },
});
