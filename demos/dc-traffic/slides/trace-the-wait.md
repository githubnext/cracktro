### Trace the wait, not the average {#trace-the-wait}

#### Notes

illustrative

#### Summary

Benson, Akella and Maltz observed discards on links with low average utilization. A quiet dashboard does not clear a request's network path. Align fine-grained queue depth at the actual outgoing port with the request trace and dependency span. The waits can coexist, and temporal alignment is a clue, not proof of cause.

#### Keywords

slow request, queue wait, dependency span, time-aligned telemetry, output port, average utilization, discards, contention

#### Captions

- You're on call. A request stalls, but the dashboard looks quiet. What would you ask for before you clear the network?
- Start with that request's clock. Find the port that sent its packets and check the queue in that direction. Then check how long the dependency took.
- What if both line up with the slowdown?
- Keep both suspects. This study tells you not to rule out the network from the average; it doesn't tell you what stalled this request.

#### Steps

- Align the actual output queue and dependency span to the slow request; timing supports a hypothesis, not proof.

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
