### One hop misses most TauBench paths {#atlas-shapes}

#### Summary

Branching, deep and ungrounded targets require more than recognizing a direct match. An annotated trace can lead to contradictory evidence.

#### Keywords

benchmark, dependency motifs, gold depth, erroneous action

#### Captions

- The tool result tells us what happened. The branch to the hotel-only request tells us why it was wrong.
- One link answers a direct case. A chain can take several steps, and a branch can lead to two sources.
- Even with as little overlap as possible, about 65% of TauBench targets have both tags. That's a lower bound, not a measured joint share.
- About nine in ten TauBench targets go beyond one hop. Seven is the most frequent longest path, not a threshold or a guarantee about an individual trace.

#### Steps

- Figure 3: compare a direct link to motifs with intermediate turns, multiple sources or no source.
- Figure 12: compare tag rates within each pair of corpus bars.
- Figure 13: find the different depth peaks across the two corpora.

#### Reading

[
  {"type":"text","text":"Figure 16, p. 33: Follow the flight cancellation through the tool result and invocation to the user's hotel-only request. This is the authors' gold annotation, not a predicted trace or a safety certificate."},
  {"type":"text","text":"Figure 3, p. 5: Direct, chain, multi-source and hallucination are distinct graph motifs. The diagram points from source to target, and the traversal follows dependencies in reverse."},
  {"type":"text","text":"Figure 12, p. 23: About 92% of the 3,287 TauBench targets are chained and about 73% are multi-source. Even at minimum overlap, the two sets share about 65% (92 plus 73 minus 100). This is a lower bound from approximate bar heights, not a measured joint share."},
  {"type":"text","text":"Figure 13, p. 23: Subtracting TauBench depth zero (about 3%) and one (about 5%) from 100% leaves about 92% beyond one hop. ConFETTI peaks at depth 3 (683 targets); TauBench peaks at 7 (3,287 targets). Both histograms include held-out targets; depth zero includes ungrounded targets."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: contrast
techniques: network-graph
composition: sequential
animation: progressive-reveal
devices: annotation

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: Follow the flight cancellation through the tool result and invocation to the user's hotel-only request.
  locator: page 33, Figure 16
  chart: tokengeist-figure-16
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: Direct, chain, multi-source and hallucination are distinct graph motifs.
  locator: page 5, Figure 3
  chart: tokengeist-figure-3
  step: 1
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: About 92% of the 3,287 TauBench targets are chained and about 73% are multi-source.
  locator: page 23, Figure 12
  chart: tokengeist-figure-12
  step: 2
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: Subtracting TauBench depth zero (about 3%) and one (about 5%) from 100% leaves about 92% beyond one hop.
  locator: page 23, Figure 13
  chart: tokengeist-figure-13
  step: 3
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 5a5e409b2adc
rubric: 3
ranked: 2026-12-21
why: The receipt, motifs, quantitative lower bound and depth distribution form a coherent argument. The benchmark derivations are visible and sourced, and captions explain the individual-trace limits.
fix: Tie the histogram bracket even more directly to the derived share beyond one hop.
