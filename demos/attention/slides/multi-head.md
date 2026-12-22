### Multi-head attention lets one position ask several questions {#multi-head}

#### Summary

Independent attention heads give the network different learned pairing views.

#### Keywords

multi-head attention, concatenation, projections

#### Captions

- The paper projects queries, keys, and values through several learned heads.
- Each head runs the same operation with a different projection. The matrices shown here are synthetic illustrations, not extracted model weights.

#### Reading

[{"type":"text","text":"Four separate three-by-three matrices show that each head can emphasize a different pairing pattern. These values are synthetic and are shown only to illustrate independent heads."}]

#### Visualization

slide-type: diagram

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: Multi-head attention concatenates independently projected attention outputs.
  locator: section 3.2.2
  display: footer
