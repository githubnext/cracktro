### Can you keep the role alive? {#lab}

#### Summary

Use the bench to explain what discovery, substitution and acknowledgement do and do not guarantee.

#### Keywords

electronics laboratory, experiments, substitution, traces

#### Captions

- Make a thermometer and lamp work together, then swap thermometers.
- Compare the unchanged role and service class with the changed address. Find the ACK and the report separately.

#### Reading

[
  {"type":"text","text":"Try swapping under a burst of reads, finding a button event with the packet filter, or removing both thermometers. A role lets the host adapt to replacement, not invent missing hardware. An ACK confirms receipt, not application success. Return to the load experiment and estimate whether a higher report rate would fit."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation
composition: dashboard
animation: outcome-loop

#### Rank

total: 56.1
scores: thesis 2, arc 2, focus 1, encoding 1, evidence 2, voice 3, memorability 1
fingerprint: d8c232be60c5
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: Many equally prominent buttons, empty decoder and unexplained host totals deny the finale a visible payoff.
fix: Guided interaction: Change the sensor, keep the role. Pair old and new addresses under one fixed role.
