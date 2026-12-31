### Spend wire time where it matters. {#tradeoffs}

#### Summary

Compare offered Jacdac load with capacity, not just nominal signalling rates. Choose I²C, SPI or a service bus for the right job.

#### Keywords

bus load, throughput, latency, I2C, SPI, cost

#### Captions

- One megabaud is not one megabit of application data per second.
- Raise the rate or payload enough to exceed the average wire budget.

#### Reading

[
  {"type":"text","text":"PLDI 2024 (section 5.4) reports typical Jacdac latency under 500 microseconds and compares 100/400 kHz I²C and SPI up to 50 MHz or more. The NXP I²C specification defines clock modes, not device-level latency."},
  {"type":"text","text":"The load model uses 384 microseconds plus 10 per payload byte, two minimum advertisements per device per second, and one report per sample. It excludes retries, collisions, batching and read requests. More offered load than capacity is not achievable goodput."},
  {"type":"text","text":"The authors report around 3 kB runtime RAM for a C99 STM32 example versus tens of bytes on the PADAUK implementation, with different feature sets."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:wire-load-meter
composition: juxtaposed
animation: outcome-loop
