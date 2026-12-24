### A token boundary can split a number {#crossing-cuts}

#### Summary

S → '[' N (',' N)* ']' with N = [0-9]+. No whitespace. The model has already emitted '[12'. The next token finishes 123, then crosses three more lexemes: the comma, 4 and the closing bracket.

#### Keywords

llguidance, boundaries, crossing cuts

#### Captions

- The spacing in the byte row separates symbols for display and contributes no input bytes.
- At the model cut, the first number could end at 12, but nothing yet forces it to end there.
- Scanning the candidate as a fresh lexeme would lose the fact that its first byte extends an existing match.

#### Reading

[
  {
    "type": "text",
    "text": "S → '[' N (',' N)* ']' with N = [0-9]+. No whitespace. The model has already emitted '[12'."
  },
  {
    "type": "table",
    "caption": "A token boundary can split a number",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Bytes",
        "[ 1 2 3 , 4 ]",
        "7 bytes"
      ],
      [
        "Model tokens",
        "'[12' │ '3,4]'",
        "2 token IDs"
      ],
      [
        "Lexemes",
        "'[' │ '123' │ ',' │ '4' │ ']'",
        "5 lexemes"
      ],
      [
        "First number",
        "'12' │ '3' → '123'",
        "one N across the cut"
      ]
    ]
  },
  {
    "type": "text",
    "text": "The next token finishes 123, then crosses three more lexemes: the comma, 4 and the closing bracket."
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
fingerprint: 2c47a2665aa5
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The orange cut bisects the blue 123 span on a shared byte ruler; the mismatch is legible without the takeaway.
fix: Aligned spans — “The next token extends 12 across the cut”: carry the same cut into the four-byte trace.
