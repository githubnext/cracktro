### Keep both suspects on the clock {#trace-the-wait}

#### Notes

illustrative

#### Summary

Benson, Akella and Maltz found discards on core and aggregation links averaging under 30% utilization, so a quiet dashboard does not clear a request's network path. Put output-queue depth at the actual egress port and the dependency span on the slow request's own clock. Both waits can overlap; timing is a clue, not proof of cause.

#### Keywords

slow request, queue wait, dependency span, time-aligned telemetry, output port, average utilization, discards, contention

#### Captions

- You're on call. A request stalls, but the dashboard looks quiet. What would you ask for before you clear the network?
- Ask for rows on that request's clock: queue depth at the port that sent its packets, and how long the dependency call took.
- And if the queue builds while the dependency is still running?
- Keep both suspects. The study says a quiet average can't rule out the network; it can't tell you what stalled this request.

#### Steps

- Dashed queue-depth and dependency shapes fill the request clock: the rows you would capture, not measurements. Next: correlate their timing; a match is a clue, not proof.

#### Reading

[
  {"type":"text","text":"Some links in the study recorded discards despite low average utilization (Benson, Akella and Maltz, section 6.3.2, Figure 12). That observation does not identify why the packets were discarded."},
  {"type":"text","text":"Consider a synthetic slow request with two candidate waits: one at the network output gate and another at a dependency. The dashed intervals show hypotheses, not measured timing or a required ordering. Which measurement bundle could help tell them apart?"},
  {"type":"text","text":"Align the request trace and dependency span with fine-grained queue depth at the outgoing port on the actual path and in the relevant direction. A dashboard rollup loses the request's timing; switch counters alone leave the rival unchecked."},
  {"type":"text","text":"A queue buildup aligned with the delay supports a congestion hypothesis; a long dependency span supports investigating the dependency, which might itself be waiting on a network. The waits can coexist. Neither timing match proves cause."}
]

#### Visualization

slide-type: diagram
techniques: timeline
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: benson2010
  role: supporting
  claim: The authors observed discards on links with low average utilization.
  locator: section 6.3.2, Figure 12
  note: PDF pp. 10–11. The collection description in section 3.1 limits discard coverage to CLD and PRV. No matching event-level queue and request traces establish cause.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: bb98e35234ca
rubric: 3
ranked: 2026-12-27
why: Two independent readings agree: synthetic queue and dependency spans align on one request clock, reported finding kept distinct, no-proof caveat lands; timeline familiar.
fix: Make the returning egress gate more prominent beside the two aligned waits.
