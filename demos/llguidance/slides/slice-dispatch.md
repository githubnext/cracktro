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
