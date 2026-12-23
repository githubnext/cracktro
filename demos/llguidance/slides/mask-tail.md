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
