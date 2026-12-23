### Four stay live. Two complete the list. {#exact-mask}

#### Summary

SYNTHETIC · Try each token at '[12'. Which 1s still need a suffix? Double rings mark an empty witness ε. EOS is separate. It is blocked at '[12' but allowed immediately after ']' or '3,4]'.

#### Keywords

llguidance, trace, exact mask

#### Captions

- The strip projects the mask onto six illustrative tokens, all tested from the same prefix.
- The first two tokens leave an open slot. A closing bracket is a witness for each, so both bits are one.
- The double rings mark the two complete lists. They need no further byte, so EOS can follow immediately.
- The last two tokens have no suffix witness. Neither a missing digit nor a byte beyond the close can be repaired by appending more bytes.

#### Reading

[
  {
    "type": "text",
    "text": "SYNTHETIC · Try each token at '[12'. Which 1s still need a suffix? Double rings mark an empty witness ε."
  },
  {
    "type": "table",
    "caption": "Four stay live. Two complete the list.",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "1 · '3'",
        "'[123' + ']'",
        "→ '[123]'"
      ],
      [
        "1 · ',4'",
        "'[12,4' + ']'",
        "→ '[12,4]'"
      ],
      [
        "1 · ']'",
        "'[12]' + ε",
        "→ '[12]'"
      ],
      [
        "1 · '3,4]'",
        "'[123,4]' + ε",
        "→ '[123,4]'"
      ],
      [
        "0 · ',]'  0 · ']0'",
        "both quotients empty",
        "no witness"
      ]
    ]
  },
  {
    "type": "text",
    "text": "EOS is separate. It is blocked at '[12' but allowed immediately after ']' or '3,4]'."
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

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 87eac7b98ae5
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Open slots and double rings separate two kinds of one bit cleanly; the first four individual highlights repeat the paired explanation and the last hold emphasizes only zeros.
fix: Grouping — “Only two of four live tokens permit EOS next”: reveal witness pairs together and finish with a brace spanning the four ones.
