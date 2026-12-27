### More tempos, fewer moves to check {#cost}

#### Summary

The proposed graphs offer more tempo choices but allow fewer moves. Double the frames and each strip of work doubles in length. Predecessor IDs double too, but neither count measures runtime.

#### Keywords

Viterbi, tempo choices, work strips, states, edges, frames, predecessor IDs, RNN, GMM, Table 1

#### Captions

- I see more tempo ticks, but four strips of work shrink to about one. What’s the tracker counting?
- Allowed moves. Each frame, the tracker checks every edge and saves one predecessor ID per state. Double the frames and both totals double.
- Does the bar tracker save work too?
- Yes. It checks about one move for every nine before. That’s not a timing result. We left out audio processing, and memory depends on ID width.
- Did the smaller graphs cost us any accuracy?
- Let’s hold the recordings and the test fixed. One comparison runs the other way.

#### Steps

- Double the RNN beat tracker’s window to 200 frames. Both counts double in each row.
- Compare the GMM bar tracker at 100 frames. Nine half-length strips shrink to about one half-length strip.
- Double the GMM window to 200 frames. The proposed graph still needs fewer checks.

#### Reading

[
  {"type":"text","text":"Does checking more tempos require more work? For each frame, Viterbi keeps one predecessor ID per state and checks one move per transition (edge). Follow the IDs backward to recover the best path. Multiply each count by the number of frames K. The first three numeric columns below come from Krebs, Böck and Widmer (2015), Table 1, p. 77. Totals follow §2.4, pp. 74–75."},
  {"type":"table","caption":"Reported graphs and derived budgets at K = 100 frames","columns":["Tracker","Tempos","States","Edges","IDs","Moves"],"rows":[["RNN original","20","11,520","33,280","1,152,000","3,328,000"],["RNN proposed","82","5,617","8,343","561,700","834,300"],["GMM original","18","133,200","376,800","13,320,000","37,680,000"],["GMM proposed","35","26,716","41,708","2,671,600","4,170,800"]]},
  {"type":"text","text":"At 200 frames, both totals double. The proposed bar tracker checks 8,341,600 moves rather than 75,360,000, about one check for every nine before. Each tick is a tempo choice. Divide the original 200-frame checks into four equal strips for the beat tracker or nine for the bar tracker. At 100 frames each filled length halves. Compare only within one tracker. These are not timings. Feature extraction and observation scoring are excluded; ID width also affects bytes (§4.2, p. 77)."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, sensitivity
narrative-pattern: contrast, transformation
techniques: unit-chart, custom:live-simulation
composition: juxtaposed
animation: staged-transition
devices: direct-labels, evidence-drill

#### Bibliography

- ref: krebs2015
  role: data-source
  claim: Reported state and transition counts determine predecessor and move budgets for a chosen frame count.
  locator: p. 77, Table 1
  chart: krebs2015-table-1
  note: Original table crop (CC BY 4.0). For counting and ID width, see §2.4, pp. 74–75 and §4.2, p. 77.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/cost.js
docs: demos/tempo-tracking/refresh/cost.md

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 0b0a413dab59
review: e6b6df4b-60d8-46a8-ab8e-8f571369ef0a
rubric: 3
ranked: 2026-12-27
why: The aligned outlines show one filled strip against nine on the same scale while the tempo ticks nearly double. The captions explain the loop but repeat the ratio and caveats without tracing why fewer moves survive.
fix: Unit chart: trace one exit into a strip and move storage arithmetic to the drill-down.
