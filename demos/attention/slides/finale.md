### Direct paths stay short; the pairwise grid grows {#finale}

#### Summary

Increasing context leaves permitted one-hop paths intact but expands the dense, unmasked score grid. Use the shortest context that meets your quality target within latency and memory limits.

#### Keywords

transfer, attention, direct path, pairwise scores, sequence length

#### Captions

- If an answer needs a fact near the start of a long input, does it have to travel through every intervening position?
- Not if the attention mask permits the connection. That's a short path, not a promise of cheap computation.
- So does the larger grid tell me what my model will cost?
- No. It counts possible scores for dense, unmasked attention. A mask can rule out pairs, and other variants need not use the whole grid.
- How would you set the context budget for a new feature?
- Try several lengths on representative tasks. Use the shortest one that meets your quality target within your latency and memory limits.

#### Steps

- Keep the one-hop path fixed while the larger grid adds forty-eight possible scores around the outlined original sixteen.
- Choose the shortest context that meets your quality target within latency and memory limits.

#### Reading

[{"type":"text","text":"A fixed arrow connects a source position to a distant query in one self-attention layer when the mask permits it. Below, a four-by-four grid shows sixteen possible query-key scores for four positions. At eight positions, an outline identifies the original sixteen cells in the corner of the larger grid; forty-eight added cells bring the total to sixty-four. Doubling length quadruples the possible scores for dense, unmasked attention. Neither the short path nor the grid measures total compute or runtime. Use the shortest context that meets your quality target within latency and memory limits."}]

#### Visualization

slide-type: diagram
techniques: network-graph, unit-chart
composition: juxtaposed
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: The paper compares the constant maximum path length and quadratic per-layer complexity of self-attention.
  locator: table 1
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 8972e45d199e
rubric: 3
ranked: 2026-12-23
why: The nested grids and one-hop arc make the contrast sketchable; the first reveal introduces several labels at once. Explicitly dense, unmasked hypothetical pair counts are not measured runtime or unlabeled synthetic data.
fix: Direct-label query rows and key columns. Title: Doubling context quadruples dense score pairs, not path length.
