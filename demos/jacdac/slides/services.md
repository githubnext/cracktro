### Change the board. Keep the read. {#services}

#### Summary

KittenBot’s Env Sensor and Kitronik’s Air Quality Board both offer the Temperature service. The host can read the same register from either one and interpret the answer in degrees Celsius.

#### Keywords

service contract, Jacdac device catalog, Temperature register, client, module, KittenBot, Kitronik

#### Captions

- If I replace the Env Sensor with an Air Quality Board, do I need to teach my app about a new sensor?
- Both boards advertise the Temperature service. Each handles its own hardware, so the app can ask either one for the same register.
- What stays the same if the new sensor gives me a different number?
- The question and the unit, not the measurement. And the host still needs to find the new board before it can ask.

#### Steps

- The host requests the temperature register.
- In this example the service samples its local sensor.
- The sensor supplies a value to the module.
- The host receives a temperature in degrees Celsius from either implementation.

#### Reading

[
  {"type":"text","text":"The official catalog lists both boards for the Temperature service. A client sends the same kind of register request to the newly bound address. The module may return a cached sample rather than triggering its sensor for each read."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: juxtaposed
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
