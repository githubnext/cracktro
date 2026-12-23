### At '[12' only the number can stop {#nullable-number}

#### Summary

Let D = [0-9] and N = D+. Predict what another digit, a comma or a closing bracket would do. A comma kills the number derivative, not the list. The parser can scan 12 and start the next lexeme.

#### Keywords

llguidance, lexer, nullable number

#### Captions

- Here nullable refers to the current derivative, not to the original nonempty number language.
- The residual D* contains both the empty word and nonempty digit strings, so acceptance does not force a cut.
- A comma kills the number derivative but can begin the next lexeme because the preceding residual accepted.
- The whole list therefore remains viable after '[12,' even though the number alone cannot consume that comma.

#### Reading

[
  {
    "type": "text",
    "text": "Let D = [0-9] and N = D+. Predict what another digit, a comma or a closing bracket would do."
  },
  {
    "type": "table",
    "caption": "At '[12' only the number can stop",
    "columns": [
      "Number bytes",
      "Residual of N",
      "live / nullable"
    ],
    "rows": [
      [
        "ε",
        "D+",
        "yes / no"
      ],
      [
        "'12'",
        "D*",
        "yes / yes"
      ],
      [
        "'123'",
        "D*",
        "yes / yes"
      ],
      [
        "'12,'",
        "∅",
        "no / no"
      ]
    ]
  },
  {
    "type": "text",
    "text": "A comma kills the number derivative, not the list. The parser can scan 12 and start the next lexeme."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
