### Only delimiters advance the chart here {#four-byte-token}

#### Summary

Start at '[12' in E₁ with number residual D*. Each phase consumes one byte of the candidate '3,4]'. Four bytes finish two numbers and scan two delimiters. The suffix witness is ε.

#### Keywords

llguidance, trace, four byte token

#### Captions

- The first digit extends the pending number without advancing the Earley row.
- Each delimiter ends a nullable number match and is itself consumed under the next row's lexical context, exactly once.
- These are logical scan steps, independent of whether an implementation delays reporting a terminal until lookahead.
- The candidate ends at '[123,4]', so the next decision can admit EOS.

#### Reading

[
  {
    "type": "text",
    "text": "Start at '[12' in E₁ with number residual D*. Each phase consumes one byte of the candidate '3,4]'."
  },
  {
    "type": "table",
    "caption": "Only delimiters advance the chart here",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "1 · '3'",
        "D* → D*",
        "E₁ · N now '123'"
      ],
      [
        "2 · ','",
        "end N → E₂ → scan ','",
        "E₃ · expect N"
      ],
      [
        "3 · '4'",
        "D+ → D*",
        "E₃ · N now '4'"
      ],
      [
        "4 · ']'",
        "end N → E₄ → scan ']'",
        "E₅ · S complete"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Four bytes finish two numbers and scan two delimiters. The suffix witness is ε."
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

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 619a71e869c7
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The two double rises line up with the delimiters while digits sit on plateaus; the intermediate dots and lookahead caveat distinguish logical scans from implementation timing.
fix: Direct annotation — “Each delimiter triggers two scans here”: label the two risers ‘finish N’ and ‘scan delimiter’ beside their respective dots.
