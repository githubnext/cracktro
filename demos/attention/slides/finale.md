### Direct paths stay short; the pairwise grid grows {#finale}

#### Summary

One attention layer can connect permitted positions directly, but dense pairwise scores grow quadratically with sequence length.

#### Keywords

transfer, attention, direct path, pairwise scores, sequence length

#### Captions

- What happens to the direct path when the sequence gets longer?
- Permitted positions can still connect in one attention layer, but dense attention must consider more position pairs.
- How much more for twice as many positions?
- The score matrix grows from sixteen possible pairs to sixty-four. That is four times as many scores, not a runtime measurement.
- What if the context for your task doubles?
- Check whether direct paths are worth four times the possible pairs; the score count alone does not predict runtime.

#### Steps

- Compare the possible dense attention scores for four and eight positions.
- Ask whether a doubled context justifies four times the possible pairs for your task.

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
