### The address changes. The role survives. {#lab}

#### Summary

Watch a synthetic handoff, then connect two virtual thermometers and pull the bound device. Compare the addresses under one ambient role. Test the limit by removing both in the full bench.

#### Keywords

electronics laboratory, experiments, substitution, traces

#### Captions

- If I pull the thermometer that answered, will my program have to know its replacement's address?
- In the example, A disappears and the solid cable switches to B. Now connect both on the bench. Unplug the one that answers and watch JDOM find another Temperature service for ambient.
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

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: a402d1ae64eb
rubric: 3
ranked: 2026-12-31
why: The broken A lead and solid B lead show two distinct addresses serving one fixed role, not one device changing ID. Pulling both tests the limit of substitution.
fix: Flow diagram: Swap sensors without changing the app. Trace a reading back from B before removing both.
