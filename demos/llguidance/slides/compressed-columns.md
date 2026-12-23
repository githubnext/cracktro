### Equivalent bytes share one allocated column {#compressed-columns}

#### Summary

RegexVec allocates a full row in Vec<StateID> for each new live state. Here no regex distinguishes the digits. Compression narrows each row. Laziness postpones computing its targets, not allocating its cells.

#### Keywords

llguidance, lexer, compressed columns

#### Captions

- Alphabet classes come from the expression set, not just the alternatives active in the current row.
- If no expression distinguishes two digits, they share a column even though the input still contains their original byte values.
- The table holds successor IDs; a parallel state_descs vector holds per-state metadata rather than duplicating it in every cell.
- The reserved DEAD and MISSING rows are initialized to lead to DEAD, unlike a newly discovered live row.

#### Reading

[
  {
    "type": "text",
    "text": "RegexVec allocates a full row in Vec<StateID> for each new live state. Here no regex distinguishes the digits."
  },
  {
    "type": "table",
    "caption": "Equivalent bytes share one allocated column",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Regex roots",
        "AlphabetInfo::from_exprset",
        "A = alpha.len()"
      ],
      [
        "New live state q",
        "append A × StateID::MISSING",
        "one contiguous row"
      ],
      [
        "Byte b",
        "i = alpha.map_state(q, b)",
        "row q · class of b"
      ],
      [
        "Table read",
        "state_table[i]",
        "MISSING or target ID"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Compression narrows each row. Laziness postpones computing its targets, not allocating its cells."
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
fingerprint: 37689caaccc5
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Ten digit paths converge into one reserved cell, separating alphabet compression from delayed target computation in a single shape.
fix: Convergence diagram — “Ten digits share one reserved slot”: retain the fan above the cell when the next slide writes q.
