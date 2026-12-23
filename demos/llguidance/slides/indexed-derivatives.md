### The tag tells Earley which punctuation matched {#indexed-derivatives}

#### Summary

For each possible byte c, derive every (i,R) to (i,∂cR). Hide the tags: can you tell which scan follows? A union recognizes a match. Its surviving indices tell Earley which terminal matched.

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
    "text": "For each possible byte c, derive every (i,R) to (i,∂cR). Hide the tags: can you tell which scan follows?"
  },
  {
    "type": "table",
    "caption": "The tag tells Earley which punctuation matched",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "After a number",
        "{(C,','), (Z,']')}",
        "C comma · Z close"
      ],
      [
        "Read ','",
        "∂',' {','} = {ε}",
        "C survives"
      ],
      [
        "Same byte",
        "∂',' {']'} = ∅",
        "Z drops out"
      ],
      [
        "New state",
        "{(C,{ε})}",
        "scan C, not Z"
      ]
    ]
  },
  {
    "type": "text",
    "text": "A union recognizes a match. Its surviving indices tell Earley which terminal matched."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
