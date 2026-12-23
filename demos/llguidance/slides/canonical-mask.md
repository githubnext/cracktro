### Default forcing omits valid ID 261 {#canonical-mask}

#### Summary

LLMatcher 1.3.0 · At '[[x', both modes validate ID 261 for ']]'. The toy encoder spells those same bytes as two copies of ID 93. Default forcing offers only 93. With no_forcing, the sampler can start with 93 or 261.

#### Keywords

llguidance, measured, canonical mask, show evidence

#### Captions

- We added one ID to the list replay’s 261-entry vocabulary. This time a zero bit has no dead byte to explain it.
- The two outstanding calls fix both closes. Fast-forward uses the encoder’s split, so the default mask can return a singleton before any trie walk.
- Turning off forcing restores the combined token without changing the grammar. When we do need the walk, how many times must we test a shared first byte?

#### Reading

[
  {
    "type": "text",
    "text": "LLMatcher 1.3.0 · At '[[x', both modes validate ID 261 for ']]'. The toy encoder spells those same bytes as two copies of ID 93."
  },
  {
    "type": "table",
    "caption": "Default forcing omits valid ID 261",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Validation",
        "validate_tokens([261])",
        "1 token valid"
      ],
      [
        "Forced path",
        "compute_ff_tokens()",
        "[93,93]"
      ],
      [
        "Default",
        "compute_bitmask()",
        "only 93"
      ],
      [
        "no_forcing",
        "compute_bitmask()",
        "93 and 261"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Default forcing offers only 93. With no_forcing, the sampler can start with 93 or 261."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: b7f0ad740482
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: One span under two 93s makes a convincing controlled replay, but three API labels compete with the single omitted option.
fix: Direct annotation — “Forcing keeps 93 and drops the equally valid 261”: put both first-ID sets against the aligned spans and move API details into evidence.
