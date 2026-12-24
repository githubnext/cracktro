### The 60 µs mean hides costly masks {#maskbench}

#### Summary

MaskBench measured sample: about two million masks. Density is the fraction of vocabulary IDs allowed. Dense unsliced masks averaged 1,577 µs but made up just 0.5% of the sample. The sliced group contains different masks.

#### Keywords

llguidance, cost, maskbench, show evidence

#### Captions

- These are the project’s published MaskBench measurements at the pinned revision, not a new run or end-to-end model latency.
- The dense categories contain different masks. Dividing their means would not give a controlled speedup.
- The reported overall mean uses the underlying observations rather than the rounded category shares shown here.

#### Reading

[
  {
    "type": "text",
    "text": "MaskBench measured sample: about two million masks. Density is the fraction of vocabulary IDs allowed."
  },
  {
    "type": "table",
    "caption": "The 60 µs mean hides costly masks",
    "columns": [
      "density",
      "share of masks",
      "mean µs / mask"
    ],
    "rows": [
      [
        "0–2%   unsliced",
        "44.6%",
        "28"
      ],
      [
        "2–85%  unsliced",
        "1.1%",
        "576"
      ],
      [
        "85%+   unsliced",
        "0.5%",
        "1,577"
      ],
      [
        "85%+   sliced",
        "53.8%",
        "61"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Dense unsliced masks averaged 1,577 µs but made up just 0.5% of the sample. The sliced group contains different masks."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart
composition: sequential
animation: progressive-reveal

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 8246fbb4a811
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The nearly invisible frequency bar faces the longest latency stem; source, sample and the warning against paired speedup support the comparison, though four rows compete.
fix: Direct annotation — “The rarest group averages 1,577 µs against 60 µs overall”: link the 0.5% sliver to its distant dot and mute the comparison rows.
