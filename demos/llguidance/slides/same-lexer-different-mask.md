### The second close needs a second caller {#same-lexer-different-mask}

#### Summary

After x, both lexer residuals are {ε}. Probe the token ']]' with forcing disabled (no_forcing). Even the next terminal agrees. Only the second byte reveals which caller is still waiting.

#### Keywords

llguidance, nesting, same lexer different mask

#### Captions

- The local derivative describes the finished x lexeme, not the residual language of the entire sentence.
- After scanning x, both charts initially expose the same closing-bracket terminal.
- The first close exhausts the shallow parse but returns the deeper parse to a caller that still expects one more close.
- Caching a grammar-only token decision by lexer state alone would conflate these two contexts; forcing is a separate sampling policy.

#### Reading

[
  {
    "type": "text",
    "text": "After x, both lexer residuals are {ε}. Probe the token ']]' with forcing disabled (no_forcing)."
  },
  {
    "type": "table",
    "caption": "The second close needs a second caller",
    "columns": [
      "Prefix",
      "First ']'",
      "Second ']'"
    ],
    "rows": [
      [
        "'[x'",
        "'[x]' → Q = {ε}",
        "'[x]]' → ∅"
      ],
      [
        "'[[x'",
        "'[[x]' → Q = {']'}",
        "'[[x]]' → {ε}"
      ],
      [
        "Token ']]'",
        "both pass byte one",
        "0 shallow · 1 deep"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Even the next terminal agrees. Only the second byte reveals which caller is still waiting."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:live-simulation
composition: sequential
animation: custom:live-simulation

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 558970170c77
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The empty stack opposite a surviving caller explains why identical derivatives cannot key the mask; four controls compete with the contrast.
fix: Small multiples — “Identical lexer states give opposite bits for ]]”: align the probe with the active stack and highlight the surviving caller.
