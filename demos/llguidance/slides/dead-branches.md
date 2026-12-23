### Both second bytes empty the quotient {#dead-branches}

#### Summary

Restart at '[12' for each probe. Both first bytes are legal, but neither second byte can be repaired. A live intermediate prefix cannot rescue a dead token. Even acceptance can disappear.

#### Keywords

llguidance, trace, dead branches

#### Captions

- After the comma there is an obligation to consume a digit before the list can close.
- After the bracket the only legal suffix is the empty word, since the grammar permits exactly one list.
- Once the quotient is empty, every further derivative stays empty, so neither candidate has a suffix witness.

#### Reading

[
  {
    "type": "text",
    "text": "Restart at '[12' for each probe. Both first bytes are legal, but neither second byte can be repaired."
  },
  {
    "type": "table",
    "caption": "Both second bytes empty the quotient",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "',]' · byte 1",
        "'[12,' → expect N",
        "witness '0]'"
      ],
      [
        "',]' · byte 2",
        "'[12,]' → no digit",
        "Q = ∅"
      ],
      [
        "']0' · byte 1",
        "'[12]' → S complete",
        "Q = {ε}"
      ],
      [
        "']0' · byte 2",
        "'[12]0' → extra byte",
        "Q = ∅"
      ]
    ]
  },
  {
    "type": "text",
    "text": "A live intermediate prefix cannot rescue a dead token. Even acceptance can disappear."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
