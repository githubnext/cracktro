### One wire means waiting your turn. {#wire}

#### Summary

Devices listen and wait before sending a frame. Random spacing reduces collisions but cannot rule them out. A requested CRC-ACK confirms receipt; the temperature arrives in a separate report.

#### Keywords

single-wire serial, UART, arbitration, CRC-ACK, acknowledgement, backoff, collision, report

#### Captions

- We just sent a question with no payload. Why did it take so long?
- First the sender listens. If everyone jumped in the instant the wire went quiet, they could all talk over each other.
- And after the wait, we're still sending sixteen bytes of headers. What if I ask for an acknowledgement too?
- Look for two messages. The CRC-ACK identifies the frame that arrived. If the report goes missing, the thermostat still has no new temperature.

#### Steps

- A low start pulse signals a new frame.
- A gap separates the pulse from the first byte.
- At ten microseconds per byte, the sixteen header bytes take about 160 microseconds.
- The stop pulse ends the read frame. Any reply needs another turn.

#### Reading

[
  {"type":"text","text":"The PLDI evaluation (sections 4.4 and 5.4.1) describes approximate wire timings. The browser trace measures JDOM timestamps, not the physical bus. A CRC-ACK identifies the received frame by its CRC; it does not certify actuation."}
]

#### Visualization

slide-type: diagram
techniques: timeline, custom:live-simulation
composition: juxtaposed
animation: playhead

#### Rank

total: 56.1
scores: thesis 2, arc 2, focus 1, encoding 1, evidence 2, voice 3, memorability 1
fingerprint: beb89f89b40b
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: Static highlight swaps along the waveform do not show turn-taking or the separate report; two panels compete.
fix: Animated timeline: Devices wait for one wire. Sweep a playhead across the exchange.
