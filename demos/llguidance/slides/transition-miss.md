### A digit miss writes q back into its own row {#transition-miss}

#### Summary

State q holds (N, D*). Follow the first '3' through the derivative cache. Which work disappears on the next '3'? MISSING means uncomputed. DEAD is a computed answer, and the table can reuse it.

#### Keywords

llguidance, lexer, transition miss

#### Captions

- For ordinary regexes, transition_inner asks DerivCache for each active derivative and uses a fuel-limited relevance check to discard empty languages.
- The surviving lexeme and expression IDs form a flat sequence of u32 pairs that VecHashCons interns as a state.
- Only a genuinely new state needs a descriptor and a fresh transition row; this self-loop needs neither.
- Any non-MISSING cell bypasses even the per-expression caches, including a DEAD result on a different edge.

#### Reading

[
  {
    "type": "text",
    "text": "State q holds (N, D*). Follow the first '3' through the derivative cache. Which work disappears on the next '3'?"
  },
  {
    "type": "table",
    "caption": "A digit miss writes q back into its own row",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Miss · '3'",
        "transition_inner → ∂₃D* = D*",
        "nonempty: retain N"
      ],
      [
        "Intern",
        "rx_sets.insert([N, id(D*)])",
        "existing state q"
      ],
      [
        "Publish",
        "state_table[i] ← q",
        "no new row"
      ],
      [
        "Hit · '3'",
        "state_table[i] → q",
        "skip derivative loop"
      ],
      [
        "Hit · DEAD",
        "cached empty successor",
        "also skip the loop"
      ]
    ]
  },
  {
    "type": "text",
    "text": "MISSING means uncomputed. DEAD is a computed answer, and the table can reuse it."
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

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 5ad6ace9e376
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The return path into the same cell explains reuse; the separate DEAD hit and several cache names dilute the first-versus-next comparison.
fix: Path tracing — “The second digit skips derivation”: trace the miss loop, then the short hit, and reserve DEAD for the comma transition.
