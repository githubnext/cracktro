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

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 80c50f76f6f2
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The blocked stop and completed digit path distinguish nullability from nonemptiness; the two formulas and forcing caveat compete with that contrast.
fix: Branching paths — “A digit can continue where EOS cannot”: place each predicate directly at its branch end.
