### Discovery takes a slice of every second. {#tradeoffs}

#### Notes

illustrative

#### Summary

Pause sensor reports to isolate Jacdac’s recurring service advertisements. Count each device’s pair of packets, then resume reporting and test what fits on one wire. Compare Jacdac, I²C, SPI and direct wiring on throughput, latency, RAM, cost, reliability and composability.

#### Keywords

wire budget, bus load, advertisements, pause reports, discovery overhead, payload bytes, throughput, latency, RAM, cost, reliability, composability, I2C, SPI, direct wiring

#### Captions

- If I pause every sensor report, do I get the whole wire back?
- Not quite. Count the gold packets. Each module still advertises its services twice a second. That’s how the host can discover it.
- So those ten pairs are all inside that tiny slice?
- Yes. In this example, twenty minimum advertisements take 9.28 milliseconds every second. Resume reports and watch them share the same budget.
- What if I ask for more than fits?
- Try 32 devices at 200 reports per second. The diagonal stripes show excess demand, not traffic that got through.

#### Reading

[
  {"type":"text","text":"PLDI 2024 (section 5.4) reports typical Jacdac latency under 500 microseconds and compares 100/400 kHz I²C and SPI up to 50 MHz or more. The NXP I²C specification defines clock modes, not device-level latency."},
  {"type":"text","text":"The synthetic scenario uses the published average of 384 microseconds plus 10 per payload byte, two minimum advertisements per device per second, and one report per sample. Each advertisement mark has eight stripes for its eight payload bytes. The pairs group packets by device, not send time. The estimate excludes retries, collisions, batching and read requests. More offered load than capacity is not achievable goodput."},
  {"type":"text","text":"At the starting settings, 10 devices each send 50 reports with four payload bytes. The 500 reports need 424 µs each, or 212 ms total. Twenty advertisements at 464 µs add 9.28 ms. That makes 221.28 ms of one second, or 22.128%, displayed as 22.1%."},
  {"type":"text","text":"Jacdac uses a frame CRC and optional ACKs, not a guaranteed packet loss rate. Devices have 64-bit identifiers and advertise service classes for role binding. Base I²C (UM10204) provides a per-byte ACK/NACK bit, not a CRC, and specifies 7- and 10-bit addressing; fixed addresses can clash. Base SPI has no standard acknowledgement or discovery; each target usually needs its own select line."},
  {"type":"text","text":"The authors report around 3 kB runtime RAM for a C99 STM32 example versus tens of bytes on the PADAUK implementation, with different feature sets."}
]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison, intervention
narrative-pattern: accumulation, overview-to-detail
techniques: unit-chart, stacked-bar, custom:live-simulation, table
composition: nested
animation: semantic-zoom

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: e1c34adc21d5
rubric: 3
ranked: 2026-12-31
why: The magnified gold slice contains ten pairs of advertisements with explicit grouping and assumptions. Four readouts compete for attention.
fix: Semantic zoom: Pause the reports. Discovery still uses the wire. Introduce the report sliders after the discovery slice.
