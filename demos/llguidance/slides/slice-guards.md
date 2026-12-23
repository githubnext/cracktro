### A lazy rule blocks this state’s search {#slice-guards}

#### Summary

Start with an empty token prefix and a live, error-free lexer. If a literal replaces the lazy rule, can the repeat prove D? An active lazy rule or dynamic integer range vetoes the state. A literal only drops out of the witness search.

#### Keywords

llguidance, rust, slice guards

#### Captions

- The slicer requires configured children, an empty start argument and a lexer state that passes subsume_possible; start is a token prefix, not the committed text [12.
- With both a bounded string and a lazy alternative active, the gate fails before the string can witness D; replacing that alternative with an ordinary literal allows the check.
- The slicer supplies a budget of 1,000 per slice query, and RegexVec debits expression cost across unsuccessful attempts against nonlazy lexemes marked as containing a repeat.
- A failed proof does not authorize any bits; if nothing applies, the caller walks the full trie unless cancellation has stopped the work.

#### Reading

[
  {
    "type": "text",
    "text": "Start with an empty token prefix and a live, error-free lexer. If a literal replaces the lazy rule, can the repeat prove D?"
  },
  {
    "type": "table",
    "caption": "A lazy rule blocks this state’s search",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "start ≠ ε",
        "e.g. token prefix a",
        "walk V from start"
      ],
      [
        "dead state or error",
        "subsume_possible = false",
        "bypass slices"
      ],
      [
        "any active lazy rule",
        "or dynamic integer range",
        "bypass slices"
      ],
      [
        "eligible state",
        "D ⊆ P(Lᵢ) for some eligible i",
        "one witness suffices"
      ],
      [
        "no witness",
        "proof error counts as a miss",
        "try children or defer"
      ]
    ]
  },
  {
    "type": "text",
    "text": "An active lazy rule or dynamic integer range vetoes the state. A literal only drops out of the witness search."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
