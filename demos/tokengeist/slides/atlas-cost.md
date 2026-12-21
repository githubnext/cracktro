### Tune the plateau for each scorer {#atlas-cost}

#### Summary

The paper uses a depth limit of eight, relative cutoff of 0.85, three branches and sentence units. The native charts redraw selected comparisons as approximate readings of the source plots, not author-tabulated data. Each supports a different tuning decision; none is a universal optimum.

#### Keywords

depth limit, cutoff, branching factor, segmentation

#### Captions

- ConFETTI flattens near four hops. TauBench keeps gaining until around eight.
- Near the chosen cutoff, average attention is flat but AttnTrace loses ground.
- The third branch changes little for average attention, but AttnTrace is still gaining over the tested range.
- Test again if you change the scorer: words often help AttnTrace here, but that result doesn't transfer to every scorer.

#### Steps

- Figure 6: compare the upper curves with other scorers near the chosen cutoff.
- Figure 7: compare the change from one to two branches with the change from two to three.
- Figure 9: compare the four corpus and metric panels for word versus sentence scoring.

#### Reading

[
  {"type":"text","text":"Figure 5, p. 17: The held-out ConFETTI depth sweep plateaus earlier than TauBench for the strongest scorers. The panels have different x-axis bounds. The marked choice is eight."},
  {"type":"text","text":"Figure 6, p. 17: Average attention and AT2 have a flat neighborhood around 0.85 in the Qwen held-out ConFETTI slice; other curves differ."},
  {"type":"text","text":"Figure 7, p. 17: Branching k from one to three was tested; the upper curves gain little beyond two, while AttnTrace behaves differently. The default is three."},
  {"type":"text","text":"Figure 9, p. 20: Edge F1 and source recall occupy the top and bottom rows, with ConFETTI and TauBench in the columns. Word-level scoring often helps AttnTrace but costs runtime. The ten-conversation Llama subset does not establish a universal winner."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: line-chart
composition: sequential
animation: progressive-reveal
devices: annotation

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: Paper figures 5, 6, 7 and 9 document the tuning and segmentation experiments.
  locator: figure 5
  note: PDF pages 17 and 20. Artwork cropped from the CC BY 4.0 PDF; focus outlines added.
  display: footer

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 2, memorability 2
fingerprint: 43733aa4674e
rubric: 3
ranked: 2026-12-21
why: Four distinct tuning decisions use accurately scaled approximate plots, direct shelf annotations and recurring default signposts. Strong contrasts; not every source figure reports a sample size.
fix: Shorten the standing subtitle if additional projection space is needed.
