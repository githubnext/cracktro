### Change the device. Keep the role. {#discover}

#### Summary

The thermostat asks for ambient, not a particular thermometer. JDOM binds that role to an advertised temperature service. Swap sensors in the four-module graph: reports change source, while button events and lamp writes retain their routes.

#### Keywords

discovery, advertisements, JDOM, role binding, ambient, device ID, service index, hot swap, message routing

#### Captions

- If both thermometers advertise temperature at index one, how does the thermostat tell them apart?
- Index one only makes sense on a particular device. Follow the amber line: the device ID changes, but the app still asks for ambient.
- Could the replacement be measuring soil instead of air?
- Yes. The service tells us how to read a temperature, not where the sensor sits. We still have to choose the right one.
- Does replacing that sensor change where a lamp write goes?
- Try it in the route map. The lamp still answers to indicator. Those role names live in the app, not in the packets.

#### Reading

[
  {"type":"text","text":"A 64-bit device identifier, a service index and a service class answer different questions: which device, which instance on that device, and which interface. The application role is a separate local name."},
  {"type":"text","text":"Show message routes and connect all four virtual modules. Read a temperature report via ambient, press the button for an event via trigger, or write to the lamp via indicator. Swap and read again. The highlighted route shows the latest matching packet, not a series of hops or an automatic control loop."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:live-simulation
composition: juxtaposed
animation: morph

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 35821bf7000f
rubric: 3
ranked: 2026-12-31
why: The separate example and empty bench compete, but the live diagram shows exactly which report arrow rebinds while the event and write paths persist. The address and index are printed with the route.
fix: Flow diagram: Swap thermometers without renaming ambient. Show the changing ID directly beside the active arrow.
