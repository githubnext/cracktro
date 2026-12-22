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
