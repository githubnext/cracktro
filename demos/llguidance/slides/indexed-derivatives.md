### Equal residuals call for different scans {#indexed-derivatives}

#### Summary

After N, try each punctuation byte separately. Can Earley recover the terminal from the derivative of the union? Derive each (i,R) to (i,∂cR). Drop empty languages, but keep the tag on {ε}.

#### Keywords

llguidance, lexer, indexed derivatives

#### Captions

- Each regex denotes a language, and its derivative by c contains the suffixes that remain after consuming c.
- The two punctuation alternatives here are the fresh lexer state after the parser scans a number.
- An untagged union would leave the same accepting residual after either punctuation mark, although their parser transitions differ.
- LLGuidance caches transitions between indexed states and constructs missing transitions lazily.

#### Reading

[
  {
    "type": "text",
    "text": "After N, try each punctuation byte separately. Can Earley recover the terminal from the derivative of the union?"
  },
  {
    "type": "table",
    "caption": "Equal residuals call for different scans",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "After N",
        "R = {',', ']'}",
        "try either byte"
      ],
      [
        "Union",
        "∂',' R = ∂']' R = {ε}",
        "terminal unknown"
      ],
      [
        "Read ','",
        "∂',' {','} = {ε}; ∂',' {']'} = ∅",
        "scan C, expect N"
      ],
      [
        "Read ']'",
        "∂']' {']'} = {ε}; ∂']' {','} = ∅",
        "scan Z, list complete"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Derive each (i,R) to (i,∂cR). Drop empty languages, but keep the tag on {ε}."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
