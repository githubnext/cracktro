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

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 73b1bb29c3f3
rubric: 3
ranked: 2026-12-31
why: Two reads visibly converge into one flag before the shared buffer; the live zero is separately labeled but the illustrative allocation could be clearer.
fix: Flow diagram: Two reads set one flag. Show the same bytes changing use as the firmware steps.
