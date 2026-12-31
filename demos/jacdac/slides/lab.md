### The address changes. The role survives. {#lab}

#### Summary

Connect two virtual thermometers, pull the bound device and compare the addresses under one ambient role. Test the limit by removing both in the full bench.

#### Keywords

electronics laboratory, experiments, substitution, traces

#### Captions

- If I pull the thermometer that answered, will my program have to know its replacement's address?
- Watch the solid cable switch sockets. JDOM finds another advertised Temperature service for the same ambient role.
- What if I pull both?
- The role still has a name, but nobody can answer. Open the bench, try a read, and compare that silence with a working sensor's report.

#### Reading

[
  {"type":"text","text":"Try swapping under a burst of reads, finding a button event with the packet filter, or removing both thermometers. A role lets the host adapt to replacement, not invent missing hardware. An ACK confirms receipt, not application success. Return to the load experiment and estimate whether a higher report rate would fit."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:role-switch
composition: single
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
