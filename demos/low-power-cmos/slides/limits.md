### Does lowering voltage always help? {#limits}

#### Summary

The parallel-only example uses more power at 1.4 V than at 1.5 V, while the combined design still saves power. In the filter, feedback prevents further parallelization at the target throughput.

#### Keywords

overhead, supply voltage, threshold, noise margin, recursion, feedback, IIR filter

#### Captions

- The combined design saved power at two volts. Predict what happens to these two designs between 1.5 and 1.4 volts. Does lower voltage help both?
- The parallel-only line turns up even as the voltage goes down. More lanes need more steering and routing at the full output rate. The combined design is still saving a little power.
- The seventh-order filter has no next point. A later result needs an earlier one, so you can't just add more independent lanes. There's no universal best voltage.

#### Reading

[{"type":"text","text":"Read Table III at fixed throughput. From 1.5 to 1.4 V, parallel alone goes from 0.13× to 0.14× power and 11× to 15× area. Parallel plus pipeline goes from 0.12× to 0.11× power and 7× to 10× area. The ratios use the 5 V baselines. The connecting strokes compare two tabulated values, not every intermediate voltage. The seventh-order infinite impulse response (IIR) filter is at 0.14× power at 1.5 V; at 1.4 V the table marks a recursive bottleneck, not another power value."},{"type":"text","text":"Eqs. 11–13 account for the hardware overhead of holding throughput fixed. Duplicated logic can run more slowly, but added data steering and some wiring still switch at the full output rate. As the supply approaches the voltage needed to turn a transistor on, gate delays rise steeply, calling for more duplication or shorter stages to keep up. Noise margins also shrink: there is less room for a signal to be disturbed without misreading a bit. Feedback is a separate constraint, because a later calculation may need an earlier result. Around 1.5 V describes the low-power region of this historical 2 µm study; it is not a universal minimum, and the combined design is still improving at 1.4 V."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: line-chart, custom:feedback-cutoff-marker
composition: juxtaposed
animation: progressive-reveal

#### Bibliography

- ref: chandrakasan-1992
  role: data-source
  claim: In the fixed-throughput comparison, overhead can reverse power savings; the parallel-only and combined designs do not turn at the same voltage, and the filter reaches a feedback bottleneck.
  locator: p. 482
  note: Table III and Fig. 10; Eqs. 11–13 explain the architectural overhead and delay trade.
  display: footer

#### Evidence

docs: refresh/chandrakasan-paper.md
