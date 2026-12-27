### More tempos, fewer moves to check {#cost}

#### Summary

Both proposed graphs offer more tempos but have fewer states and transitions. Doubling the frame count doubles the Viterbi storage and move counts, not necessarily total runtime.

#### Keywords

Viterbi, graph size, states, edges, frames, predecessor IDs, RNN, GMM, Table 1

#### Captions

- More tempos sound expensive. What would I count before trying to run this?
- Count states and edges separately. At every frame, remember the winning predecessor for each state and check every allowed move.
- So with twice as many frames, I need twice as many IDs and checks. Does that hold for the bar tracker too?
- Yes. Both proposed graphs still need fewer checks than their originals. That leaves out audio processing, and the size of an ID matters for memory.
- Did the smaller graphs cost us any accuracy?
- Let’s hold the recordings and the test fixed. One comparison runs the other way.

#### Steps

- Double the RNN beat tracker’s window to 200 frames. Both counts double in each row.
- Compare the GMM bar tracker at 100 frames. The scales change for this pair.
- Double the GMM window to 200 frames. The proposed graph still needs fewer checks.

#### Reading

[
  {"type":"text","text":"Does checking more tempos require more work? For each frame, Viterbi keeps one predecessor ID per state and checks one move per transition (edge). Follow the IDs backward to recover the best path. Multiply each count by the number of frames K. The first three numeric columns below come from Krebs, Böck and Widmer (2015), Table 1, p. 77. Totals follow §2.4, pp. 74–75."},
  {"type":"table","caption":"Reported graphs and derived budgets at K = 100 frames","columns":["Tracker","Tempos","States","Edges","IDs","Moves"],"rows":[["RNN original","20","11,520","33,280","1,152,000","3,328,000"],["RNN proposed","82","5,617","8,343","561,700","834,300"],["GMM original","18","133,200","376,800","13,320,000","37,680,000"],["GMM proposed","35","26,716","41,708","2,671,600","4,170,800"]]},
  {"type":"text","text":"At 200 frames, both totals double. For example, the proposed bar tracker checks 8,341,600 moves rather than the original’s 75,360,000. Each plot starts at zero and ends at the original tracker’s 200-frame total. Compare within one tracker and one plot. These are not timings. Feature extraction and observation scoring are excluded; ID width also affects bytes (§4.2, p. 77)."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, sensitivity
narrative-pattern: contrast, transformation
techniques: bar-chart, custom:live-simulation
composition: juxtaposed
animation: staged-transition
devices: direct-labels, evidence-drill

#### Bibliography

- ref: krebs2015
  role: data-source
  claim: Reported state and transition counts determine predecessor and move budgets for a chosen frame count.
  locator: p. 77, Table 1
  note: For counting and ID width, see §2.4, pp. 74–75 and §4.2, p. 77.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/cost.js
docs: demos/tempo-tracking/refresh/cost.md
