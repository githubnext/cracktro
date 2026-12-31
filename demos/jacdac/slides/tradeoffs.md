### Jacdac spends wire time on discovery. {#tradeoffs}

#### Summary

Jacdac advertises services on the same wire as sensor reports. Test how much of one second those packets need, then compare Jacdac, I²C, SPI and direct wiring on throughput, latency, RAM, cost, reliability and composability.

#### Keywords

wire budget, bus load, advertisements, reports, discovery, throughput, latency, RAM, cost, reliability, composability, I2C, SPI, direct wiring

#### Captions

- Why do the sensors need more than the 21.2% we counted for reports?
- Each device also advertises its services twice a second. Ten devices add 20 advertisements, or 0.928% of the wire. Together that rounds to 22.1%.
- What happens if I turn up the report rate?
- Try 32 devices at 200 reports per second. The stripes show demand beyond one second of wire time, not traffic that got through.

#### Reading

[
  {"type":"text","text":"PLDI 2024 (section 5.4) reports typical Jacdac latency under 500 microseconds and compares 100/400 kHz I²C and SPI up to 50 MHz or more. The NXP I²C specification defines clock modes, not device-level latency."},
  {"type":"text","text":"The load model uses 384 microseconds plus 10 per payload byte, two minimum advertisements per device per second, and one report per sample. It excludes retries, collisions, batching and read requests. More offered load than capacity is not achievable goodput."},
  {"type":"text","text":"At the starting settings, 10 devices each send 50 reports with four payload bytes. The 500 reports need 424 µs each, or 212 ms total. Twenty advertisements at 464 µs add 9.28 ms. That makes 221.28 ms of one second, or 22.128%, displayed as 22.1%."},
  {"type":"text","text":"Jacdac uses a frame CRC and optional ACKs, not a guaranteed packet loss rate. Devices have 64-bit identifiers and advertise service classes for role binding. Base I²C (UM10204) provides a per-byte ACK/NACK bit, not a CRC, and specifies 7- and 10-bit addressing; fixed addresses can clash. Base SPI has no standard acknowledgement or discovery; each target usually needs its own select line."},
  {"type":"text","text":"The authors report around 3 kB runtime RAM for a C99 STM32 example versus tens of bytes on the PADAUK implementation, with different feature sets."}
]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison, intervention
narrative-pattern: accumulation, overview-to-detail
techniques: stacked-bar, big-number, custom:live-simulation, table
composition: sequential
animation: outcome-loop

#### Rank

total: 40.9
scores: thesis 2, arc 2, focus 0, encoding 1, evidence 1, voice 2, memorability 0
fingerprint: e322800f6bc0
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: The table overwhelms the gauge; the calculated 22.1% is valid but the 0.928 percentage points for advertisements are invisible.
fix: Part-to-whole strip: Discovery costs wire time. Show the split and preserve the table as reference.
