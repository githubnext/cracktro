### Which winds contribute most to transfer? {#wind-weight}

#### Summary

Wind speed bins that contribute most to modeled transfer can be faster than those that occur most often.

#### Keywords

Rayleigh, distribution, weighting, wind climatology

#### Captions

- The first histogram answers a weather question: how often does the wind blow at each speed?
- Now count what those winds contribute to exchange. The most common speed doesn't win. When you start with just a climatological mean, the historical fit bundles in a model of the variability you no longer have.

#### Reading

[{"type":"text","text":"For normalized Rayleigh winds with mean 7.4 m/s, the reconstructed wind-frequency histogram peaks near 6 m/s. Weight it by wind speed squared and renormalize; the peak moves to about 10 m/s. The bars integrate each 0.5 m/s bin exactly under the modeled distribution. Eqs. 1 and 3 use k in cm/h and wind at 10 m in m/s. Eq. 1 multiplies the squared climatological mean by 0.39; Eq. 3 uses 0.31 times the instantaneous or short-term squared speed. Both are scaled by (Sc/660) to power −1/2. For resolved equal-duration wind samples, average the squared speeds. A climatological mean by itself does not reveal the variance."}]

#### Visualization

slide-type: data
analytical-intent: distribution, comparison
narrative-pattern: transformation
techniques: histogram
composition: single
animation: staged-transition

#### Bibliography

- ref: wanninkhof-1992
  role: methodology
  locator: pages 7376–7377
  note: Fig. 5 and Eqs. 1–3. Original mean-matched reconstruction, not digitized observations.
  display: footer

#### Evidence

docs: refresh/wanninkhof-paper.md

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 27f0bb714379
review: 67766418-113c-494d-833d-6068cd9d7be3
rubric: 3
ranked: 2026-12-22
why: The cyan staircase remains behind the yellow peak, making both crests visible and sketchable on the same bins. The formula card still competes.
fix: Histogram transformation: hold the outline while the bins reweight, then reveal the formulas.
