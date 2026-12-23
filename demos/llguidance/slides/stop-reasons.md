### A viable prefix is not a return value {#stop-reasons}

#### Summary

The parser still allows a closing bracket. Does the caller have a list if the token budget runs out before it arrives? Check completion before returning a value. Preserve the stop reason when a limit or cancellation interrupts the parse.

#### Keywords

llguidance, runtime, stop reasons

#### Captions

- The grammar allows the prefix [12 because it has continuations, not because it is already a complete list.
- The token parser reports operational stops separately from normal completion, including cancellation and exhaustion of the total token allowance.
- An integration should preserve those reasons rather than treating a truncated buffer as a successful structured result.

#### Reading

[
  {
    "type": "text",
    "text": "The parser still allows a closing bracket. Does the caller have a list if the token budget runs out before it arrives?"
  },
  {
    "type": "table",
    "caption": "A viable prefix is not a return value",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "completed list",
        "[12]  +  accepted EOS",
        "EndOfSentence"
      ],
      [
        "token cap",
        "[12  +  no budget left",
        "MaxTokensTotal"
      ],
      [
        "complexity limit",
        "parser cannot finish the step",
        "ParserTooComplex"
      ],
      [
        "cancellation",
        "caller interrupts generation",
        "Cancelled"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Check completion before returning a value. Preserve the stop reason when a limit or cancellation interrupts the parse."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
