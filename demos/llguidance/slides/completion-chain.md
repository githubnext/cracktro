### Completion looks back to the waiting caller {#completion-chain}

#### Summary

Read [[x]]. Each arc points back to the completed S’s origin. Advance the caller’s dot in the current row. Each completion keeps the caller's origin. The final S spans [0,5), so EOS is legal.

#### Keywords

llguidance, nesting, completion chain

#### Captions

- At row three, the completed x production spans [2,3), so completion looks in row two and advances the item whose origin is one.
- The first closing bracket completes the inner S over [1,4), returning to the waiting item from row one with origin zero.
- The second closing bracket completes the outer S, allowing the augmented start item to finish in row five.
- Both closing bytes are now determined at '[[x', but does the default sampling mask offer every tokenization of them?

#### Reading

[
  {
    "type": "text",
    "text": "Read [[x]]. Each arc points back to the completed S’s origin. Advance the caller’s dot in the current row."
  },
  {
    "type": "table",
    "caption": "Completion looks back to the waiting caller",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "E₁ · first '['",
        "S → '[' • S ']'  @0",
        "predict S @1"
      ],
      [
        "E₂ · second '['",
        "S → '[' • S ']'  @1",
        "predict S @2"
      ],
      [
        "E₃ · 'x'",
        "S → 'x' •  @2",
        "E₂ → S → '[' S • ']' @1"
      ],
      [
        "E₄ · first ']'",
        "S → '[' S ']' •  @1",
        "E₁ → S → '[' S • ']' @0"
      ],
      [
        "E₅ · second ']'",
        "S → '[' S ']' •  @0",
        "E₀ → start complete"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Each completion keeps the caller's origin. The final S spans [0,5), so EOS is legal."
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

total: 95.5
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 5ef05365ff72
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Three nested return arcs over [[x]] make the origin lookup memorable; even the first prediction shows every future completion.
fix: Progressive reveal — “Completion finds the caller at the origin and advances it here”: draw each arc only on completion and highlight the waiting item and advanced copy together.
