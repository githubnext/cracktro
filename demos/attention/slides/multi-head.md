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

total: 77.3
scores: thesis 2, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: cd7ec83c0a9f
rubric: 3
ranked: 2026-12-23
why: Boringness 2: a polished boxes-and-arrows pipeline that could be relabelled for any flow; the heading describes the process, not why several heads matter.
fix: Small multiples of per-head attention over one sentence, each lighting a different word, then the strips snap end to end into Wᴼ; title "Each head reads the sentence for something different".
