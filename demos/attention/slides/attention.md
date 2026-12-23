### Turn the query and the mix follows {#attention}

#### Notes

illustrative

#### Summary

Rotating the query changes the scaled query-key scores and therefore the softmax weights and weighted sum, even when the values stay fixed.

#### Keywords

query, key, value, softmax, scaling, synthetic example

#### Captions

- If all the values stay put, can turning the query change the answer?
- Yes. The angle changes which key aligns best, and softmax shifts the share of the mix toward that position's value.
- The third position still has a weight. Why is its ribbon missing?
- Its value is zero. A position can be relevant to the query without adding anything to this particular sum.

#### Steps

- Divide each query-key dot product by the square root of the key dimension, two.
- Softmax turns the three scaled scores into weights that sum to one.
- Multiply each scalar value by its weight to find each contribution.
- The contributions flow into the output as a weighted sum.
- Turn the query toward the second key; the same values produce a different mix.

#### Reading

[{"type":"text","text":"Synthetic example: use the query-angle slider to rotate between the first and second keys. One query compares with three keys, [2, 0], [0, 2], and [0, 0]. At [1, 0], dividing the dot products by the square root of the key dimension (2) gives scores of approximately 1.41, 0, and 0. Softmax gives approximately 67.3%, 16.4%, and 16.4%. The weights mix scalar values 10, 4, and 0; each ribbon has a constant width proportional to its weighted contribution. At [0, 1], the first two weights swap, and their sum changes from approximately 7.38 to 4.33. The third position still has a nonzero weight, but its zero value contributes nothing. Displayed numbers are rounded."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:query-dial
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
