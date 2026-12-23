### Stop at the last useful hop {#atlas-cost}

#### Summary

In the Qwen depth sweep using average attention, ConFETTI gains nothing beyond about four hops, while TauBench improves up to about eight. The stair treads show approximate Edge F1 readings at sampled depths; the gates mark decisions, not measurements. Pick the shallowest useful depth on held-out traces and retune when the scorer, corpus or other tuning conditions change. Edge F1 measures trace edges, not answer correctness.

#### Keywords

trace budget, Edge F1, sampled hop limits, held-out evidence, scorer tuning

#### Captions

- Where would you stop tracing? The same scorer runs out of gains near four hops on ConFETTI and eight on TauBench.
- I wouldn't copy either setting. Change the scorer and the trade-off can change: at the paper's cutoff, average attention is steady while AttnTrace loses ground.
- Even the unit matters. Words let AttnTrace find more sources on this TauBench slice. Does that mean it got more answers right?
- No. That measures evidence recovered, not answer correctness. Use the shallowest useful trace and check it again on held-out conversations when the scorer or corpus changes.

#### Steps

- Both gates move to eight hops. The TauBench tread is higher than at four; ConFETTI's is slightly lower.
- The ConFETTI gate backs up to four while the TauBench gate stays at eight. Later tested samples show no discernible improvement.

#### Reading

[
  {"type":"text","text":"Figure 5, p. 17: The chart shows approximate plot readings for average attention with Qwen on held-out data. ConFETTI peaks near four and dips slightly at eight; TauBench gains about 0.04 Edge F1 from four to eight, and shows no discernible gain at 12 or 16. ConFETTI was not plotted at 16. Eight is the paper default, not a universal optimum. The gates are schematic stopping decisions, not extra data."},
  {"type":"text","text":"Figure 6, p. 17: Average attention changes little near the default cutoff of 0.85, while AttnTrace falls and AT2 slips. This is the Qwen held-out ConFETTI slice: 30 conversations and 190 targets."},
  {"type":"text","text":"Figure 7, p. 17: The upper curves gain little from two to three branches while AttnTrace still gains. Three is both the paper default and the largest tested value; the sweep does not establish what happens past three."},
  {"type":"text","text":"Figure 9, p. 20: The source plots Edge F1 and source recall in the top and bottom rows, with ConFETTI and TauBench in the columns. The paper defaults to sentences. Word-level scoring often helps AttnTrace but costs runtime, which is not plotted. The ten-conversation Llama subset does not establish a universal winner."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart, small-multiples
composition: juxtaposed
animation: custom:moving-stop-gates
devices: annotation

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: Paper figures 5, 6, 7 and 9 document the tuning and segmentation experiments.
  locator: figure 5
  note: PDF pages 17 and 20. The paired staircases redraw the sampled average-attention readings from Figure 5; the moving gates are editorial overlays.
  display: footer

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 2, memorability 2
fingerprint: 43733aa4674e
rubric: 3
ranked: 2026-12-21
why: Four distinct tuning decisions use accurately scaled approximate plots, direct shelf annotations and recurring default signposts. Strong contrasts; not every source figure reports a sample size.
fix: Shorten the standing subtitle if additional projection space is needed.
