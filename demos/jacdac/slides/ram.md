### Queue an intention, not a packet. {#ram}

#### Summary

On the PADAUK implementation, response bits and a shared buffer replace queues of prebuilt packets.

#### Keywords

PADAUK, RAM, buffer, bit-banging, stack, firmware

#### Captions

- Two reads of the same kind can set one pending bit.
- When transmission begins, the firmware constructs a response in the same buffer used for reception.

#### Reading

[
  {"type":"text","text":"The PADAUK firmware spans chips including the 64-byte PMS150C, 88-byte PMS130 and 96-byte PMS171B/PMS131. The PLDI paper (section 5.3.2) reports a 24-byte shared packet buffer, 6-byte stack and two bytes for one pending ACK."},
  {"type":"text","text":"The teaching model uses an example flag byte, not a firmware map or instruction-level emulator. Actual response ordering depends on the firmware build."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:byte-grid
composition: panels
animation: outcome-loop
