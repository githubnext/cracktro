### Check the output, not just the pool {#route}

#### Notes

illustrative

#### Summary

Spare pooled capacity does not protect a specific output: where traffic can go determines whether its queue fills and drops packets. The four-output packet simulation is synthetic and seeded; Figure 16 is a separate model of aggregate demand, not a measurement of individual outputs.

#### Keywords

routing, output queue, packet simulation, buffer drops, offered vs carried, pooled capacity, offered demand, backlog growth, bisection capacity, PRV2, Figure 16

#### Captions

- The last view showed load changing over time. What if the total stays put but we change where the traffic goes?
- Same seeded arrivals both times. Split, every queue empties. All to A, its buffer fills and starts dropping packets while the other three sit idle.
- Does the paper's spare-capacity estimate tell us which output backed up?
- No. It pools the core links. To diagnose a slow request, find the output that carried it and check what happened there.

#### Steps

- Start the seeded simulation with packets split across four outputs. Queues stay empty and nothing drops.
- Rerun the same arrivals with every packet assigned to output A. A's buffer fills and drops packets while B, C, and D idle.

#### Reading

[{"type": "text", "text": "Synthetic seeded packet simulation (seed 2010, 200 simulated ms): four outputs each serve 10 packets per ms with a 40-packet buffer. Arrivals average 12 packets per ms, 30% of the pooled 40 packets/ms capacity, and the same arrival sequence is used for both assignments. Split round-robin across the outputs, all 2,464 offered packets are carried and none drop. Assigned entirely to output A, 2,000 are carried, 434 are dropped and 30 remain queued, while B, C and D are idle. Separately, PRV2 in Figure 16 shows modeled aggregate server demand at approximately 25% of installed versus 7% of ideal-full bisection capacity. That model pools core capacity, its time statistic is unspecified, and the bars are not measured individual link loads."}]

#### Visualization

slide-type: data
analytical-intent: flow
narrative-pattern: reveal
techniques: flow-diagram, custom:live-simulation
composition: single
animation: staged-transition

#### Bibliography

- ref: benson2010
  role: supporting
  claim: PRV2 has the largest plotted modeled aggregate server demand ratios, at approximately 25% of installed versus 7% of ideal-full bisection capacity.
  locator: section 7.1, Figure 16
  note: PDF p. 12. Approximate graph readings, not measurements of particular outputs. The model treats core capacity as pooled and all server traffic as leaving its rack; the time statistic is unspecified.
  display: footer

#### Evidence

docs: references/benson2010.json

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: ad2f556329c7
rubric: 3
ranked: 2026-12-27
why: Holding pooled badge and arrivals constant isolates assignment; live fan-out and local drops explain the point; diagram familiar (conservative whole reading of two; other 97).
fix: Make the defining motion the dominant focal visual and trim competing readouts.
