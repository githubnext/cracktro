### One slice adds four bits, not five {#dense-slices}

#### Summary

Y excludes double quotes, backslashes and ASCII controls. A proof covers all five short runs, but the prior mask already admits blue. One bitwise OR adds IDs 0, 1, 5 and 6. The quote stays set, and blue stays set once. Without a proof, walk the slice’s trie.

#### Keywords

llguidance, slices, dense slices

#### Captions

- For this example Y excludes the double quote, backslash, ASCII control codes through 0x1F, and DEL.
- In this simplified documentation example the first matching regex claims each token, so the groups are disjoint. The pinned Rust code instead builds a hierarchy with overlapping masks.
- The ordered cutoffs let a short slice qualify for a bounded string even when the longer slices cannot.

#### Reading

[
  {
    "type": "text",
    "text": "Y excludes double quotes, backslashes and ASCII controls. A proof covers all five short runs, but the prior mask already admits blue."
  },
  {
    "type": "table",
    "caption": "One slice adds four bits, not five",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "plain class Y",
        "exclude \" and \\ and ASCII controls",
        "e.g. letters"
      ],
      [
        "slice 1",
        "Y{1,10}",
        "turtle"
      ],
      [
        "slice 2",
        "Y{1,30}  minus prior IDs",
        "11–30 characters"
      ],
      [
        "slice 3",
        "Y+  minus prior IDs",
        "31+ characters"
      ],
      [
        "remainder",
        "all unclaimed IDs",
        "quotes, escapes, …"
      ],
      [
        "slice mask",
        "a, turtle, blue, cat, bird",
        "1101011"
      ],
      [
        "prior mask",
        "quote, blue",
        "0011000"
      ],
      [
        "bitwise OR",
        "blue overlaps; quote stays set",
        "1111011"
      ]
    ]
  },
  {
    "type": "text",
    "text": "One bitwise OR adds IDs 0, 1, 5 and 6. The quote stays set, and blue stays set once. Without a proof, walk the slice’s trie."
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

total: 95.5
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 6592da742aa5
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The five-toothed comb striking four new bits and one already-ringed bit makes OR tangible; the row of additions duplicates what the teeth show.
fix: Direct annotation — “Five slice hits set only four new bits”: retain the comb, label the overlap at blue once and remove the four +1 labels.
