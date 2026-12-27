### Sharper stops helping {#tuning}

#### Summary

On 1,139 tuning excerpts, beat timing peaked at penalties of 125 for the neural tracker and 95 for the mixture tracker. Holding those penalties fixed, gains leveled off near 75 and 40 tempo choices respectively. These are tuning results, not held-out scores.

#### Keywords

Cemgil, tuning, Gaussian mixture model, GMM, recurrent neural network, RNN, beat timing, Experiment 1, Figures 3 and 4

#### Captions

- If the clock prefers a steady beat, should we push the penalty all the way up?
- Let’s check the tuning set. Higher Cemgil scores mean closer beat timing. The solid line tracks beats with a neural network. The dashed one tracks bars with a mixture model.
- Do those curves keep climbing?
- No. With as many tempo choices as each tracker allows, the best penalties were 125 for the neural tracker and 95 for the mixture tracker.
- Keep those penalties. How much does adding tempo choices help?
- Gains level off near 75 and 40 choices respectively. That’s on the tuning excerpts, not a universal rule. Does adding choices mean checking more moves?

#### Steps

- Reveal Figure 3 at each tracker’s maximum tempo count. Mark the reported best penalties: 125 for RNN and 95 for GMM.
- Reveal Figure 4 at those fixed penalties. Mark the approximate leveling regions near 75 tempos for RNN and 40 for GMM.

#### Reading

[{"type":"text","text":"Does a sharper preference always improve beat timing? Experiment 1 used 1,139 tuning excerpts. Cemgil gives more credit to detected beats near an annotated beat, using a Gaussian window with standard deviation 40 ms. Higher is better. The solid line represents a recurrent neural network (RNN) beat tracker. The dashed line represents a Gaussian mixture model (GMM) bar tracker. The authors measured beat timing for both."},{"type":"text","text":"Figure 3 varies penalty λ from 0 to 500. Each tracker uses its maximum number of tempo choices for 55–215 BPM: 82 for RNN and 41 for GMM. Scores rise steeply at first, then flatten or decline. The authors report the highest scores at λ = 125 for RNN and λ = 95 for GMM."},{"type":"text","text":"Figure 4 holds each of those penalties fixed and varies tempo count. Gains level off near 75 for RNN and 40 for GMM. The dashed curve ends at 41 because the GMM tracker uses longer frames. These are approximate redraws on different vertical scales, not digitized observations. The paper reports no error bars for these plots. The results do not establish universal optima or held-out performance."}]

#### Visualization

slide-type: data
analytical-intent: sensitivity, comparison
narrative-pattern: reveal, contrast
techniques: line-chart, small-multiples
composition: juxtaposed
animation: staged-transition
devices: direct-labels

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
