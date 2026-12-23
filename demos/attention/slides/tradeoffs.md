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

#### Reading

[{"type":"text","text":"The diagram compares a recurrent chain, where state passes from one position to the next, with one self-attention position connected directly to all positions. Table 1 of Vaswani et al. (2017) gives recurrent layers order n sequential operations and maximum path length, versus order one for both in self-attention. Here n is the sequence length and d is the representation dimension. The table gives per-layer work as order n times d squared for recurrence and order n squared times d for self-attention. At fixed d, doubling n doubles the recurrent expression and quadruples the pairwise attention expression. These are asymptotic comparisons, not exact run times."}]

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

#### Rank

total: 63.6
scores: thesis 3, arc 2, focus 2, encoding 1, evidence 2, voice 2, memorability 1
fingerprint: 46e5f68ba894
rubric: 3
ranked: 2026-12-23
why: Encoding 1: the quadratic-work tradeoff is carried by Big-O text, not drawn; chain/fan glyphs repeat earlier slides. Evidence 2: omits the paper n<d regime.
fix: Crossover line-chart recipe: work vs n at fixed d, linear vs quadratic curves crossing at n=d, with the paper typical n<d regime marked; title "Attention is cheaper until the sequence outgrows the model width".
