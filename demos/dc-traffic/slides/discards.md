### Check discards before blaming the busiest links {#discards}

#### Notes

illustrative

#### Summary

Benson and colleagues report discard-bearing core and aggregation links below about 30% average utilization, versus edge links reaching about 60%. The observation rejects a high-average requirement, not competing explanations for discards or request latency.

#### Keywords

discards, average link utilization, edge, aggregation, core, discard magnitude, output queue, event-level join

#### Captions

- If a link needed to be busy to have discards, which column would test that: how big the discards were, or how busy those links averaged?
- Average load. The authors found discards even on core and aggregation links averaging below about thirty percent. They did not match discards to bursts, queues, or requests.

#### Steps

- Reveal the reported average load of links with discards and the missing event-level join.

#### Reading

[{"type":"text","text":"Read the average-load column to test whether a link needed a high average to have discards. The authors report discard-bearing core and aggregation links below about 30% average utilization, compared with edge links reaching about 60%. These are averages for links, not readings at the instant of a discard."},{"type":"text","text":"Aggregation has the longest visible discard-magnitude tail, notably CLD4. Figure 11 labels magnitude in bits; section 3.1 describes packet discard counters and does not document a conversion. Neither magnitude nor the clipped distribution gives per-packet loss probability. The authors report collecting discards at cloud and private sites only, regardless of the campus names shown in the legends."},{"type":"text","text":"The paper does not align a particular discard with a burst, output queue, or request. A burst remains a hypothesis; compare synchronized measurements on the affected output path against other sources of request delay."}]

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
  note: PDF pp. 10–11, Figures 11(a–c) and 12(a–c). Original redrawn comparison, using the prose utilization bounds and qualitative plot tails. Section 3.1 (PDF p. 3) limits discard collection to cloud and private sites and describes packet counts, not the bits labeled in Figure 11.
  display: footer

#### Evidence

docs: bibliography.csl.json
