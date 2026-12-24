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

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 5c46ad6f4152
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: An endpoint on an internal node explains reuse, but comma’s two depth-two children sit almost a column beyond their peers, obscuring byte depth.
fix: Node-link diagram — “Six tokens need only three first-byte tests”: align nodes by depth and trace through the 3 endpoint to the longer token.
