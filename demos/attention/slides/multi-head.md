### Each head reads the sentence for something different {#multi-head}

#### Notes

illustrative

#### Summary

Independent head projections can give different attention patterns for the same query word. Concatenation preserves both head outputs before a learned output projection.

#### Keywords

multi-head attention, attention weights, query, concatenation, projections

#### Captions

- Try “carry” as the query. Are the two heads looking at the same word?
- Not in this model: one favors “Robots” and the other “crates.” Choose a different query to see what each head keeps and what changes.
- Why not average the two patterns?
- Each head mixes its own projected values. Concatenation keeps the resulting vectors separate so a learned projection can combine them into one layer output.

#### Steps

- Try a different query, then concatenate the two head output vectors into one longer vector.
- Transform the concatenation with a learned output projection.

#### Reading

[{"type":"text","text":"Synthetic model: choose Robots, carry, or crates as the query. Each head computes softmax over its own fixed illustrative scores. Head 1 favors a position to the left and head 2 favors a position to the right, clamped to the sentence boundaries; this directional rule is a teaching choice, not a property of trained heads. For carry, head 1 gives Robots most of its weight while head 2 gives crates most of its weight. Bars show attention weights, not value magnitudes. With a one-hot projected value at each position, the weights are also the coordinates of each toy head output. The strips represent those output vectors, not the input words; the learned output projection is shown schematically rather than simulated. Two heads are shown; the paper uses eight."}]

#### Visualization

slide-type: diagram
techniques: small-multiples, bar-chart, custom:live-simulation
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: Multi-head attention concatenates independently projected attention outputs.
  locator: section 3.2.2
  display: footer

#### Rank

total: 74.2
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: 84c98fa94d57
rubric: 3
ranked: 2026-12-23
why: Boringness 2: a 2×3 grid of word tiles with progress bars fits any comparison; the concatenation strip does not show any projection.
fix: Small multiples on the sentence: per-head attention arcs over "Robots carry crates", then both outputs slide into one vector feeding a projection; title "Two heads, two readings of the same word".
