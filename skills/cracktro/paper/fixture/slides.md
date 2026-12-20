# Two keys, one query

### How does scaling change attention? {#attention}

#### Notes

illustrative

#### Summary

Dividing the logits by four before softmax shifts weight to the second key and raises the weighted output in this example.

#### Keywords

dot product, query, key dimension, scalar values, probability distribution

#### Captions

- If we shrink both scores, does the result have to shrink too?
- No. We keep the values fixed. Here the larger value gets more weight, so the result goes up.

#### Reading

[
  {"type":"text","text":"Synthetic example: one query, two unmasked keys of dimension 16, scalar values 2 and 10. Predict how dividing both dot products by √16 before softmax will change the output."},
  {"type":"table","caption":"Softmax weights and weighted sum (rounded)","columns":["Mode","Logits","Weights","Output"],"rows":[["Raw comparison","6, 2","0.9820, 0.0180","2.144"],["Scaled (Eq. 1)","1.5, 0.5","0.7311, 0.2689","4.152"]]},
  {"type":"text","text":"The gap falls from 4 to 1. The ratio of the weights falls from exp(4) to exp(1). More weight on 10 raises the sum; swapping the two values would reverse that direction."}
]

#### Bibliography

- ref: vaswani
  role: methodology
  claim: Equation (1) divides the query-key dot products by the square root of the key dimension before softmax and applies the resulting weights to the values.
  locator: section 3.2.1
  note: The synthetic inputs and unscaled comparison are teaching examples, not experimental results from the paper.
  display: footer

#### Evidence

code: skills/cracktro/paper/fixture/deck/attention.js
data: skills/cracktro/paper/fixture/references/vaswani.json
