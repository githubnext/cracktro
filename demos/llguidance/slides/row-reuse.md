### Rewind leaves a reusable N row behind {#row-reuse}

#### Summary

From '[12', try '3,4]' and then ',4'. Watch the active row move back while the chart retains the first scan. Speculative scans compare lexeme IDs, not digit strings. An invalid slot or a different ID requires a fresh scan.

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
    "text": "From '[12', try '3,4]' and then ',4'. Watch the active row move back while the chart retains the first scan."
  },
  {
    "type": "table",
    "caption": "Rewind leaves a reusable N row behind",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "trial A",
        "123  →  scan N",
        "build row r + 1"
      ],
      [
        "rewind",
        "active row  →  r",
        "retain valid suffix"
      ],
      [
        "trial B",
        "12   →  scan N",
        "reuse row r + 1"
      ],
      [
        "cache miss",
        "invalid slot or different ID",
        "scan afresh"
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
