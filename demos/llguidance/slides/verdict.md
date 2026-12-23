### A valid token can have a zero bit {#verdict}

#### Summary

After '[12', the extra zero kills ']0'. After '[[x', both closes in ']]' are legal, yet default forcing omits their combined ID. At '[[x', ID 261 validates in both modes. Its bit is 1 with no_forcing and 0 by default.

#### Keywords

llguidance, verdict

#### Captions

- The list ends at the bracket. No suffix can repair the extra zero, and that dead edge cannot invalidate the shorter token.
- In the nested example the bytes are mandatory. Only the split changes: the default encoder path starts with a single bracket, ID 93.
- When a bit is missing, ask two questions. Do the token’s bytes leave a completion? Does the sampling policy offer that ID?

#### Reading

[
  {
    "type": "text",
    "text": "After '[12', the extra zero kills ']0'. After '[[x', both closes in ']]' are legal, yet default forcing omits their combined ID."
  },
  {
    "type": "table",
    "caption": "A valid token can have a zero bit",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "[12",
        "└─ ]●",
        "bit 1  ·  [12]"
      ],
      [
        "",
        "   └─ 0●",
        "bit 0  ·  [12]0"
      ],
      [
        "",
        "      ↑",
        "first dead edge"
      ]
    ]
  },
  {
    "type": "text",
    "text": "At '[[x', ID 261 validates in both modes. Its bit is 1 with no_forcing and 0 by default."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
