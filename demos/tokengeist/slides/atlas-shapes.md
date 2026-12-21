### A trace can branch before it finds the source {#atlas-shapes}

#### Summary

Branching, deep and ungrounded targets require more than recognizing a direct match. An annotated trace can lead to contradictory evidence.

#### Keywords

benchmark, dependency motifs, gold depth, erroneous action

#### Captions

- One link answers a direct case. A chain can take several steps, and a branch can lead to two sources.
- One target can count as both chained and multi-source; don't add the bars like slices of a pie.
- The most common longest path is three hops on ConFETTI and seven on TauBench.
- The tool result tells us what happened. The branch to the hotel-only request tells us why it was wrong.

#### Steps

- Figure 12: compare tag rates within each pair of corpus bars.
- Figure 13: find the different depth peaks across the two corpora.
- Figure 16: follow the annotated erroneous cancellation back to the hotel-only request.

#### Reading

[
  {"type":"text","text":"Figure 3, p. 5: Direct, chain, multi-source and hallucination are distinct graph motifs. The diagram points from source to target, and the traversal follows dependencies in reverse."},
  {"type":"text","text":"Figure 12, p. 23: Chained is the most common tag in both corpora; TauBench has a larger multi-source share. Extra tags can coexist, so categories do not sum to 100%."},
  {"type":"text","text":"Figure 13, p. 23: ConFETTI peaks at depth 3; TauBench peaks at 7. Both histograms include held-out targets; depth zero includes ungrounded targets."},
  {"type":"text","text":"Figure 16, p. 33: Follow the flight cancellation through the tool result and invocation to the user's hotel-only request. This is the authors' gold annotation, not a predicted trace or a safety certificate."}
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
  claim: Paper figures 3, 12, 13 and 16 describe dependency motifs, benchmark distributions and a gold error trace.
  locator: figure 3
  note: PDF pages 5, 23 and 33. Artwork cropped from the CC BY 4.0 PDF; focus outlines added.
  display: footer
