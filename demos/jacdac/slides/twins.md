### A twin copies the interface, not the physics. {#twins}

#### Summary

Read two virtual endpoints through the same role without changing the client. The optional official WebUSB transport can put a compatible physical endpoint on the same bench.

#### Keywords

digital twins, WebUSB, bridge, interoperability

#### Captions

- If both return degrees Celsius, can I test my entire circuit without hardware?
- You can test what the client does with a reading. Measuring response time or battery life takes the real circuit.
- So if I swap the simulated sensor for a real one, what needs to change?
- Free the role by unplugging the virtual sensors. The replacement advertises its own address; the client still asks for temperature.

#### Reading

[
  {"type":"text","text":"To see substitutability without hardware, set two virtual thermometers to different temperatures. Read, swap the bound device, then read again without changing the client. The virtual exercise shows the shared service interface; it does not test USB or model electrical behavior. For that hardware path use a compatible bridge and a secure WebUSB-capable browser. The browser asks for permission."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:mirrored-probes
composition: juxtaposed
animation: outcome-loop

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: dabf64b3ce4a
rubric: 3
ranked: 2026-12-31
why: The dashed and solid probes show a shared interface, but the two controls both act on virtual devices.
fix: Juxtaposition: Swap the source without changing the read. Focus on the common readout and separate USB setup.
