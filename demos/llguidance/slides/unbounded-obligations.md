### Every depth needs a distinct quotient {#unbounded-obligations}

#### Summary

For S → '[' S ']' | 'x', try the same suffix ']]' at two depths. Each opener needs exactly one closer. The suffix ']'ⁿ distinguishes depth n from every other depth. No finite DFA can recognize this language.

#### Keywords

llguidance, nesting, unbounded obligations

#### Captions

- The flat list repeats a regular separator-number pair, so a finite automaton would suffice for that example.
- In the nested grammar, let pₙ be n opening brackets followed by x, for any nonnegative n.
- Appending exactly n closing brackets accepts pₙ and rejects every pₘ with m different from n.
- For prefix viability rather than acceptance, use the deeper prefix's closing suffix: it overshoots the shallower one.

#### Reading

[
  {
    "type": "text",
    "text": "For S → '[' S ']' | 'x', try the same suffix ']]' at two depths. Each opener needs exactly one closer."
  },
  {
    "type": "table",
    "caption": "Every depth needs a distinct quotient",
    "columns": [
      "Prefix p",
      "Only legal suffix",
      "Q(p)"
    ],
    "rows": [
      [
        "'x'",
        "ε",
        "{ε}"
      ],
      [
        "'[x'",
        "']'",
        "{']'}"
      ],
      [
        "'[[x'",
        "']]'",
        "{']]'}"
      ],
      [
        "'['ⁿ 'x'",
        "']'ⁿ",
        "{']'ⁿ}"
      ]
    ]
  },
  {
    "type": "text",
    "text": "The suffix ']'ⁿ distinguishes depth n from every other depth. No finite DFA can recognize this language."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal

#### Rank

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 8cf7853481df
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The orphaned orange bracket against the perfectly nested double arch makes the distinguishing suffix instantly legible; the narration generalizes and treats prefix viability separately.
fix: Small multiples — “Matching n closers separates every nesting depth”: add a third, deeper case showing a still-live but nonaccepting residual after the same two closers.
