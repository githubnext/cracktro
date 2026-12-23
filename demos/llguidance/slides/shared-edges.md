### Six candidates share three first bytes {#shared-edges}

#### Summary

Start at [12. A dot marks a token endpoint. The walk can keep going past a dot. The edge for 3 does double duty: it sets one bit and starts the path to another.

#### Keywords

llguidance, trie, shared edges

#### Captions

- The root stands for the recognizer state after the committed prefix [12, not for an empty input to the grammar.
- A comma is a viable transition even though our six-token vocabulary has no token consisting of just that comma.
- At the closing bracket we have the opposite situation: the token is legal, but no extra digit can follow the completed list.

#### Reading

[
  {
    "type": "text",
    "text": "Start at [12. A dot marks a token endpoint. The walk can keep going past a dot."
  },
  {
    "type": "table",
    "caption": "Six candidates share three first bytes",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "[12",
        "├─ 3● ─ , ─ 4 ─ ]●",
        "allow 3 and 3,4]"
      ],
      [
        "",
        "├─ , ┬─ 4●",
        "allow ,4"
      ],
      [
        "",
        "│    └─ ]●",
        "reject ,]"
      ],
      [
        "",
        "└─ ]● ─ 0●",
        "allow ]  ·  reject ]0"
      ]
    ]
  },
  {
    "type": "text",
    "text": "The edge for 3 does double duty: it sets one bit and starts the path to another."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
