### The wire has one speaker at a time. {#wire}

#### Summary

Single-wire serial uses line availability, spacing and framing. An ACK is not the answer to a read.

#### Keywords

single-wire serial, UART, arbitration, acknowledgement, backoff

#### Captions

- Even an empty read spends time just getting permission to speak and framing its bytes.
- If all you see is an acknowledgement, you still don't know the temperature.

#### Steps

- Start pulse.
- Gap before UART data.
- Transmit bytes.
- Stop pulse.

#### Reading

[
  {"type":"text","text":"The PLDI evaluation (sections 4.4 and 5.4.1) describes approximate wire timings. The browser trace measures JDOM timestamps, not the physical bus. A CRC-ACK identifies the received frame by its CRC; it does not certify actuation."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, illustration
composition: juxtaposed
animation: playhead
