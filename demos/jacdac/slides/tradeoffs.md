### Spend wire time where it matters. {#tradeoffs}

#### Summary

Compare Jacdac, I²C, SPI and direct wiring on throughput, latency, RAM, cost, reliability and composability, then test offered Jacdac load against capacity.

#### Keywords

bus load, throughput, latency, RAM, cost, reliability, composability, I2C, SPI, direct wiring

#### Captions

- No bus wins every row: Jacdac spends wire time and a module MCU to buy discovery and hot-plug.
- One megabaud is not one megabit of application data per second.
- Raise the rate or payload enough to exceed the average wire budget.

#### Reading

[
  {"type":"text","text":"PLDI 2024 (section 5.4) reports typical Jacdac latency under 500 microseconds and compares 100/400 kHz I²C and SPI up to 50 MHz or more. The NXP I²C specification defines clock modes, not device-level latency."},
  {"type":"text","text":"The load model uses 384 microseconds plus 10 per payload byte, two minimum advertisements per device per second, and one report per sample. It excludes retries, collisions, batching and read requests. More offered load than capacity is not achievable goodput."},
  {"type":"text","text":"Jacdac uses a frame CRC and optional ACKs, not a guaranteed packet loss rate. Devices have 64-bit identifiers and advertise service classes for role binding. Base I²C (UM10204) provides a per-byte ACK/NACK bit, not a CRC, and specifies 7- and 10-bit addressing; fixed addresses can clash. Base SPI has no standard acknowledgement or discovery; each target usually needs its own select line."},
  {"type":"text","text":"The authors report around 3 kB runtime RAM for a C99 STM32 example versus tens of bytes on the PADAUK implementation, with different feature sets."}
]

#### Visualization

slide-type: diagram
techniques: table, custom:live-simulation, custom:wire-load-meter
composition: juxtaposed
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
