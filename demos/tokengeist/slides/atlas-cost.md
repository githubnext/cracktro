### Trace deeper only while the evidence improves {#atlas-cost}

#### Summary

In the Qwen depth sweep using average attention, Edge F1 levels off near four hops on ConFETTI and eight on TauBench. Use those examples to choose a budget on held-out evidence, not as universal settings. Repeat the sweep when the scorer or corpus changes. The chart shows approximate plot readings, not author-tabulated values.

#### Keywords

trace budget, Edge F1, depth plateau, held-out evidence, scorer tuning

#### Captions

- Where would you stop tracing? The same scorer runs out of gains near four hops on ConFETTI and eight on TauBench.
- I wouldn't copy either setting. Change the scorer and the trade-off can change: at the paper's cutoff, average attention is steady while AttnTrace loses ground.
- Even the unit matters. Words let AttnTrace find more sources on this TauBench slice. Does that mean it got more answers right?
- No. That measures evidence recovered, not answer correctness. Use the shallowest useful trace and check it again on held-out conversations when the scorer or corpus changes.

#### Steps

- Figures 6 and 7: near the 0.85 cutoff, average attention is flat and AttnTrace falls. At the third and final tested branch, AttnTrace still gains and average attention is flat.
- Figure 9: on the Llama TauBench slice, words improve AttnTrace source recall but barely change average attention.
- Budget guides drop from the two plateaus to the hop axis. The two stopping points are examples; choose the shallowest useful depth on held-out traces.

#### Reading

[
  {"type":"text","text":"Figure 5, p. 17: For the strongest scorers the held-out ConFETTI sweep plateaus near four hops, earlier than TauBench near eight. The chart shows average attention with Qwen at shared tested depths only; the source panels have different x-axis bounds. Eight is the paper default, not a universal optimum."},
  {"type":"text","text":"Figure 6, p. 17: Average attention and AT2 are flat near the default cutoff of 0.85, while AttnTrace falls. This is the Qwen held-out ConFETTI slice: 30 conversations and 190 targets."},
  {"type":"text","text":"Figure 7, p. 17: The upper curves gain little from two to three branches while AttnTrace still gains. Three is both the paper default and the largest tested value; the sweep does not establish what happens past three."},
  {"type":"text","text":"Figure 9, p. 20: The source plots Edge F1 and source recall in the top and bottom rows, with ConFETTI and TauBench in the columns. The paper defaults to sentences. Word-level scoring often helps AttnTrace but costs runtime, which is not plotted. The ten-conversation Llama subset does not establish a universal winner."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: line-chart
composition: superposed
animation: progressive-reveal
devices: annotation

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: Paper figures 5, 6, 7 and 9 document the tuning and segmentation experiments.
  locator: figure 5
  note: PDF pages 17 and 20. Linked figures cropped from the CC BY 4.0 PDF; Figure 5 is also redrawn as a native chart.
  display: footer

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 2, memorability 2
fingerprint: 43733aa4674e
rubric: 3
ranked: 2026-12-21
why: Four distinct tuning decisions use accurately scaled approximate plots, direct shelf annotations and recurring default signposts. Strong contrasts; not every source figure reports a sample size.
fix: Shorten the standing subtitle if additional projection space is needed.
