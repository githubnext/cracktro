### Walk only the parent’s remainder {#slice-descent}

#### Summary

With 20 places left, neither A nor B fits in full. Descend to D, then test the remaining IDs on the way back up. Testing B ∖ D finishes all of B, including rejected IDs. A can now skip B, not just D.

#### Keywords

llguidance, rust, slice descent

#### Captions

- Assume an empty token-start prefix, an eligible lexer state and a successful proof for D; the example spellings stand for candidate token IDs.
- The wildcard root never matches directly, and neither unbounded A nor the 30-character B fits the residual string budget.
- On the way back up, each parent has one successful child and runs the prefiltered trie excluding that child, testing the remaining IDs rather than accepting them wholesale.
- The quote lies outside A, so the last walk still checks the token that can finish the string.

#### Reading

[
  {
    "type": "text",
    "text": "With 20 places left, neither A nor B fits in full. Descend to D, then test the remaining IDs on the way back up."
  },
  {
    "type": "table",
    "caption": "Walk only the parent’s remainder",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "V → W",
        "raw newline ∉ P(L)",
        "no proof"
      ],
      [
        "V → A → B",
        "a²¹ ∈ A and B, not P(L)",
        "descend twice"
      ],
      [
        "D",
        "Y{1,10} ⊆ P(L)",
        "OR D  ·  turtle ✓"
      ],
      [
        "B then A",
        "walk B ∖ D, then A ∖ B",
        "a¹⁵ ✓  ·  a²¹ ✗"
      ],
      [
        "V",
        "walk V ∖ A",
        "closing quote ✓"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Testing B ∖ D finishes all of B, including rejected IDs. A can now skip B, not just D."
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

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 48f7a2bce7c2
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The returning walk accounts for rejected IDs, but an unlabeled arrow replaces the space witness and the final V minus A test shows only quote, leaving newline unresolved visually.
fix: Progressive reveal — “Finishing B lets A skip all of B”: shade each exhausted region and resolve raw newline alongside quote in the last root walk.
