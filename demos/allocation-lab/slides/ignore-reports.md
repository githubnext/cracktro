### Ignore reports, accept a probabilistic bound {#ignore-reports}

#### Notes

illustrative

#### Summary

Independent uniform assignment is report-blind, but its fairness guarantee is probabilistic and conditional.

#### Keywords

uniform assignment, independence, probability, normalization, additive utility

#### Captions

- To make lying pointless, can we just stop asking?
- Only goods go into the sorter. Even after repeated wins for A, every new good has the same odds.
- Look through C's eyes. The guarantee concerns the chance of a large gap, not what happens on every individual draw.

#### Steps

- Draw once per good for the first four goods. The routes still have equal odds after repeated wins for A.
- Reveal the remaining five assignments. Predict whether C prefers their own tray or A's.
- Compare both trays using C's values. C envies A by 0.16. This is a fixed toy replay, not a probability estimate. Back retraces the same assignments.

#### Reading

[
  {"type":"text","text":"The sorter has one equal-probability route per player. Each good gets a separate draw; neither earlier recipients nor reported values change the odds. The nine-good deal is a reproducible synthetic replay, not an estimated probability. In that example C values A's bundle at 0.45 and their own at 0.29, the largest envy difference of 0.16."},
  {"type":"text","text":"Theorem 4.2 assumes nonnegative additive values normalized to total one per player; α bounds any one good's value. For every ε > 0 and sufficiently large n, where n is the number of players, maximum envy is O(√α × n^(1/2+ε)) with high probability. This differs from the deterministic one-marginal cap and does not promise no envy."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
techniques: flow-diagram
animation: staged-transition

#### Bibliography

- ref: lipton-2004
  role: supporting
  locator: section 4, pages 130–131
  note: Theorem 4.2 and its concentration argument. The displayed replay is only an illustration.
