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
