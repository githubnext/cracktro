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

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: c3a629fcc76e
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The fork proves overlap with two witnesses, but the barrier on 80 alone illustrates only one failed suffix; the caption carries the universal argument for the guard.
fix: Progressive reveal — “61 can start both A and its byte complement”: split all suffixes into valid and malformed paths and block each at its own failed condition.
