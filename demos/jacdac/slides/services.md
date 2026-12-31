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
