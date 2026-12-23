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

total: 63.6
scores: thesis 3, arc 2, focus 2, encoding 1, evidence 2, voice 2, memorability 1
fingerprint: 46e5f68ba894
rubric: 3
ranked: 2026-12-23
why: Encoding 1: the quadratic-work tradeoff is carried by Big-O text, not drawn; chain/fan glyphs repeat earlier slides. Evidence 2: omits the paper n<d regime.
fix: Crossover line-chart recipe: work vs n at fixed d, linear vs quadratic curves crossing at n=d, with the paper typical n<d regime marked; title "Attention is cheaper until the sequence outgrows the model width".
