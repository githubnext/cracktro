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

total: 66.7
scores: thesis 3, arc 2, focus 1, encoding 1, evidence 3, voice 3, memorability 1
fingerprint: 4d238a0cb57d
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: A generic disconnected bench and competing setup instructions hide substitution, though the limits are clear.
fix: Before and after: One client reads either sensor. Contrast two readings along one fixed path.
