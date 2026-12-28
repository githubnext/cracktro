### Starting first doesn’t mean staying fastest {#performance}

#### Summary

In the paper’s 2011 scatterplot matrix with brushing and linking and its animated stacked graph, D3 initialized ahead of Flash and Protovis. As data grew, Flash led on frame rate and D3 stayed ahead of Protovis. These two workloads ran in Chrome 11 beta with Flash 10.2; they do not establish a modern ranking.

#### Keywords

D3, Protovis, Flash, initialization, frame rate, 2011 benchmark, Chrome 11 beta, brushing, stacked graph

#### Captions

- When the paper calls something fast, which clock is it looking at?
- First, time until the picture appears. For both examples in the 2011 test, D3 got on screen ahead of Flash and Protovis.
- Does getting on screen first also mean updating the picture more often?
- No. As data grew, Flash led on frame rate, with D3 ahead of Protovis. That’s what happened in these two tests, not a ranking for today.

#### Steps

- Keep initialization visible. As data grew, Flash led on frame rate; D3 stayed ahead of Protovis.

#### Reading

[
  {"type":"text","text":"Initialization time is how long it takes the view to appear. D3 initialized ahead of both Flash and Protovis in the paper’s two workloads. Frame rate is the number of updates per second. As the amount of data grew, Flash led on frame rate and D3 stayed ahead of Protovis. The comparison shows direction, not quantities or gaps."},
  {"type":"text","text":"The workloads were an interactive scatterplot matrix with brushing and linking, and an animated stacked graph. The authors ran both in Chrome 11 beta with Flash 10.2. Section 6.2 gives a speed multiplier that does not hold at every plotted point in Figure 10; the slide uses only the supported direction of the comparisons. Figure 11 shows the two test workloads. This is a historical benchmark, not a modern ranking."}
]

#### Visualization

slide-type: data
analytical-intent: ranking
narrative-pattern: contrast
techniques: custom:ordinal-benchmark-comparison
composition: juxtaposed
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: d3-paper
  role: data-source
  claim: D3 initialized ahead of both comparators; as data grew, Flash led on frame rate and D3 stayed ahead of Protovis.
  locator: §6, pp. 7–9, Figures 10–11
  note: PDF page numbering; Figure 10 reports measurements and Figure 11 shows the workloads. The slide encodes order only.
  display: footer

#### Rank

total: 68.2
scores: thesis 3, arc 2, focus 2, encoding 1, evidence 3, voice 2, memorability 1
fingerprint: f93fc7cc6bc5
rubric: 3
ranked: 2026-12-28
why: Both findings, workloads, scope and citation now remain visible. Headline cards still state the rank reversal instead of encoding it spatially.
fix: Ordinal positions: show D3 across two rank ladders, leaving the other startup ranks unordered. Title: D3 won startup; Flash led frame rate.
