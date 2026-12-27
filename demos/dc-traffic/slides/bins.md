### Widen the bins. Keep the busy spells. {#bins}

#### Notes

illustrative

#### Summary

A seeded synthetic stream alternates between sending packets and silence. Switch from 15 ms to 100 ms bins without changing the underlying packets. One observed PRV2 switch trace also alternated at both widths. Neither bin width measures burst duration, and neither plot measures queue overflow.

#### Keywords

packet-count bins, arrival95, ON/OFF, within-ON gaps, PRV2, lognormal, Weibull, dominant application, aggregate fits

#### Captions

- Pick a quiet stretch in this synthetic stream. Will it disappear if we count arrivals in wider windows?
- The taller bars combine the same arrivals. Quiet spells still break up the busy ones; no packet was added by changing bins.
- Did the paper find that at a real switch?
- Yes, in the PRV2 example. Neither view tells us if packets waited or were dropped. For that, we'd need evidence from the affected output.

#### Steps

- Switch the same synthetic stream from 15 ms to 100 ms bins. Busy and quiet spells remain visible.

#### Reading

[
  {"type":"text","text":"The live slide streams synthetic packets from alternating Pareto-distributed ON and OFF periods. Show the math lists the seed, durations and packet spacing. These choices are illustrative, not a fit. Figure 6(a–b) separately shows one observed PRV2 switch trace plotted with 15 ms and 100 ms packet-count bins. The paper reports similar patterns at the other six sampled switches. Bin width is not burst length; packet counts alone do not measure utilization or show whether a queue overflowed."},
  {"type":"text","text":"Section 5.2 defines ON as a maximal run of consecutive packet gaps below arrival95, the local 95th percentile for the switch. An OFF interval separates ON runs. This rule applies to packet timestamps, not the bin widths or the drawing. Figure 7's caption and prose do not clearly identify the panel cohorts, and the printed time scales conflict. Compare the printed errors only within each panel."},
  {"type":"table","caption":"Figure 7 printed fit errors (lower is better; error formula unspecified)","columns":["Panel","Lognormal","Weibull","Exponential","Pareto"],"rows":[["(a) Within-ON gap","0.011119","0.013792","0.059716","0.027664"],["(b) ON duration","0.016093","0.016516","0.01695","0.03225"],["(c) OFF duration","0.081732","0.090269","0.11594","0.66908"]]},
  {"type":"table","caption":"Tables 4–5, matched by heading. Aggregate to dominant application; L = lognormal, W = Weibull, E = exponential.","columns":["Switch","Within-ON gap","ON duration","OFF duration"],"rows":[["PRV2-1","L → W","L → E","L = L"],["PRV2-2","L = L","L = L","L → W"],["PRV2-3","L = L","L → E","L → W"],["PRV2-4","L = L","L → W","L = L"],["EDU1","W → L","W = W","L = L"],["EDU2","W = W","W = W","L = L"],["EDU3","W = W","W = W","L = L"]]},
  {"type":"text","text":"Despite the prose summary, all four PRV2 switches and EDU1 change at least one best-fit family; EDU2 and EDU3 do not. This is a count of differing labels, not a new fit or significance test. No timing calibration or causal link to request latency follows."}
]

#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: transformation, overview-to-detail
techniques: timeline, custom:live-simulation
composition: single
animation: staged-transition
devices: direct-labels, evidence-drill

#### Bibliography

- ref: benson2010
  role: data-source
  claim: Both bin widths show alternating activity at one PRV2 edge switch. Fits vary by statistic, and the matched table headings show aggregate and dominant-app family differences.
  locator: section 5.2, Figure 6
  note: PDF pp. 6–8, Fig. 6(a–b), Fig. 7(a–c), and Tables 4–5. The slide's synthetic model is not fitted to PRV2. The published timing units conflict and the fit error metric is unspecified. Count winner differences using tables, not the prose summary.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: fae25a789ab7
rubric: 3
ranked: 2026-12-27
why: Same seeded arrivals genuinely rebinned with an observed-trace caveat; aligned timeline clear but a predictable chart treatment (conservative whole reading of two; other 97).
fix: Make the defining motion the dominant focal visual and trim competing readouts.
