### Two reads. One pending bit. {#ram}

#### Summary

Two temperature reads before a reply set the same pending bit on PADAUK. After reserving the wire, the chip builds the reply in the 24-byte buffer it just used to receive.

#### Keywords

PADAUK, RAM, shared buffer, RX, TX, pending bit, UART, bit-banging, stack, firmware

#### Captions

- What if I ask for the temperature twice before this tiny chip can reply?
- Both reads set the same bit. Queue temperature twice: the request count reaches two, but the temperature flag stays at one.
- Where does the reply fit in just 64 bytes?
- Step the firmware. It reserves the wire and turns the same 24 bytes from a receive buffer into a transmit buffer.

#### Reading

[
  {"type":"text","text":"The PADAUK firmware spans chips including the 64-byte PMS150C, 88-byte PMS130 and 96-byte PMS171B/PMS131. The PLDI paper (section 5.3.2) reports a 24-byte shared packet buffer, 6-byte stack and two bytes for one pending ACK."},
  {"type":"text","text":"The teaching model uses an example flag byte, not a firmware map or instruction-level emulator. Actual response ordering depends on the firmware build. Remaining RAM includes service state, timers and flags."},
  {"type":"text","text":"A timer detects activity. At 8 MHz and 1 Mbaud, firmware has eight clock periods to handle each UART bit in software. The example byte 0x04 occupies 10 µs including start and stop bits."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:live-simulation, custom:byte-grid
composition: sequential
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
