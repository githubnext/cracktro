### The recall gain grows after two hops {#atlas-gains}

#### Summary

The main comparison gains context from dependency type, signal coverage, scorer, and gold depth.

#### Keywords

source recall, Edge F1, gold depth, attribution scorer

#### Captions

- Edge F1 is closer for direct targets. Check the replay subsets before comparing ticks.
- A scorer can reach a turn without recovering a true source. Here it's coverage, not recall.
- The Edge F1 gains aren't limited to attention; the whiskers span reader models.
- Back to source recall: two hops barely move the result, while three hops gain twenty points on TauBench.

#### Steps

- Figure 8: compare flat versus recursive signal coverage by depth and turn distance.
- Figure 10: compare paired bars by scorer in each corpus; whiskers show per-model ranges.
- Figure 11: compare semantic source recall at one hop with the deeper buckets.

#### Reading

[
  {"type":"text","text":"Figure 4, p. 8: Both dependency-type panels show greater separation for complex paths than for direct targets. Matched-generator ticks select smaller replay subsets; they are not like-for-like comparisons."},
  {"type":"text","text":"Figure 8, p. 19: The panels plot nonzero-score coverage by gold depth and turn distance, not recall. Flat coverage generally decays faster, while recursive series also dip. The caption's stated uniform floor disagrees with visible marks."},
  {"type":"text","text":"Figure 10, p. 21: Five scorers appear in each corpus; paired bars compare Edge F1. Semantic retrieval and ContextCite also gain. Whiskers show the per-model minimum and maximum, not confidence intervals."},
  {"type":"table","caption":"Figure 11, p. 21: Reported TauBench semantic source recall gain by gold depth","columns":["Gold depth","Targets","Recursive minus flat (percentage points)"],"rows":[["1","146","+0.6"],["2","56","+0.3"],["3","269","+20.5"],["4","106","+28.0"],["5 or more","2,381","+43.5"]]},
  {"type":"text","text":"The ConFETTI panel in Figure 11 also shows larger gains in deeper buckets. This comparison does not imply a causal effect of depth; the targets and sample sizes differ by bucket."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: small-multiples
composition: sequential
animation: progressive-reveal
devices: annotation

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: Both dependency-type panels show greater separation for complex paths than for direct targets.
  locator: page 8, Figure 4
  chart: tokengeist-figure-4
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: The panels plot nonzero-score coverage by gold depth and turn distance, not recall.
  locator: page 19, Figure 8
  chart: tokengeist-figure-8
  step: 1
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: Five scorers appear in each corpus; paired bars compare Edge F1.
  locator: page 21, Figure 10
  chart: tokengeist-figure-10
  step: 2
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer
- ref: tokengeist-v2
  role: attribution
  claim: Reported TauBench semantic source recall gain by gold depth.
  locator: page 21, Figure 11
  chart: tokengeist-figure-11
  step: 3
  note: Figure cropped from the CC BY 4.0 PDF. Focus marks are separate overlays.
  display: footer

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: c97cba474c62
rubric: 3
ranked: 2026-12-21
why: The native bars show the TauBench recall jump and distinguish supporting figures by metric; the bar panel repeats across steps.
fix: Emphasize the two-to-three-hop threshold instead of the longest bar.
