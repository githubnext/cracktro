### 123 and 12 can share one speculative row {#row-reuse}

#### Summary

Start at '[12'. Try '3,4]', rewind, then try ',4'. In both trials the comma ends a number with lexeme ID N. Speculative scans compare lexeme IDs, not digit strings. An invalid slot or a different ID requires a fresh scan.

#### Keywords

llguidance, earley, row reuse

#### Captions

- Here r denotes the chart row after the opening bracket, while the lexer holds the digits of the unfinished number.
- On the second branch the parser can reuse the next row only if it is still in the valid range and the scanned lexeme index agrees.
- This shortcut applies to speculative scans, not definitive consumption of a sampled token; it is not a global cache keyed by terminal name.

#### Reading

[
  {
    "type": "text",
    "text": "Start at '[12'. Try '3,4]', rewind, then try ',4'. In both trials the comma ends a number with lexeme ID N."
  },
  {
    "type": "table",
    "caption": "123 and 12 can share one speculative row",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "1 · trial A",
        "123 → scan N",
        "build row r + 1"
      ],
      [
        "2 · rewind",
        "active row → r",
        "retain row r + 1"
      ],
      [
        "3 · trial B",
        "12 → scan N",
        "check the retained row"
      ],
      [
        "4 · reuse",
        "valid slot and same ID",
        "advance to r + 1"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Speculative scans compare lexeme IDs, not digit strings. An invalid slot or a different ID requires a fresh scan."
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

total: 90.9
scores: thesis 3, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 7c67b6e04ab4
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The pointer returns while N stays put, making retention clear; the reuse ring borrows the earlier accepting-state convention even though the list is unfinished.
fix: Transition diagram — “Rewinding preserves a reusable N row”: merge the digit paths into a rectangular r+1 slot with a validity check rather than an acceptance ring.
