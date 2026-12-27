### Discards appeared on links averaging under 30% {#discards}

#### Notes

illustrative

#### Summary

Benson and colleagues report discard-bearing core and aggregation links below about 30% average utilization, versus edge links reaching about 60%. The observation rejects a high-average requirement, not competing explanations for discards or request latency.

#### Keywords

discards, average link utilization, edge, aggregation, core, discard magnitude, output queue, event-level join

#### Captions

- The dashboard looks quiet, but the request is slow. Which would test the busy-link assumption: discard size or average load?
- Average load gives the counterexample. It doesn't tell us when those links got busy, or which queue the slow request used.

#### Steps

- Reveal the reported average-utilization bounds and edge comparison against the paper's hot-interval reference.

#### Reading

[{"type":"text","text":"Read the average-load column to test whether a link needed a high average to have discards. The authors report discard-bearing core and aggregation links below about 30% average utilization, compared with edge links reaching about 60%. The 70% reference defines hot sampled intervals; a link average does not say whether or when a link crossed it."},{"type":"text","text":"Aggregation has the longest visible discard-magnitude tail, notably CLD4. Figure 11 labels magnitude in bits; section 3.1 describes packet discard counters and does not document a conversion. Neither magnitude nor the clipped distribution gives per-packet loss probability. The authors collected counters for at least 10 days per site and discards at cloud and private sites only, regardless of the campus names shown in the legends."},{"type":"text","text":"The paper does not align a particular discard with a burst, output queue, or request. A burst remains a hypothesis; compare synchronized measurements on the affected output path against other sources of request delay."}]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: reveal, contrast
techniques: interval-plot, table
composition: single
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: benson2010
  role: supporting
  claim: Discard-bearing core and aggregation links averaged below about 30%, whereas edge links reached about 60%; the paper does not match discard events to bursts, queues, or requests.
  locator: section 6.3.2
  note: PDF pp. 10–11, Figures 11(a–c) and 12(a–c). Original comparison of prose bounds and qualitative tails. Section 6.3 (PDF p. 9) defines 70% for hot sampled intervals. Section 3.1 (PDF p. 3) reports at least 10 days of counter collection per site and packet discard counts for cloud and private sites only, not the bits labeled in Figure 11.
  display: footer

#### Evidence

docs: bibliography.csl.json
