### Where does beat timing peak? {#tuning}

#### Summary

On 1,139 tuning excerpts, beat timing peaked at penalties of 125 for the neural tracker and 95 for the mixture tracker. With those penalties fixed, the authors estimated that gains leveled off near 75 and 40 tempo choices respectively. The mixture sweep ends at 41. These are tuning results, not held-out scores.

#### Keywords

Cemgil, peak hunt, tempo penalty, tuning, Gaussian mixture model, GMM, recurrent neural network, RNN, beat timing, Experiment 1, Figures 3 and 4

#### Captions

- Both lines climb when we penalize tempo changes. Would you keep turning the penalty up to 500?
- First, pick a peak. Higher means closer beat timing. Follow the solid ridge for the neural tracker and the dashed one for the mixture tracker.
- I’d bet on the steep start. Where do they top out?
- At 125 and 95, respectively. Both finish lower at 500. That’s with each tracker using as many tempos as it can on the tuning set.
- Hold those penalties steady. How many tempo choices are enough?
- The authors estimate about 75 and 40. The mixture tracker stops at 41, so we can’t see much past 40. What do extra choices cost?

#### Steps

- Reveal Figure 3 at each tracker’s maximum tempo count. Mark the reported best penalties: 125 for RNN and 95 for GMM.
- Reveal Figure 4 at those fixed penalties. Mark the authors’ estimates near 75 tempos for RNN and 40 for GMM. The GMM sweep ends at 41.

#### Reading

[{"type":"text","text":"Does a sharper preference always improve beat timing? Experiment 1 used 1,139 tuning excerpts. Cemgil gives more credit to detected beats near an annotated beat, using a Gaussian window with standard deviation 40 ms. Higher is better. The solid line represents a recurrent neural network (RNN) beat tracker. The dashed line represents a Gaussian mixture model (GMM) bar tracker. The authors measured beat timing for both."},{"type":"text","text":"Figure 3 varies penalty λ from 0 to 500. Each tracker uses its maximum number of tempo choices for 55–215 BPM: 82 for RNN and 41 for GMM. Scores rise steeply at first, then flatten or decline. The authors report the highest scores at λ = 125 for RNN and λ = 95 for GMM."},{"type":"text","text":"Figure 4 holds each of those penalties fixed and varies tempo count. The authors estimate that gains level off near 75 for RNN and 40 for GMM. The dashed curve ends at 41 because the GMM tracker uses longer frames. It cannot show a long plateau beyond 40. These are approximate redraws on different vertical scales, not digitized observations. The paper reports no error bars for these plots. The results do not establish universal optima or held-out performance."}]

#### Visualization

slide-type: data
analytical-intent: sensitivity, comparison
narrative-pattern: reveal, contrast
techniques: line-chart, small-multiples, ridgeline
composition: juxtaposed
animation: staged-transition
devices: predict-reveal, direct-labels, highlight

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: Experiment 1 reports separate sweeps of the tempo penalty and number of tempos, measuring beat timing with Cemgil on 1,139 tuning excerpts.
  locator: pages 75–76
  note: Sections 3.1–3.3 and 4.1, Figures 3–4.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/tuning.js
data: demos/tempo-tracking/bibliography.csl.json

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 539ac490ae9f
rubric: 3
ranked: 2026-12-27
why: The paired ridges identify early peaks and the short mixture sweep. Different vertical scales and overlapping fills complicate comparisons, though the source explicitly qualifies the redraw and tuning sample.
fix: Small multiples: “Both trackers peak before the maximum penalty” — align the score axes, remove area fills and mark the mixture endpoint at 41.
