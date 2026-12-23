### A comma blocks ']' until another N scans {#contextual-lexer}

#### Summary

Each set gives the fresh lexer entries after closure. At E₂, take the comma branch. When can the list close again? E₃ requires a number. Once it scans, E₄ offers the same two exits as E₂: comma or close.

#### Keywords

llguidance, parser, contextual lexer

#### Captions

- Follow the scans across the top. E₀ requires an opening bracket, then E₁ requires a number.
- At E₂ the bracket track begins. Both a comma and a close can start here. Predict what happens if we scan the comma.
- The gap at E₃ marks the missing close. Only N can start, so a closing bracket would fail.
- After another number scans, the nullable tail restores the close at E₄. These sets describe fresh lexer entries, not digits extending an active number.

#### Reading

[
  {
    "type": "text",
    "text": "Each set gives the fresh lexer entries after closure. At E₂, take the comma branch. When can the list close again?"
  },
  {
    "type": "table",
    "caption": "A comma blocks ']' until another N scans",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "E₀ · start",
        "S → • '[' N T ']'",
        "{'['}"
      ],
      [
        "E₁ · after '['",
        "S → '[' • N T ']'",
        "{N}"
      ],
      [
        "E₂ · after N",
        "T → • ',' N T  or  S → … • ']'",
        "{',', ']'}"
      ],
      [
        "E₃ · after ','",
        "T → ',' • N T",
        "{N}"
      ],
      [
        "E₄ · after N",
        "T → ',' N • T",
        "{',', ']'}"
      ]
    ]
  },
  {
    "type": "text",
    "text": "E₃ requires a number. Once it scans, E₄ offers the same two exits as E₂: comma or close."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
