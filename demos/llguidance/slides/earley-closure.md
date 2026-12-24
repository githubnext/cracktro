### An empty tail exposes ']' without a scan {#earley-closure}

#### Summary

S → '[' N T ']' and T → ',' N T | ε. After scanning '[' and N, close row E₂. What moves when T spans [2,2)? The nullable tail exposes ']' without consuming input or losing the comma branch.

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
    "text": "S → '[' N T ']' and T → ',' N T | ε. After scanning '[' and N, close row E₂. What moves when T spans [2,2)?"
  },
  {
    "type": "table",
    "caption": "An empty tail exposes ']' without a scan",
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

#### Rank

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 00f41f7db6f7
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The orange hop over T and retained lower comma arm show both closure consequences at one fixed row; the narration preserves the origin distinction.
fix: Transition diagram — “Nullable T adds a close without losing comma”: keep the original waiting item visibly present beside the advanced copy.
