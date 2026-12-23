### Past two hops: most targets, most gain {#atlas-gains}

#### Summary

Figure 11 redrawn so column width counts targets at each gold depth and height shows the semantic source-recall gain from recursion: the deep buckets hold most targets and most of the lift.

#### Keywords

source recall, gold depth, semantic scorer, target counts

#### Captions

- Width shows where the targets are. Before the gains rise, guess the height above the widest bucket.
- One and two hops barely move. The lift starts at hop three.
- The tallest column is also the widest. Eight in ten TauBench targets sit five or more hops back.
- ConFETTI already gains at hop two, but the deep end still gets the most lift.

#### Steps

- TauBench at three and four hops: the columns rise to 20.5 and 28.0 points.
- TauBench at five or more hops: the widest column rises to 43.5 points.
- ConFETTI: the same encoding climbs from 0.0 to 41.4 points.

#### Reading

[
  {"type":"text","text":"Figure 11, p. 21: dumbbells compare flat and recursive semantic source recall by gold depth in ConFETTI and TauBench, labelled with the recursive minus flat gain and the targets in each bucket. The slide redraws those printed gains and counts; widths are proportional to each bucket's share of that corpus's plotted targets."},
  {"type":"table","caption":"Figure 11, p. 21: Reported semantic source recall gain by gold depth","columns":["Gold depth","TauBench targets","TauBench gain (pp)","ConFETTI targets","ConFETTI gain (pp)"],"rows":[["1","146","+0.6","61","+0.0"],["2","56","+0.3","64","+9.4"],["3","269","+20.5","195","+20.0"],["4","106","+28.0","52","+33.3"],["5 or more","2,381","+43.5","114","+41.4"]]},
  {"type":"text","text":"Past two hops: 2,756 of 2,958 plotted TauBench targets (93%) and 361 of 486 ConFETTI targets (74%). The five-or-more TauBench bucket alone holds 2,381 targets (80%). The buckets differ in size and content, so the figure does not show that depth causes the gain."}
]

#### Visualization

slide-type: data
analytical-intent: part-to-whole
narrative-pattern: reveal
techniques: bar-chart, small-multiples
composition: juxtaposed
animation: progressive-reveal
devices: predict-reveal, direct-labels, reference-line

#### Bibliography

- ref: tokengeist-v2
  role: data-source
  claim: Figure 11 reports the semantic source-recall gain and target count for each gold-depth bucket in ConFETTI and TauBench.
  locator: figure 11
  note: PDF page 21. Printed gains and counts redrawn as variable-width columns.
  display: footer

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: c97cba474c62
rubric: 3
ranked: 2026-12-21
why: The native bars show the TauBench recall jump and distinguish supporting figures by metric; the bar panel repeats across steps.
fix: Emphasize the two-to-three-hop threshold instead of the longest bar.
