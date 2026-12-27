### Keep the same cap every round {#repeat-and-bound}

#### Notes

illustrative

#### Summary

Bounding each insertion and keeping cycle clearing nonincreasing preserves a single cap throughout the allocation.

#### Keywords

invariant, value oracle, amortized analysis, worst case, maximum marginal

#### Captions

- We got away with one placement. What stops those costs adding up?
- The ceiling is the largest gain from one good, three in this example. In round two, pause on both arrows and ask what crossing the goods does to the gauge.
- Read the five settled readings. We count work with disappearing arrows, not with a budget of envy that gets spent.

#### Steps

- Give g1 to A. B envies A by three, just at the cap.
- Give g2 to B. A and B each envy the other by two; pause on the two-arrow cycle before swapping.
- Predict whether envy stays at two or drops to zero. Swap the bundles: both arrows disappear and round 2 settles at zero.
- Give g3 to A. Maximum envy is one.
- Give g4 to B. Maximum envy is zero.
- Give g5 to A. Maximum envy is three, still within the same cap.

#### Reading

[
  {"type":"text","text":"Start with empty bundles. Before each of m goods, rotate directed cycles until the graph is acyclic. Choose a source and place one good. Every rotation can only hold or lower maximum envy; placement at a source keeps it at most α, the largest marginal over all agents, bundles and added goods. The algorithm need not know α."},
  {"type":"table","caption":"Synthetic additive values per good; the largest entry and cap is three","columns":["Player","g1","g2","g3","g4","g5"],"rows":[["A","1","3","2","3","3"],["B","3","1","3","1","3"]]},
  {"type":"text","text":"From empty, break source ties in favor of A. Add g1 to A and g2 to B. Before the swap, each player values the other's bundle at three and their own at one, so both envy arrows have weight two. Swap their bundles to clear the cycle. Then give g3 to A, g4 to B, and g5 to A. The settled maximum gaps are 3, 0, 1, 0, and 3; all are at or below the same cap of three."},
  {"type":"text","text":"There are n players. An insertion adds at most n−1 edges; each cycle rotation removes at least one net. Finding and eliminating a cycle and maintaining the graph takes at most quadratic work in n in the paper's unit-cost value-oracle model. Thus O(mn) rotations give the stated O(m n³) time."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
techniques: flow-diagram, dot-plot
animation: progressive-reveal

#### Bibliography

- ref: lipton-2004
  role: supporting
  locator: section 2, pages 126–127
  note: Theorem 2.1, Lemma 2.2, the inductive step and the oracle-model amortized bound. The five-good trace is synthetic.
