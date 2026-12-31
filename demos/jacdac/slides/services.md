### Program the service, not the board. {#services}

#### Summary

The host addresses a service contract. The module handles its own hardware and reports a typed value.

#### Keywords

service contracts, device catalog, ADC, client, server

#### Captions

- A register read goes to the service, not directly to the ADC.
- Multiple catalog devices can advertise the same temperature service.

#### Steps

- Send the read from the host.
- Follow the service to its sensor.
- Return the sensor value to the service.
- Report the temperature to the host.

#### Reading

[
  {"type":"text","text":"The Jacdac service-based prototyping paper describes the client/server split. A service may use a cached sample rather than triggering its sensor on every read."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: sequential
animation: progressive-reveal

#### Rank

total: 79
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: 3be17036c4b8
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: A clear sequence, but all three lifelines read as services and substitution is relegated to bullets.
fix: Flow: Keep the read, change the board. Frame two interchangeable endpoints behind the same interface.
