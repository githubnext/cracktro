### Long sequences cost attention more work {#tradeoffs}

#### Summary

At fixed representation width, the self-attention work term is smaller below the model width and grows past the recurrent term above it, even though its sequential depth and path length stay constant.

#### Keywords

complexity, crossover, representation width, sequential operations, path length, quadratic

#### Captions

- Where does the opening shortcut start to cost more?
- Once the sequence is longer than the model's representation width, the attention work term overtakes the recurrent one. More positions means more readers and more partners for each reader.
- Does that crossover mean recurrence will actually run faster?
- Not from this table alone. It leaves out constants and hardware, and attention still avoids waiting for state to pass through the sequence.

#### Steps

- Mark the crossover and compare the effect of doubling sequence length on the two work terms.
- Separate total work from sequential operations and maximum path length.

#### Reading

[{"type":"text","text":"The chart plots the leading work terms from Table 1 of Vaswani et al. (2017) at fixed representation width d. The recurrent term n times d squared grows linearly with sequence length n, while the self-attention term n squared times d grows quadratically. The terms cross at n equal to d. Section 4 highlights the regime n less than d, where the attention term is smaller. Doubling n doubles the recurrent term and quadruples the attention term. These are scaling terms, not a measured runtime threshold. The table separately gives sequential operations and maximum path length of order n for recurrence and order one for self-attention."}]

#### Visualization

slide-type: diagram
techniques: line-chart
composition: custom:annotated-crossover
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: Table 1 compares per-layer work, sequential operations, and maximum path length; section 4 highlights the regime where sequence length is below width.
  locator: table 1
  display: footer

#### Rank

total: 79
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 1
fingerprint: 3d8a00a86ec3
rubric: 3
ranked: 2026-12-23
why: Boringness 2: a textbook crossing-curves chart with a competing text column; the title omits the n = d condition.
fix: Growing-grid archetype: an n×n attention square balloons against an n×d recurrence strip as a length slider passes n = d; title "Past n = d, attention pairwise work outgrows recurrence".
