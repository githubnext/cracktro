### Four bytes answer the temperature read. {#packets}

#### Summary

The read and report share a temperature register code, but only the report carries a four-byte value. Decode the example or inspect the latest temperature report on the shared JDOM bench.

#### Keywords

frame, payload, register, report, packet trace, temperature, fixed point, little-endian

#### Captions

- Those bytes don't look much like a temperature. How would a different app know where the decimal point goes?
- The service definition tells both sides to put the least significant byte first and reserve ten bits for fractions. Divide the signed integer by 1024.
- So if I turn the temperature up, should the read change?
- Try it. Plug a thermometer and read it twice at different settings. The question stays the same. Compare the two report payloads in the trace.

#### Reading

[
  {"type":"text","text":"The trace serializes each logical packet as a standalone frame for inspection. Physical frames may pack multiple packets. The frame header carries the CRC, size, flags and device identifier. The service header carries payload size, service index and the request or report code. A Get often has no payload; its report does."}
]

#### Visualization

slide-type: diagram
techniques: custom:packet-cutaway, custom:live-simulation
composition: juxtaposed
animation: outcome-loop

#### Rank

total: 81.8
scores: thesis 3, arc 3, focus 1, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: e763b386cc15
rubric: 3
ranked: 2026-12-31
why: The bright bytes contrast with an empty payload, but unrelated controls and an unexplained jump from 5A to 23040 divert attention.
fix: Cutaway: Only the report carries the temperature. Expand the second byte into 90 times 256.
