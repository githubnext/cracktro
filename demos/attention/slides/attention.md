### Attention is a query, a score, and a weighted sum {#attention}

#### Summary

Scaled dot-product attention matches a query with keys, softmaxes the scores, and mixes values.

#### Keywords

query, key, value, softmax, scaling

#### Captions

- Start with a query and a set of keys. Their dot products identify how strongly each position matches.
- Scale before softmax, then use the resulting weights to mix the values. The formula is the paper's central operation.

#### Reading

[{"type":"text","text":"The query Q compares with three key positions K. Dot products are divided by the square root of the key dimension, softmax converts them to weights, and the weights mix values V."}]

#### Visualization

slide-type: diagram

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: Scaled dot-product attention is the paper's Attention(Q,K,V) operation.
  locator: section 3.2.1
  display: footer
