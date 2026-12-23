### One proof enables a whole slice {#dense-slices}

#### Summary

Y excludes double quotes, backslashes and ASCII controls. If every short run can continue, which IDs will the proof add? OR sets IDs 0, 1, 5 and 6. It keeps the prior quote bit and counts blue just once. Without a proof, walk the slice’s trie.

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
    "text": "Y excludes double quotes, backslashes and ASCII controls. If every short run can continue, which IDs will the proof add?"
  },
  {
    "type": "table",
    "caption": "One proof enables a whole slice",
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
      ]
    ]
  },
  {
    "type": "text",
    "text": "OR sets IDs 0, 1, 5 and 6. It keeps the prior quote bit and counts blue just once. Without a proof, walk the slice’s trie."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
