### Of these three starts, only CE passes both tests {#complement-probe}

#### Summary

LLMatcher 1.3.0 · replay.py · no_forcing · default slices. Which first byte (hex) can meet both conditions? CE alone is incomplete. Appending B1 proves that a valid suffix exists, so the guarded mask keeps CE.

#### Keywords

llguidance, measured, complement probe, show evidence

#### Captions

- Each bit probes a separate first token at the empty prefix, not three successive transitions.
- For ~A, 61 needs a malformed extension to finish, whereas 80 already lies outside A.
- With the UTF-8 guard, neither first byte has a legal completion.
- CE survives both probes, but only the unguarded complement accepts CE alone.

#### Reading

[
  {
    "type": "text",
    "text": "LLMatcher 1.3.0 · replay.py · no_forcing · default slices. Which first byte (hex) can meet both conditions?"
  },
  {
    "type": "table",
    "caption": "Of these three starts, only CE passes both tests",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "~A",
        "111",
        "all three viable"
      ],
      [
        "U & ~A",
        "001",
        "only CE viable here"
      ],
      [
        "61 · 'a'",
        "every valid suffix keeps 'a'",
        "blocked by U & ~A"
      ],
      [
        "80",
        "cannot start valid UTF-8",
        "blocked by U & ~A"
      ],
      [
        "CE",
        "append B1 to form α",
        "viable, not complete"
      ]
    ]
  },
  {
    "type": "text",
    "text": "CE alone is incomplete. Appending B1 proves that a valid suffix exists, so the guarded mask keeps CE."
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

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 4b8b5dfae6b1
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: Two gates stop the first two tracks at different distances while CE gains B1 and emerges as α; this silhouette explains the measured 111-to-001 change without implying CE alone is valid UTF-8.
fix: Direct annotation — “Only CE has a valid a-free completion among these starts”: mark B1 as a suffix witness rather than another sampled first byte.
