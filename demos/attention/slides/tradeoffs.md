### A shorter path creates a longer pairwise table {#tradeoffs}

#### Summary

Self-attention enables parallel direct links but has quadratic sequence-length cost.

#### Keywords

complexity, quadratic, long sequence, tradeoff

#### Captions

- The key gain is direct access. A sequence position can compare with all positions in one layer.
- The key cost is pairwise memory and compute, growing quadratically with sequence length.

#### Visualization

slide-type: guide

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: Table 1 contrasts self-attention complexity and maximum path length.
  locator: table 1
  display: footer
