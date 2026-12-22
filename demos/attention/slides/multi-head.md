### Independent heads mix values before one projection {#multi-head}

#### Notes

illustrative

#### Summary

Each head mixes its own projected values. Their output vectors are concatenated and transformed by a learned output projection.

#### Keywords

multi-head attention, concatenation, projections

#### Captions

- Why use more than one attention head for the same position?
- Each head learns its own query, key, and value projections, so it can produce a different weighted mixture. These two patterns are synthetic, not trained weights.
- How do those separate mixtures become the layer's output?
- Concatenate the head output vectors, then apply a learned output projection. The paper's Transformer uses eight heads; this example shows two.

#### Steps

- Concatenate the two head output vectors into one longer vector.
- Transform the concatenation with a learned output projection.

#### Reading

[{"type":"text","text":"Synthetic example: for one query over three positions, head one assigns weights of 70, 20 and 10 percent, while head two assigns 10, 20 and 70 percent. Each head mixes its own projected values to produce an output vector. Ribbon width represents the attention weight, not the magnitude of the value. The vectors are concatenated into a longer vector, then transformed by a learned output projection. Two heads are shown for clarity; the paper uses eight."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, bar-chart
composition: sequential
animation: progressive-reveal

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: Multi-head attention concatenates independently projected attention outputs.
  locator: section 3.2.2
  display: footer
