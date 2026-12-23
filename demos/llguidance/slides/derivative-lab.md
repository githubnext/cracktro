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
