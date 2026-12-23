### Complement does not flip prefix bits {#complement-domain}

#### Summary

LLGuidance complements over all byte strings. P(L) denotes the prefixes of words in L. Bytes are hex. P(~L) ≠ ~P(L) in general: 61 belongs to both P(A) and P(~A).

#### Keywords

llguidance, complement, complement domain

#### Captions

- In a Lark terminal definition, write the intersection and complement operators outside the regex delimiters.
- The empty suffix completes 61 in A, while the stray continuation byte 80 completes it in the byte complement.
- Negating the prefix mask for A would therefore discard a viable first byte for ~A.
- Intersecting with U rules out every malformed completion, and every valid completion still contains the initial 'a'.

#### Reading

[
  {
    "type": "text",
    "text": "LLGuidance complements over all byte strings. P(L) denotes the prefixes of words in L. Bytes are hex."
  },
  {
    "type": "table",
    "caption": "Complement does not flip prefix bits",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "U",
        "/(?s:.*)/",
        "all valid UTF-8"
      ],
      [
        "A",
        "/(?s:.*)a(?s:.*)/",
        "valid UTF-8 with 'a'"
      ],
      [
        "61 · 'a'",
        "61 ∈ A, so 61 ∉ ~A",
        "cannot stop in ~A"
      ],
      [
        "61 80",
        "invalid UTF-8, so 61 80 ∈ ~A",
        "61 ∈ P(~A)"
      ],
      [
        "U & ~A",
        "valid UTF-8 without 'a'",
        "61 has no completion"
      ]
    ]
  },
  {
    "type": "text",
    "text": "P(~L) ≠ ~P(L) in general: 61 belongs to both P(A) and P(~A)."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
