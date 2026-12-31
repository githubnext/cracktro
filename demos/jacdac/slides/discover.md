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

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 6659b4827810
rubric: 3
ranked: 2026-12-31
why: The forked lead shows reassignment under a fixed role; an empty live bench competes with the worked example.
fix: Flow diagram: Swap sensors without renaming ambient. Show the live handoff alone once started.
