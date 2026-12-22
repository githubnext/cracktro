### Direct paths trade sequential steps for pairwise work {#tradeoffs}

#### Summary

Self-attention connects positions in constant sequential depth and path length, but its pairwise work grows quadratically with sequence length.

#### Keywords

complexity, sequential operations, path length, quadratic, long sequence

#### Captions

- What changes when a position can read the entire sequence directly?
- Self-attention has constant sequential depth and maximum path length; recurrence passes through a chain that grows with sequence length.
- Is the direct path free?
- No. Table 1 gives self-attention work as O(n²·d), versus O(n·d²) for recurrence. At fixed d, longer sequences make the pairwise term grow quadratically.

#### Steps

- Compare sequential operations and maximum path length for both layer types.
- Reveal per-layer work and the cost of doubling sequence length at fixed representation dimension.

#### Visualization

slide-type: diagram
techniques: network-graph, table
composition: juxtaposed
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: Table 1 compares per-layer work, sequential operations, and maximum path length for self-attention and recurrent layers.
  locator: table 1
  display: footer
