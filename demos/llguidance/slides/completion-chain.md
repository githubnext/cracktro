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
