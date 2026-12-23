### Sibling masks can share token IDs {#slice-tree}

#### Summary

Rust nests masks by regex inclusion. Inside vocabulary V, whitespace W overlaps the plain runs A without containing them. A space belongs to both siblings. The ID for turtle belongs to D, B and A, but not W.

#### Keywords

llguidance, rust, slice tree

#### Captions

- At construction the slicer checks pairwise regex inclusion, adds an all-vocabulary root and arranges the slices by containment.
- Each nonroot mask includes every nonempty token spelling that matches its own regex, independently of the other masks.
- Whitespace W also admits a raw newline, which Y excludes, so neither W nor A contains the other.
- Each node prepares a full trie, a trie excluding all children, and one trie per child excluding just that child.

#### Reading

[
  {
    "type": "text",
    "text": "Rust nests masks by regex inclusion. Inside vocabulary V, whitespace W overlaps the plain runs A without containing them."
  },
  {
    "type": "table",
    "caption": "Sibling masks can share token IDs",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "root V",
        "all vocabulary IDs",
        "turtle ∈ V"
      ],
      [
        "├─ W",
        "[ \\n\\r\\t]+",
        "turtle ∉ W"
      ],
      [
        "└─ A",
        "Y+",
        "turtle ∈ A"
      ],
      [
        "   └─ B",
        "Y{1,30}",
        "turtle ∈ B"
      ],
      [
        "      └─ D",
        "Y{1,10}",
        "turtle ∈ D"
      ]
    ]
  },
  {
    "type": "text",
    "text": "A space belongs to both siblings. The ID for turtle belongs to D, B and A, but not W."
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

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: cb404a7e300b
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Space lands in both siblings and newline outside A, a constructive noncontainment proof; the unexplained stair arrow distracts from the intersection.
fix: Set diagram — “A space token belongs to both sibling masks”: spotlight space in the intersection and replace the stair arrow with exclusive witnesses on either side.
