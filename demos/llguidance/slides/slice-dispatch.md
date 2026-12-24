### Each handled child shrinks the walk {#slice-dispatch}

#### Summary

Hatching shows the trie walk left at V. Count a child as handled even if only a descendant qualified in bulk. With both W and A handled, skip their union. The shared space sets one bit: 1 OR 1 = 1.

#### Keywords

llguidance, rust, slice dispatch

#### Captions

- For a lone literal xyz there is no repeat-bearing lexeme to prove a slice against, so failure propagates to the root and the ordinary trie tests the vocabulary.
- For the two-hit example, suppose separate active lexemes match whitespace runs and plain runs, and both checks succeed; a shared space ID is harmless because OR is idempotent.
- In the general multiple-hit case the code first walks any unhandled child tries, then the parent trie with every child removed.
- A direct match at any node instead ORs its trimmed inclusive mask and returns immediately without testing descendants.

#### Reading

[
  {
    "type": "text",
    "text": "Hatching shows the trie walk left at V. Count a child as handled even if only a descendant qualified in bulk."
  },
  {
    "type": "table",
    "caption": "Each handled child shrinks the walk",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "0  ·  literal xyz",
        "neither W nor A handled",
        "walk V"
      ],
      [
        "1  ·  bounded string",
        "A handled via D",
        "walk V ∖ A"
      ],
      [
        "2  ·  W or Y+",
        "OR W and A",
        "walk V ∖ (W ∪ A)"
      ],
      [
        "shared space",
        "bit 1 OR bit 1",
        "bit 1"
      ]
    ]
  },
  {
    "type": "text",
    "text": "With both W and A handled, skip their union. The shared space sets one bit: 1 OR 1 = 1."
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
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: b69a4920bc94
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Successive cutouts make the three dispatch cases inspectable; strict shrinkage is not guaranteed for arbitrary overlapping masks and the heading omits that this is remaining root work.
fix: Small multiples — “The root walk excludes the union of handled children”: keep space marked in all three panels and distinguish remaining IDs from total cost.
