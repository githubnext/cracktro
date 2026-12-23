### Matching does not force emission {#state-descriptor}

#### Summary

Compare three isolated StateDesc examples for ordinary greedy lexemes. Which matches can still grow? The comma must end. The number merely can end. Both match, but only one emits immediately.

#### Keywords

llguidance, lexer, state descriptor

#### Captions

- Each example isolates one active lexeme; possible is a LexemeSet bitset containing every surviving index, including a match that cannot grow.
- For ordinary regexes, compute_state_desc adds nullable entries to greedy_accepting, whose MatchingLexemes representation stores one or two IDs inline.
- Despite its name, lazy_accepting can also carry greedy matches when all alternatives force the end of the lexeme.
- A nonempty immediate set marks the returned StateID so Lexer::advance can detect it without searching the vector.

#### Reading

[
  {
    "type": "text",
    "text": "Compare three isolated StateDesc examples for ordinary greedy lexemes. Which matches can still grow?"
  },
  {
    "type": "table",
    "caption": "Matching does not force emission",
    "columns": [
      "Residual",
      "possible │ greedy_accepting",
      "lazy_accepting"
    ],
    "rows": [
      [
        "N · D+",
        "{N} │ ∅",
        "∅"
      ],
      [
        "N · D*",
        "{N} │ {N}",
        "∅"
      ],
      [
        "Comma C · {ε}",
        "{C} │ {C}",
        "{C} · forced end"
      ]
    ]
  },
  {
    "type": "text",
    "text": "The comma must end. The number merely can end. Both match, but only one emits immediately."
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
fingerprint: e4343ef5d4d5
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Nested contours express inclusion for these ordinary greedy cases, but the examples are separate states and can read as one descriptor.
fix: Nested sets — “Only the comma must emit now”: label the contours as predicates over isolated cases and explicitly mark growth on D*.
