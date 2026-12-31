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
  {"type":"text","text":"Reliability and composability come from the specifications: Jacdac frames carry a CRC, ACKs are optional, typical packet loss is well under 1%, and 64-bit device identifiers advertise services so roles rebind on hot-plug. UM10204 I²C acknowledges each byte without a CRC and uses 7-bit target addresses that are often fixed per part. SPI has no single specification, acknowledgement or discovery; each target usually needs its own select line."},
  {"type":"text","text":"The authors report around 3 kB runtime RAM for a C99 STM32 example versus tens of bytes on the PADAUK implementation, with different feature sets."}
]

#### Visualization

slide-type: diagram
techniques: table, custom:live-simulation, custom:wire-load-meter
composition: juxtaposed
animation: outcome-loop
