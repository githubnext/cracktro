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

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 525158836acd
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The fork reunites at one empty quotient despite different intermediate acceptance; the caption explains why no subsequent derivative can recover.
fix: Path tracing — “A legal first byte cannot save either token”: trace both second bytes into the same sink and add its all-byte self-loop.
