### Count hot intervals, then count hot links {#hot-links}

#### Notes

illustrative

#### Summary

Follow one link across intervals to measure persistence; freeze one interval and count across links to measure prevalence. A tier snapshot and either share can hide the output in trouble.

#### Keywords

hot-spot links, persistence, prevalence, utilization, five-minute intervals, core, aggregation, edge, denominator, Figures 9 10 13

#### Captions

- The core looks busy. Is the same output busy every time?
- Read along one link to see how often it crosses the threshold. That row tells you nothing about how many other links are hot with it.
- Freeze one interval instead. What are we dividing by now?
- All the links seen in that interval. A small share can still include your output. Check its counters during the slowdown before ruling out the network.

#### Steps

- Freeze interval D. Count hot links together, not how long any link stays hot.

#### Reading

[{"type":"text","text":"Hot means at least 70% of link capacity in the sampled interval, not loss or delay. In the synthetic grid, dots are hot and dashes are below threshold. Follow link B: it is hot in four of six intervals. Freeze interval D: one of six links is hot. This grid is not a reconstruction of the paper's data."},{"type":"text","text":"Figure 9 shows utilization distributions in a single selected five-minute interval. Edge is mostly light; PRV2 has higher aggregation utilization than the cloud sites plotted in panel (b); CLD4 has a stronger core tail. EDU2 is absent from this figure. Figure 10 distributes each link's fraction of sampled intervals hot: Section 6.3.1 reports 3% of edge/aggregation links hot in more than 0.1% of intervals and roughly 20% of CLD4/5 core links hot in at least half of intervals each. PRV2 has a visible aggregation tail."},{"type":"text","text":"Figure 13 plots simultaneous core hot-link shares over roughly a day of five-minute intervals, with different vertical scales. CLD1 has rare peaks of approximately 0.002 as a fraction (0.2%); the prose percentage conflicts with that plotted unit. CLD2 often has a few percent hot; the gap is unexplained. CLD5 peaks below 25%, which does not say how many different links were ever hot or whether spare capacity can be reached. Check the actual output in the slow interval; these observations do not diagnose latency."}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: contrast
techniques: membership-matrix
composition: single
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: benson2010
  role: supporting
  claim: Figure 9 compares utilization over links by tier in one selected interval, Figure 10 compares hot-interval frequency over links, and Figure 13 tracks simultaneous core hot-link share over time.
  locator: section 6.3, Figure 13
  note: See also PDF pp. 9–10, section 6.2 and Figures 9(a–c) and 10(a–c). Original synthetic teaching grid, not reconstructed data. CLD1's plotted fraction takes precedence over the conflicting prose unit; CLD5's simultaneous peak cannot count links ever hot.
  display: footer

#### Evidence

docs: bibliography.csl.json
