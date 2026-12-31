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

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 105eea25fd2a
rubric: 3
ranked: 2026-12-31
why: The playhead makes the idle interval visible but leaves the sender of the response off the timeline.
fix: Timeline: The reply needs its own turn. Place the thermometer's wait after the host's read.
