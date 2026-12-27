### Each new query sees less of the conversation {#atlas-recurse}

#### Summary

The paper explains recursion as a change of query and prefix at each assistant turn, with separate rules for tools and sources.

#### Keywords

recursion, attribution prefix, role dispatch, pruning

#### Captions

- One pass stops near the answer. The next one asks what that earlier turn relied on.
- A tool result takes you straight to its call. An assistant turn needs a new score.
- Watch the scorer's window shrink from four earlier turns to three, then to one.
- One query gives you an edge. Asking again can give you a path to the sources.

#### Steps

- Figure 2: follow the role branches, then compare the candidate DAG with the pruned trace.
- Figure 14: move from inputs through the shrinking prefixes to the output graphs.
- Figure 15: compare the flat and recursive attention sketches on the left and graphs on the right.

#### Reading

[
  {"type":"text","text":"Figure 1, p. 2: The flat gray trace stops near the answer; the red trace reaches the eligibility decision, health reason and lookup chain. The gray endpoint T27 is drawn as a tool result, despite the caption's description. This concerns the insurance claim, not whether cancellation occurred."},
  {"type":"text","text":"Figure 2, p. 5: The upper panel routes user and system turns to leaves, tool results to the recorded call, and assistant turns to new scoring. The lower panels show candidate versus pruned output."},
  {"type":"text","text":"Figure 14, p. 31: The left panel is a refund conversation. Depth zero scores T1 through T4, depth one scores T1 through T3, and depth two scores T1 as the prefix for the assistant call T2. The dashed bridge links a tool result to its own call. The right compares candidate and pruned output."},
  {"type":"text","text":"Figure 15, p. 32: Compare the upper full-context query with the lower succession of shorter queries, then the flat graph with the branched recursive graph. This is conceptual, not a measured attention matrix."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: overview-to-detail
techniques: network-graph
composition: sequential
animation: progressive-reveal
devices: annotation

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: The flat gray trace stops near the answer; the red trace reaches the eligibility decision, health reason and lookup chain.
  locator: page 2, Figure 1
  chart: tokengeist-figure-1
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: The upper panel routes user and system turns to leaves, tool results to the recorded call, and assistant turns to new scoring.
  locator: page 5, Figure 2
  chart: tokengeist-figure-2
  step: 1
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: The left panel is a refund conversation.
  locator: page 31, Figure 14
  chart: tokengeist-figure-14
  step: 2
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: Compare the upper full-context query with the lower succession of shorter queries, then the flat graph with the branched recursive graph.
  locator: page 32, Figure 15
  chart: tokengeist-figure-15
  step: 3
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 940bde3203ef
rubric: 3
ranked: 2026-12-21
why: Exact shrinking prefix windows frame the progressively earlier queries, and the final link connects them to the worked refund source. The original crops still need magnification for fine detail.
fix: Make the final five-node path the focal mark through direct annotation.
