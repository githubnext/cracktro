### Hold the quote for a possible colon {#hold-the-quote}

#### Summary

Whitespace before the colon is optional. A token can start at the forced quote and extend beyond it. Batch the four stable tokens. Leave the quote for decoding so the model can still choose quote plus colon.

#### Keywords

llguidance, forward, hold the quote

#### Captions

- The boundary check looks for a token that begins in the forced suffix, extends beyond it and is permitted by the grammar.
- Removing the final quote token preserves the longer quote-colon option without sacrificing the four earlier tokens.
- The documented algorithm examines a bounded lookback; its MaskBench results for Llama 3 are empirical evidence, not a universal guarantee for every tokenizer.

#### Reading

[
  {
    "type": "text",
    "text": "Whitespace before the colon is optional. A token can start at the forced quote and extend beyond it."
  },
  {
    "type": "table",
    "caption": "Hold the quote for a possible colon",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "forced bytes",
        "name_of_the_person\"",
        "encode provisionally"
      ],
      [
        "candidate IDs",
        "name · _of · _the · _person · \"",
        "inspect suffixes"
      ],
      [
        "crossing token",
        "\"  →  \":",
        "grammar permits it"
      ],
      [
        "forward four",
        "name · _of · _the · _person",
        "hold back the quote"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Batch the four stable tokens. Leave the quote for decoding so the model can still choose quote plus colon."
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
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: f410f52c64d9
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The quote-colon span straddles the provisional cut exactly; the crucial retreat is tiny beside the long key, and narration properly qualifies bounded lookback.
fix: Detail inset — “Moving the cut back one token preserves quote-colon”: magnify the last two bytes and slide the cut left while keeping the four committed spans fixed.
