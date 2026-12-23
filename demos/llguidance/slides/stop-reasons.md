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

#### Rank

total: 87.9
scores: thesis 3, arc 2, focus 3, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 7e3501041cb6
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The dashed missing bracket distinguishes interruption from a value instantly, but the operational detour arrives abruptly after lookback and captions mostly restate the warning.
fix: Branching diagram — “A budget stop before ] leaves no list to return”: interrupt the decoding cursor one byte early and tie the absent bracket to the EOS test.
