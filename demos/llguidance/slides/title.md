### One extra byte can veto a token {#title}

#### Summary

After '[12', which token can finish exactly one number list: ']' or ']0'? If a token passes validation, must LLGuidance let the sampler choose it?

#### Keywords

llguidance, mask, title

#### Captions

- In our toy vocabulary each candidate is a single ID. The sampler cannot take just the bracket from the longer token.
- Now predict whether a valid ID can ever get a zero bit. Would you give the same answer with no_forcing and with default forcing?
- Start with the grammar alone. What suffix would prove that a token can still lead to a complete list?

#### Reading

[
  {
    "type": "text",
    "text": "After '[12', which token can finish exactly one number list: ']' or ']0'?"
  },
  {
    "type": "table",
    "caption": "One extra byte can veto a token",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Number list",
        "prefix '[12'",
        "next token?"
      ],
      [
        "']'",
        "'[12]' → complete",
        "1  keep"
      ],
      [
        "']0'",
        "'[12]' → stray '0'",
        "0  block"
      ]
    ]
  },
  {
    "type": "text",
    "text": "If a token passes validation, must LLGuidance let the sampler choose it?"
  }
]

#### Visualization

slide-type: title
