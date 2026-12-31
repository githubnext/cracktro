### Find the byte that answers. {#packets}

#### Summary

Inspect decoded advertisements, commands, register read/write traffic, reports, events and CRC-ACKs from the shared bench.

#### Keywords

frame, payload, register, report, event, packet trace

#### Captions

- A read asks for a register value; the report supplies it.
- Press or release the virtual button to capture unsolicited events.

#### Reading

[
  {"type":"text","text":"The trace serializes each logical packet as a standalone frame for inspection. Physical frames may pack multiple packets. The frame header carries the CRC, size, flags and device identifier. The service header carries payload size, service index and the request or report code. A Get often has no payload; its report does."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation
composition: panels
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
