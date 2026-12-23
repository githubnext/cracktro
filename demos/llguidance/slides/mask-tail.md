### 1.6% of masks take 24% of mask time {#mask-tail}

#### Summary

Published MaskBench sample · about two million masks. Follow the two higher-density groups where slicing did not apply. Shares are rounded. Profile by mask density and slice use. These groups show where time went, not a speedup.

#### Keywords

llguidance, cost, mask tail, show evidence

#### Captions

- The replay compared bits. Here we count masks, then weight those same masks by compute time.
- Follow the densest unsliced group alone: half a percent of masks accounts for thirteen percent of mask time. Unsliced does not mean the option was disabled.
- A slice proof lets us skip work while preserving the mask. Can we also skip sampling when the next bytes are certain?

#### Reading

[
  {
    "type": "text",
    "text": "Published MaskBench sample · about two million masks. Follow the two higher-density groups where slicing did not apply. Shares are rounded."
  },
  {
    "type": "table",
    "caption": "1.6% of masks take 24% of mask time",
    "columns": [
      "unsliced",
      "share of masks",
      "share of time"
    ],
    "rows": [
      [
        "2–85%",
        "1.1%",
        "11.0%"
      ],
      [
        "85%+",
        "0.5%",
        "13.0%"
      ],
      [
        "combined",
        "1.6%",
        "24.0%"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Profile by mask density and slice use. These groups show where time went, not a speedup."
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

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: bf5ec9b18770
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: A tiny two-color stub fans into nearly a quarter of all time on one scale; captions rule out speedup and distinguish unsliced from disabled.
fix: Aligned bars — “Two unsliced groups consume nearly a quarter of mask time”: label the narrow segments with leaders and use unsliced consistently instead of full.
