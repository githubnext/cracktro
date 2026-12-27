### Widen the bins. Keep the busy spells. {#bins}

#### Notes

illustrative

#### Summary

One PRV2 trace alternates between busy and quiet in both 15 ms and 100 ms packet-count bins. Neither bin width measures burst duration, and neither plot measures queue overflow. Matching the headings in Tables 4–5, the reported best-fit family changes for at least one statistic at five of seven switches when using just the dominant application rather than all traffic.

#### Keywords

packet-count bins, arrival95, ON/OFF, within-ON gaps, PRV2, lognormal, Weibull, dominant application, aggregate fits

#### Captions

- A different rack can run different applications. What about the timing at just one switch?
- Widen the bins. The quiet stretches still break up the busy ones. That tells us when to look closer, not whether any queue overflowed.
- Could you model the whole switch with its busiest application?
- Match the gap, ON, and OFF columns first. Five of the seven switches change at least one winning family. A best fit isn't a calibrated traffic generator.

#### Steps

- Switch the same PRV2 trace from 15 ms to 100 ms bins. Busy and quiet spells remain visible.

#### Reading

[
  {"type":"text","text":"Figure 6(a–b) shows one PRV2 switch trace plotted with 15 ms and 100 ms packet-count bins. The paper reports similar patterns at the other six sampled switches. The redraw shows approximate activity locations only, not digitized counts. Bin width is not burst length; packet counts alone do not measure utilization or show whether a queue overflowed."},
  {"type":"text","text":"Section 5.2 defines ON as a maximal run of consecutive packet gaps below arrival95, the local 95th percentile for the switch. An OFF interval separates ON runs. This rule applies to packet timestamps, not the bin widths or the drawing. Figure 7's caption and prose do not clearly identify the panel cohorts, and the printed time scales conflict. Compare the printed errors only within each panel."},
  {"type":"table","caption":"Figure 7 printed fit errors (lower is better; error formula unspecified)","columns":["Panel","Lognormal","Weibull","Exponential","Pareto"],"rows":[["(a) Within-ON gap","0.011119","0.013792","0.059716","0.027664"],["(b) ON duration","0.016093","0.016516","0.01695","0.03225"],["(c) OFF duration","0.081732","0.090269","0.11594","0.66908"]]},
  {"type":"table","caption":"Tables 4–5, matched by heading. Aggregate to dominant application; L = lognormal, W = Weibull, E = exponential.","columns":["Switch","Within-ON gap","ON duration","OFF duration"],"rows":[["PRV2-1","L → W","L → E","L = L"],["PRV2-2","L = L","L = L","L → W"],["PRV2-3","L = L","L → E","L → W"],["PRV2-4","L = L","L → W","L = L"],["EDU1","W → L","W = W","L = L"],["EDU2","W = W","W = W","L = L"],["EDU3","W = W","W = W","L = L"]]},
  {"type":"text","text":"Despite the prose summary, all four PRV2 switches and EDU1 change at least one best-fit family; EDU2 and EDU3 do not. This is a count of differing labels, not a new fit or significance test. No timing calibration or causal link to request latency follows."}
]

#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: transformation, overview-to-detail
techniques: timeline, custom:fit-matrix
composition: single
animation: staged-transition
devices: direct-labels, evidence-drill

#### Bibliography

- ref: benson2010
  role: data-source
  claim: Both bin widths show alternating activity at one PRV2 edge switch. Fits vary by statistic, and the matched table headings show aggregate and dominant-app family differences.
  locator: section 5.2, Figure 6
  note: PDF pp. 6–8, Fig. 6(a–b), Fig. 7(a–c), and Tables 4–5. Original approximate redraw, not paper artwork; timings and the fit error metric are not calibrated here. Count winner differences using tables, not the prose summary.
  display: footer

#### Evidence

docs: bibliography.csl.json
