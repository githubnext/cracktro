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
