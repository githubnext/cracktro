### Look past the average: one queue spills {#same-load}

#### Notes

illustrative

#### Summary

Two synthetic gates each get 20% offered load over 100 ms. With identical service and finite queues, steady arrivals drop 0 units and carry 20%; a short rush drops 13 units and carries 7%. A quiet average cannot rule out transient local congestion, but this model does not explain any measured drop or service slowdown.

#### Keywords

offered load, carried utilization, finite queue, burst, drops, observation window, synthetic comparison

#### Captions

- The dashboard looks quiet, but the service is slow. Which gate would you expect to spill?
- Only the short rush gets ahead of its gate. The buffer holds some of the excess; the rest is dropped.
- Once the queue drains, does the dashboard still tell the same story for both?
- No. Both got the same offered load, but the burst gate carried less. That is possible in this model, not a diagnosis of a real request.

#### Steps

- Replay to 5 ms: the steady queue stays empty and the rush fills its queue and drops 13 units.
- Finish at 100 ms: both queues are empty; steady drops 0 units and carries 20%; the rush drops 13 units and carries 7%.

#### Reading

[
  {"type":"text","text":"Which gate spills? In this synthetic fixed-rate example, each gate serves 1 unit/ms and can hold 2 units in its queue. Each gets 20 units over 100 ms (20% offered). Gate A receives 0.2 units/ms throughout; gate B receives 4 units/ms for the opening 5 ms, then none."},
  {"type":"text","text":"Gate A never queues or drops. Before Gate B's rush ends, 15 arrivals exceed immediate service capacity. Two fit in the queue and 13 are dropped. The queue then drains in 2 ms."},
  {"type":"text","text":"Over the full 100 ms (100 units of possible service per gate), Gate A carries 20% and Gate B carries 7%. Benson, Akella & Maltz (2010), section 6.3.2 and Figure 12, compare utilization on links with discards. The synthetic queue is not a reproduction and does not identify why any packets were discarded or why a service was slow."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, temporal
narrative-pattern: reveal
techniques: flow-diagram, timeline
composition: juxtaposed
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: benson2010
  role: supporting
  claim: The authors examine the utilization of links with discards.
  locator: section 6.3.2, Figure 12
  note: Motivation only. Dossier experiment S1 is an original synthetic queue, not a reproduction of the observations.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 68e5b2b9e113
rubric: 3
ranked: 2026-12-27
why: Paired replay makes equal offered load and unequal outcomes clear; animated spill distinctive, two-panel comparison familiar (conservative whole reading of two; other 97).
fix: Make the defining motion the dominant focal visual and trim competing readouts.
