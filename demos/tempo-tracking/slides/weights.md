### The penalty changes the odds, not the exits {#weights}

#### Notes

illustrative

#### Summary

At beat entry, a synthetic clock can stay at 120 BPM or switch to 100. Raising the penalty λ from 0 to 6 shrinks the switch weight from 1 to 0.367879. One frame earlier the switch is unavailable at either setting.

#### Keywords

transition weight, legal move, beat entry, tempo ratio, lambda, normalized probability, Viterbi, Figure 2

#### Captions

- Both arrows are open. If we raise the penalty to six, which arrow disappears?
- Neither. The slower move’s weight falls to about 0.37. Staying keeps its weight of one. Look at the curves: a stronger penalty narrows the peak around unchanged tempo.
- So is there a 37 percent chance we slow down?
- Divide by the sum of both weights first. That gives about 27 percent for the transition. Viterbi compares complete paths with the audio, so we still can’t name a winner.
- What if we turn the penalty off one frame earlier?
- We still have to continue at 120. The clock hasn’t reached the beat boundary yet. Once we get there, does a sharper preference actually help timing?

#### Steps

- Raise λ from 0 to 6 at position 25. Both arrows remain, but the switch weight falls to 0.367879 and its normalized probability to 0.268941.
- Return to position 24 with λ still at 6. Only position 25 at 120 BPM is reachable. Try lowering λ here.

#### Reading

[{"type":"text","text":"Which exit disappears at λ = 6? This synthetic clock starts at 120 BPM. Each frame lasts 20 ms, so a beat takes 25 frames. Count from one. At position 25 either next move enters position 1 of the next beat. The relative weight is the exponential of minus λ times the absolute distance of new BPM divided by old BPM from one. Staying has weight 1. Switching to 100 BPM has weight exp(−λ/6). Divide each weight by their sum to get a transition probability."},{"type":"text","text":"Position 25, λ = 0: stay 1, switch 1; probabilities 0.5 and 0.5. At λ = 3: stay 1, switch 0.606531; probabilities 0.622459 and 0.377541. At λ = 6: stay 1, switch 0.367879; probabilities 0.731059 and 0.268941. Position 24, any slider setting: only position 25 at 120 BPM is legal, with weight and probability 1. The switch is unavailable. Reset restores position 25 and λ = 0."},{"type":"text","text":"Figure 2 uses separate settings of 10, 25 and 100. The peak stays at a tempo ratio of one and gets narrower. These are relative weights, not performance scores. The ideal rule does not prune small weights. Later implementations can use ratios of beat durations instead and remove tiny weights. Viterbi also uses audio evidence along whole paths. A preferred move need not lie on the winning path."}]

#### Visualization

slide-type: data
analytical-intent: sensitivity, comparison
narrative-pattern: contrast, reveal
techniques: bar-chart, function-plot, flow-diagram
composition: juxtaposed
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: The beat boundary determines eligible tempos. The relative penalty depends on the new to old tempo ratio. The two-speed calculation illustrates the rule, not a reported run.
  locator: pages 74–75
  note: Eqs. 7, 9–10, Figures 1b and 2.
  display: footer
- ref: krebs2015
  role: supporting
  claim: Decoding compares paths conditioned on observations.
  locator: section 2.1
  note: Pages 72–73, Eq. 1.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/weights.js
data: demos/tempo-tracking/bibliography.csl.json

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 982db954ed7c
rubric: 3
ranked: 2026-12-27
why: A shorter switch bar with an intact arrow distinguishes lower weight from an illegal move. The unrelated slider range and paper curves split attention; the caption turns the penalty off but the final hold still shows 6.
fix: Bar chart — “A penalty of 6 leaves both beat-entry moves legal.” Return the slider to zero at 24 with the narration and defer the reference curves.
