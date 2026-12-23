### Nullable T exposes both ',' and ']' {#earley-closure}

#### Summary

Write S → '[' N T ']' and T → ',' N T | ε. Close Earley row E₂ after scanning '[' and N. The nullable tail exposes ']' without consuming input or losing the comma branch.

#### Keywords

llguidance, parser, earley closure

#### Captions

- Row indices count scanned lexemes, not bytes or model tokens, and @ marks the origin of an item.
- Prediction starts the tail in row two, whereas advancing the waiting S item preserves its origin at zero.
- The empty production shows the logical inference; the implementation can advance over a known nullable symbol directly.
- This row describes the branch where N has ended, not an unconditional commitment at the token boundary.

#### Reading

[
  {
    "type": "text",
    "text": "Write S → '[' N T ']' and T → ',' N T | ε. Close Earley row E₂ after scanning '[' and N."
  },
  {
    "type": "table",
    "caption": "Nullable T exposes both ',' and ']'",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Scan N",
        "S → '[' N • T ']'  @0",
        "waiting for T"
      ],
      [
        "Predict T",
        "T → • ',' N T  @2",
        "comma exposed"
      ],
      [
        "Empty T",
        "T → •  @2",
        "span [2,2)"
      ],
      [
        "Complete T",
        "S → '[' N T • ']'  @0",
        "close exposed"
      ]
    ]
  },
  {
    "type": "text",
    "text": "The nullable tail exposes ']' without consuming input or losing the comma branch."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
