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

total: 50
scores: thesis 2, arc 1, focus 1, encoding 1, evidence 2, voice 3, memorability 1
fingerprint: c4c134f2282f
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: A blank decoder and crowded dashboard leave the answer byte absent; header sizes are sourced but traffic totals are unexplained.
fix: Cutaway: The report carries the temperature. Enlarge a genuine report payload and pair it with a read.
