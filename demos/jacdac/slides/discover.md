### Change the device. Keep the role. {#discover}

#### Summary

The thermostat asks for ambient, not a particular thermometer. JDOM matches that local role to an advertised temperature service. When a replacement takes over, the device ID changes but the role stays put.

#### Keywords

discovery, advertisements, JDOM, role binding, ambient, device ID, service index, hot swap

#### Captions

- If both thermometers advertise temperature at index one, how does the thermostat tell them apart?
- Index one only makes sense on a particular device. Follow the amber line: the device ID changes, but the app still asks for ambient.
- Could the replacement be measuring soil instead of air?
- Yes. The service tells us how to read a temperature, not where the sensor sits. We still have to choose the right one.

#### Reading

[
  {"type":"text","text":"A 64-bit device identifier, a service index and a service class answer different questions: which device, which instance on that device, and which interface. The application role is a separate local name."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:live-simulation
composition: juxtaposed
animation: morph

#### Rank

total: 65.2
scores: thesis 3, arc 2, focus 2, encoding 1, evidence 3, voice 1, memorability 1
fingerprint: 333690cc9766
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: The heading is focused and there are only two plug choices, but the generic empty bus never shows a binding; captions echo instructions.
fix: Object constancy: Change the address, keep ambient. Show the binding move between two distinct IDs.
