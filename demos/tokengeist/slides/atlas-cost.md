### Stop at the last useful hop {#atlas-cost}

#### Summary

In the Qwen depth sweep using average attention, ConFETTI gains nothing beyond about four hops, while TauBench improves up to about eight. The stair treads show approximate Edge F1 readings at sampled depths; the gates mark decisions, not measurements. Pick the shallowest useful depth on held-out traces and retune when the scorer, corpus or other tuning conditions change. Edge F1 measures trace edges, not answer correctness.

#### Keywords

trace budget, Edge F1, sampled hop limits, held-out evidence, scorer tuning

#### Captions

- Where would you stop tracing? Watch where each corpus stops getting better as the trace goes deeper.
- Move both gates to eight hops. TauBench is still climbing there; ConFETTI has already slipped a little.
- So ConFETTI's gate backs up to four while TauBench stays at eight. Same scorer, two different places to stop.
- Pick the shallowest useful depth on held-out traces, and check it again when the scorer or corpus changes. That measures evidence recovered, not answer correctness.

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
  role: data-source
  claim: The chart shows approximate plot readings for average attention with Qwen on held-out data.
  locator: page 17, Figure 5
  chart: tokengeist-figure-5
  note: Figure cropped from the CC BY 4.0 PDF. The staircases redraw approximate average-attention readings; gates are editorial overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: Average attention changes little near the default cutoff of 0.85, while AttnTrace falls and AT2 slips.
  locator: page 17, Figure 6
  chart: tokengeist-figure-6
  note: Figure cropped from the CC BY 4.0 PDF.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: The upper curves gain little from two to three branches while AttnTrace still gains.
  locator: page 17, Figure 7
  chart: tokengeist-figure-7
  note: Figure cropped from the CC BY 4.0 PDF.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: The source plots Edge F1 and source recall in the top and bottom rows, with ConFETTI and TauBench in the columns.
  locator: page 20, Figure 9
  chart: tokengeist-figure-9
  note: Figure cropped from the CC BY 4.0 PDF.
  display: footer

#### Rank

total: 79
scores: thesis 2, arc 3, focus 3, encoding 3, evidence 2, voice 3, memorability 1
fingerprint: 298fa2c205b8
rubric: 3
ranked: 2026-12-23
why: Shared zero-based Edge F1 scales and the 4→8→4/8 stop markers make the comparison and retuning decision clear, but the headline omits the corpus contrast. Fig. 5 and the edge-not-correctness caveat are visible, not sample sizes or uncertainty; the held frame is two familiar bar charts with small brackets.
fix: Use two aligned checkpoint trails on one shared scale under ‘ConFETTI levels off by four hops; TauBench gains to eight’: make each stopping gate the memorable endpoint and keep the untested ConFETTI depth empty.
