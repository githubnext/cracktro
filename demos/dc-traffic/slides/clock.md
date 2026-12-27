### Compare daily swings link by link {#clock}

#### Notes

illustrative

#### Summary

One cloud port's five plotted days show weekday peaks and a weekend dip. In the week-long study, per-link peak-to-trough gaps varied by site and tier. A gap shows how far a link's utilization moved, not when, for how long, or why.

#### Keywords

time window, port utilization, inbound, outbound, weekday, weekend, peak minus trough, percentage points, per-link distribution

#### Captions

- If you checked this port on Sunday, what would you miss about Friday and Monday?
- The outbound line climbs higher on those weekdays. Put the bracket between the Friday high and the weekend low to summarize the swing.
- Does that gap tell me what to expect from a different link?
- No. The weekly comparison varies by tier and site. Check the time your service slowed down before deciding which output to inspect.

#### Steps

- Place the peak-to-trough bracket on the outbound trace, then watch the edge, aggregation, and core readings appear in order.

#### Reading

[
  {"type":"text","text":"Figure 14 illustrates five days, Friday through Tuesday, at one unnamed cloud router port. On this approximate redraw, the dashed outbound and solid inbound traces dip over the weekend. Find a high and low on the outbound trace."},
  {"type":"text","text":"Place the bracket. In the approximate outbound redraw, a 10% Friday peak minus a 4% weekend trough is a 6-percentage-point gap. The week-long comparison is a different view: calculate a gap per link, then compare shares within each site's tier. Figures 15a–b show that at about 10 points, roughly 80% or more of plotted edge and cloud aggregation links are at or below the cutoff, versus roughly 50% of PRV2 aggregation links. In Figure 15c, several core sites are below half at a 1-point cutoff; CLD4 and CLD5 show broad spreads. These are approximate graph readings. The gap summarizes size, not timing, duration or cause."}
]

#### Visualization

slide-type: data
analytical-intent: temporal, distribution, comparison
narrative-pattern: overview-to-detail, reveal
techniques: line-chart, bar-chart
composition: juxtaposed
animation: staged-transition
devices: annotation, direct-labels, predict-reveal

#### Bibliography

- ref: benson2010
  role: supporting
  claim: A five-day example illustrates a single cloud port's daily pattern; per-link peak-to-trough gaps differ among sites and tiers in the week-long analysis.
  locator: section 6.4, Figure 14
  note: PDF pp. 10–12, Figures 14 and 15(a–c). Approximate visual readings and original redraw; no raw-trace reproduction or causal workload attribution.
  display: footer

#### Evidence

code: deck/clock.js
docs: bibliography.csl.json
