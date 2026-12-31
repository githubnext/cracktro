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

#### Rank

total: 69.7
scores: thesis 3, arc 2, focus 1, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: 3a08887d924f
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: The memory grid shows scarcity but idle flags obscure the one-bit trick behind a competing UART lesson.
fix: Zoomed callout: Two requests need one pending bit. Converge requests into a flag then reuse the buffer.
