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
