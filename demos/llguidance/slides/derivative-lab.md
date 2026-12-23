### Both tags accept if. Only ID accepts ifx. {#derivative-lab}

#### Summary

IF = 'if', L = [a-z], ID = L+. Feed i, f, x, then !. Double rings accept ε; a cross means the residual is empty. Pure derivatives track one lexeme. The lexer’s boundary policy decides when to end it.

#### Keywords

llguidance, lexer, derivative lab

#### Captions

- The two indexed regexes start together. A surviving tag has a nonempty residual language; an accepting tag also admits the empty suffix.
- After i, IF still needs f, while ID already accepts. After if, the residuals are ε for IF and [a-z]* for ID.
- One more letter kills IF but preserves ID. An exclamation mark kills both, and no further byte can revive an empty derivative.
- This lab never starts a new lexeme. An operational lexer might end a lexeme before punctuation and process that byte in a new context instead.

#### Reading

[
  {
    "type": "text",
    "text": "IF = 'if', L = [a-z], ID = L+. Feed i, f, x, then !. Double rings accept ε; a cross means the residual is empty."
  },
  {
    "type": "table",
    "caption": "Both tags accept if. Only ID accepts ifx.",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Start · ε",
        "Live {IF, ID}",
        "Accept ∅"
      ],
      [
        "i",
        "Live {IF, ID}",
        "Accept {ID}"
      ],
      [
        "if",
        "Live {IF, ID}",
        "Accept {IF, ID}"
      ],
      [
        "ifx",
        "Live {ID}",
        "Accept {ID}"
      ],
      [
        "ifx!",
        "Live ∅",
        "Accept ∅"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Pure derivatives track one lexeme. The lexer’s boundary policy decides when to end it."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:live-simulation
composition: sequential
animation: custom:live-simulation

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 9891cf41cda8
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The unequal lengths of the two accepting tracks show the surviving ID; the completed example and reset readout describe different moments.
fix: Live simulation — “The x kills IF but keeps ID”: mark the current input column across both tracks and distinguish preview from live state.
