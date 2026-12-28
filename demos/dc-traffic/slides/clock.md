### One port's daily swing doesn't speak for its tier {#clock}

#### Notes

illustrative

#### Summary

Figure 14's cloud port swings about 6 percentage points between its weekday peak and weekend trough (approx.), and the paper does not state its tier. On approximate middle-half bands read from Figure 15, that swing fits edge, PRV2 aggregation and CLD4 core, but not cloud aggregation or CLD5 core. One port cannot stand for a tier.

#### Keywords

peak minus trough, percentage points, gap ruler, middle half, edge, aggregation, core, CLD4, CLD5, PRV2, predict tier, time window

#### Captions

- This cloud port swings about six points from Friday peak to weekend trough. Which tier would you guess it sits in?
- The paper doesn't say. Drop the swing on the ruler: each band is the middle half of one site's links in one tier.
- So six points lands inside edge, PRV2 aggregation and CLD4 core alike?
- Yes, and outside cloud aggregation and CLD5 core. A single gap can't identify a tier, so measure the link and window your symptom actually used.

#### Steps

- Drop the port's ≈6-point swing onto the gap ruler and grow each tier's middle-half band.

#### Reading

[
  {
"type": "text",
"text": "Figure 14 shows five days at one router port in an unnamed cloud data center; the paper does not state its tier. On our approximate reading, its outbound utilization peaks near 10% on Friday and falls to about 4% over the weekend, a swing of about 6 percentage points. Predict whether that swing looks like an edge, aggregation or core link."
},
  {
"type": "text",
"text": "Advance to drop the swing onto a log-scale ruler of per-link peak-minus-trough gaps. Each band is our approximate reading of where a Figure 15 curve crosses 25% and 75%: the middle half of that site's links in that tier. Edge stays below about 10 points at every plotted site, cloud aggregation below about 3, PRV2 aggregation spans about 0.05 to 20, CLD4 core about 3 to 15 and CLD5 core below about 4. The 6-point swing falls inside three bands across all three tiers and outside two. The paper singles out CLD4 and CLD5 for significant core variation, but a gap drops timing, duration and cause, so one port cannot stand for its tier."
}
]

#### Visualization

slide-type: data
analytical-intent: distribution, comparison
narrative-pattern: reveal, contextualization
techniques: interval-plot, sparkline
composition: superposed
animation: staged-transition
devices: predict-reveal, reference-line, direct-labels

#### Bibliography

- ref: benson2010
  role: supporting
  claim: One cloud port's five-day swing illustrates a daily pattern; per-link peak-to-trough gaps differ among sites and tiers in the week-long analysis, with CLD4 and CLD5 singled out for core variation.
  locator: section 6.4, Figure 14
  note: PDF pp. 10–12, Figures 14 and 15(a–c). Approximate 25th–75th percentile band readings and an original sparkline redraw; no raw-trace reproduction or causal workload attribution.
  display: footer

#### Evidence

code: deck/clock.js
docs: bibliography.csl.json

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: fe7273366561
rubric: 3
ranked: 2026-12-27
why: Two independent readings agree: the dropped port marker fits bands in three tiers, so one swing can't identify its tier; the five-row ruler competes somewhat.
fix: Simplify tier rows so the dropped marker and its three matches dominate.
