### Softmax weights set each value’s share {#attention}

#### Notes

illustrative

#### Summary

In a synthetic example, scaled query-key scores become softmax weights that mix values.

#### Keywords

query, key, value, softmax, scaling, synthetic example

#### Captions

- How does a query decide which positions contribute to its output?
- The first key aligns with the query, so after scaling and softmax it gets about two-thirds of the weight.
- What do those weights actually combine?
- They multiply the values, not the keys. Changing the query shifts weight from the first key to the second, so the same values produce a different output.

#### Steps

- Divide each query-key dot product by the square root of the key dimension, two.
- Softmax turns the three scaled scores into weights that sum to one.
- Multiply each scalar value by its weight to find each contribution.
- The contributions flow into the output as a weighted sum.
- Switch the query to [0, 1]; the second key now dominates and the mixture changes.

#### Reading

[{"type":"text","text":"Synthetic example: one query compares with three keys, [2, 0], [0, 2], and [0, 0]. For query [1, 0], divide dot products 2, 0, and 0 by the square root of the key dimension, 2, to get approximately 1.41, 0, and 0. Softmax gives approximately 67.3%, 16.4%, and 16.4%. These weights mix scalar values 10, 4, and 0 to produce approximately 7.38. Choosing query [0, 1] instead swaps the first two weights and gives approximately 4.33. Numbers are rounded; weights are computed before rounding."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, bar-chart
composition: juxtaposed
animation: progressive-reveal, staged-transition

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: Scaled dot-product attention is the paper's Attention(Q,K,V) operation.
  locator: section 3.2.1
  display: footer

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 4831f25b389c
rubric: 3
ranked: 2026-12-23
why: The arithmetic table competes with the ribbons; the salmon ribbon tapers, weakening ribbon width ∝ contribution; printed narration is repeated by the caption.
fix: Explorable explanation: rotate the query continuously while constant-width ribbons reflow into SUM and arithmetic columns fade; title "Turn the query and the mix follows".
