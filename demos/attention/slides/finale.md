### Direct paths stay short; the pairwise grid grows {#finale}

#### Summary

One attention layer can connect permitted positions directly, but dense unmasked attention has n² possible scores for n positions.

#### Keywords

transfer, attention, direct path, pairwise scores, sequence length

#### Captions

- What happens to the direct path when the sequence gets longer?
- Permitted positions can still connect in one attention layer, but dense attention must consider more position pairs.
- How much more for twice as many positions?
- Dense unmasked attention has n² possible scores for n positions: four positions give sixteen pairs, and eight give sixty-four. That count is not a runtime measurement.
- How do you decide if longer context is worthwhile?
- Compare task quality, latency and memory at different context lengths; the pair count alone cannot make that decision.

#### Steps

- Compare the possible dense attention scores for four and eight positions.
- Decide whether longer context earns its cost by comparing task quality, latency and memory.

#### Reading

[{"type":"text","text":"A direct arrow connects a source position to a distant query position, passing over the intervening positions. One self-attention layer can provide this path when the attention mask permits it. Below, a 4 by 4 grid shows sixteen possible query-key scores for four positions. An arrow leads to an 8 by 8 grid for eight positions: the original sixteen squares occupy one corner, and forty-eight new squares bring the total to sixty-four. For dense, unmasked self-attention, n positions give n squared possible scores, so doubling the length quadruples the pairs. This is a count of scores, not a measurement of runtime or total model cost. To decide whether longer context is worthwhile for your task, compare quality, latency and memory at different context lengths."}]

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
