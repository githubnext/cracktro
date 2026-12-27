### Core + aggregation links with discards averaged <30% {#discards}

#### Notes

illustrative

#### Summary

Benson and colleagues report discard-bearing core and aggregation links below 30% average utilization, versus edge links reaching about 60%. Neither average tells you when the discards happened.

#### Keywords

discards, average link utilization, edge, aggregation, core, discard magnitude, output queue, event-level join, hot interval

#### Captions

- If the dashboard looks quiet, can we clear the network?
- Not on an average alone. To explain the stall, we'd need to line up the request trace with measurements at the output port that carried its packets.

#### Steps

- Sweep in the open bound for core and aggregation and swing the edge needle to its approximate reported high.

#### Reading

[{"type":"text","text":"Predict whether the edge comparison reaches the paper's hot-interval threshold. The shared teal arc and its open endpoint mean the paper reports discard-bearing core and aggregation links below 30% average utilization, not a distribution of individual observations. The edge needle marks the reported approximate high, about 60%, not a mean across the edge. The 70% reference defines hot sampled intervals; a link average does not say whether or when a link crossed it."},{"type":"text","text":"Aggregation has the longest visible discard-magnitude tail, notably CLD4. Figure 11 labels magnitude in bits; section 3.1 describes packet discard counters and does not document a conversion. Neither magnitude nor the clipped distribution gives per-packet loss probability. The authors collected counters for at least 10 days per site and discards at cloud and private sites only, regardless of the campus names shown in the legends."},{"type":"text","text":"The paper does not align a particular discard with a burst, output queue, or request. A burst remains a hypothesis; compare synchronized measurements on the affected output path against other sources of request delay."}]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: reveal, contrast
techniques: custom:utilization-dial
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: benson2010
  role: supporting
  claim: Discard-bearing core and aggregation links averaged below 30%, whereas edge links reached about 60%; the paper does not match discard events to bursts, queues, or requests.
  locator: section 6.3.2
  note: PDF pp. 10–11, Figures 11(a–c) and 12(a–c). Original comparison of prose bounds and qualitative tails. Section 6.3 (PDF p. 9) defines 70% for hot sampled intervals. Section 3.1 (PDF p. 3) reports at least 10 days of counter collection per site and packet discard counts for cloud and private sites only, not the bits labeled in Figure 11.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: dac3ea7e7ade
rubric: 3
ranked: 2026-12-27
why: Two independent readings agree: open bound and edge needle stop short of the hot-interval guide; missing event join is named; dense side panel dilutes dial focus.
fix: Trim side-panel copy so the dial and missing join dominate.
