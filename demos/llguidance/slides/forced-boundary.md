### Forcing order loses the orderId token {#forced-boundary}

#### Summary

After {" only orderId and orderName fit. In the documented Llama 3 tokenizer, which route disappears if we commit order? Both keys remain legal. Committing order forces a noncanonical split for orderId and can bias the choice toward Name.

#### Keywords

llguidance, forward, forced boundary

#### Captions

- In the documented Llama 3 tokenizer, order, Id, Name and orderId are tokens, but orderName is not.
- Committing order alone removes the single-token route to orderId and can bias the model toward Name even though both keys remain grammatically possible.
- The grammar fixes the spelling up to the boundary, not the model’s segmentation of it.

#### Reading

[
  {
    "type": "text",
    "text": "After {\" only orderId and orderName fit. In the documented Llama 3 tokenizer, which route disappears if we commit order?"
  },
  {
    "type": "table",
    "caption": "Forcing order loses the orderId token",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "forced bytes",
        "o r d e r │ I d",
        "orderId  ·  one token"
      ],
      [
        "same boundary",
        "o r d e r │ N a m e",
        "order + Name"
      ],
      [
        "force order",
        "order │ Id",
        "noncanonical split"
      ],
      [
        "hold order",
        "orderId still available",
        "let the model choose"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Both keys remain legal. Committing order forces a noncanonical split for orderId and can bias the choice toward Name."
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

total: 92.4
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 2d8e2feba4c4
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The cut bisects the single token while leaving both spellings possible; the tokenizer example establishes route loss, not the direction of a model probability shift.
fix: Reference line — “Committing order removes one encoding, not one key”: break the crossing span at the cut and separate the possible bias hypothesis from demonstrated route loss.
