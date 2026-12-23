### Rejecting a comma skips three slots {#flat-walk}

#### Summary

Lay out the trie in depth-first order. Change the committed prefix from '[12' to '[': a number must come first. The span includes the rejected node. Jump from 5 to 8 without testing either child.

#### Keywords

llguidance, trie, flat walk

#### Captions

- The displayed paths identify nodes; each node stores its incoming byte rather than a copy of that whole path.
- For example, just after the opening bracket a number must begin, so the entire comma subtree can be skipped.
- After [12 all three first bytes survive, so the walk must actually inspect their children.

#### Reading

[
  {
    "type": "text",
    "text": "Lay out the trie in depth-first order. Change the committed prefix from '[12' to '[': a number must come first."
  },
  {
    "type": "table",
    "caption": "Rejecting a comma skips three slots",
    "columns": [
      "index",
      "path from root",
      "span at first index"
    ],
    "rows": [
      [
        "0",
        "ε",
        "10 nodes"
      ],
      [
        "1 → 4",
        "3   3,   3,4   3,4]",
        "4 nodes"
      ],
      [
        "5 → 7",
        ",   ,4   ,]",
        "3 nodes"
      ],
      [
        "8 → 9",
        "]   ]0",
        "2 nodes"
      ]
    ]
  },
  {
    "type": "text",
    "text": "The span includes the rejected node. Jump from 5 to 8 without testing either child."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
