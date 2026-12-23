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
