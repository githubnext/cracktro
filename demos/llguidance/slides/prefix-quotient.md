### Tokens need a witness; EOS needs ε {#prefix-quotient}

#### Summary

Q(p) = p⁻¹L = {z | pz ∈ L}. With no_forcing, can we stop at '[12'? Can we sample '3'? Keep t iff Q(pb) = b⁻¹Q(p) ≠ ∅. Allow EOS iff ε ∈ Q(p). Default forcing can narrow the mask.

#### Keywords

llguidance, contract, prefix quotient

#### Captions

- This is the grammar-only test for ordinary byte tokens with unrestricted continuation length and byte coverage; default forcing can narrow the sampling mask.
- Equivalently, the extended prefix must belong to the prefix closure of L, not necessarily to L itself.
- End of sequence is a separate control decision, not an ordinary token whose payload happens to be empty.

#### Reading

[
  {
    "type": "text",
    "text": "Q(p) = p⁻¹L = {z | pz ∈ L}. With no_forcing, can we stop at '[12'? Can we sample '3'?"
  },
  {
    "type": "table",
    "caption": "Tokens need a witness; EOS needs ε",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Residual",
        "Q(p) = {z | pz ∈ L}",
        "p⁻¹L"
      ],
      [
        "Token t",
        "b = bytes(t)",
        "Q(pb) = b⁻¹Q(p)"
      ],
      [
        "Keep t",
        "∃z : pbz ∈ L",
        "Q(pb) ≠ ∅"
      ],
      [
        "End of sequence",
        "p ∈ L",
        "EOS ⇔ ε ∈ Q(p)"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Keep t iff Q(pb) = b⁻¹Q(p) ≠ ∅. Allow EOS iff ε ∈ Q(p). Default forcing can narrow the mask."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
