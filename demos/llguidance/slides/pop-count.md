### Pop only the bytes that actually landed {#pop-count}

#### Summary

Back at [12, count only speculative bytes. The stored rewind k assumes the last push succeeded. After ,4 keep the comma for its sibling. After ,] discard just the comma: ] never landed.

#### Keywords

llguidance, trie, pop count

#### Captions

- A successful interior node descends without a rewind, even when that node also marks a token.
- On success at a leaf, k counts the bytes from the pushed leaf back to the parent of the next node in traversal order.
- A failed edge advances the array cursor by the subtree span and rewinds k minus one bytes, since the failing byte was never pushed.
- The implementation schedules that rewind for the start of the next iteration.

#### Reading

[
  {
    "type": "text",
    "text": "Back at [12, count only speculative bytes. The stored rewind k assumes the last push succeeded."
  },
  {
    "type": "table",
    "caption": "Pop only the bytes that actually landed",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "1  ·  3",
        "push 3  →  interior",
        "pop 0  →  2"
      ],
      [
        "4  ·  3,4]",
        "push ]  →  leaf   k = 4",
        "pop 4  →  5"
      ],
      [
        "6  ·  ,4",
        "push 4  →  leaf   k = 1",
        "pop 1  →  7"
      ],
      [
        "7  ·  ,]",
        "fail ]  →  skip   k = 2",
        "pop 2 − 1  →  8"
      ]
    ]
  },
  {
    "type": "text",
    "text": "After ,4 keep the comma for its sibling. After ,] discard just the comma: ] never landed."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
