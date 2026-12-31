# Jacdac wire budget

Source: Ball, de Halleux, Devine, Hodges and Moskal,
[Jacdac: Service-Based Prototyping of Embedded Systems](https://doi.org/10.1145/3656405),
PLDI 2024, sections 5.3.2 and 5.4.1–2. The earlier
[MSR-TR-2023-4](https://www.microsoft.com/en-us/research/publication/jacdac-service-based-prototyping-of-embedded-systems/)
describes the architecture. The published evaluation is a fixed snapshot;
this is not telemetry from JDOM.

| Published quantity | Value | How the deck uses it |
|---|---:|---|
| Single Wire Serial signalling | 1 Mbaud, 10 bits per byte | About 10 µs per byte |
| Mean allowance for a single-packet transmission | 384 µs plus 10 µs per payload byte | Report-time estimate |
| Minimum advertisement | 464 µs every 500 ms | 928 µs per device per second |
| Typical sender-to-receiver latency | Under 500 µs | Context, not a hard real-time bound |
| Example PADAUK shared packet buffer and stack | 24 B and 6 B | Memory view |

Derived check: with ten devices at 50 reports/s and four payload bytes,
the offered load is `(10 × 2 × 464 + 10 × 50 × 424) / 10,000 = 22.128%`.
The model adds offered work, not actual utilization under saturation.
It omits read requests, retransmission, batching and electrical errors.

The [historical firmware README](https://github.com/microsoft/jacdac-padauk#requirements)
lists RAM and indicative component prices, not current costs: PMS150C 64 B
($0.03), PMS130 88 B, and PMS171B/PMS131 96 B ($0.06/$0.08). The 2024 paper
reports different power profiles for the STM32G0 and PADAUK implementations;
neither memory nor unit price alone measures system cost or reliability.

## Bus comparison table

The trade-offs slide compares four options. Each cell cites a published
figure or a specification property, never a benchmark run by this deck.

| Row | Jacdac | I²C | SPI | Direct wiring |
|---|---|---|---|---|
| Throughput | 1 Mbaud; 384 µs + 10 µs/B (PLDI §5.4.1) | 100 k, 400 k, 1 M, 3.4 Mbit/s modes (UM10204) | 50 MHz or more on some parts (PLDI §5.4); no single specification | Host pin rate |
| Latency | Typically under 500 µs (PLDI §5.4.1) | Controller-initiated transfers (UM10204) | Controller-clocked transfers | Host polling |
| RAM | 64–96 B PADAUK; about 3 kB C99 STM32 (README, PLDI §5.3.2) | Device-specific; may be fixed-function | Device-specific; may be fixed-function | No module RAM needed for bare sensors/actuators |
| Cost | Extra MCU per module, $0.03–0.08 historical PADAUK chip prices | Two shared lines plus pull-ups (UM10204) | Clock, two data lines, a select per target | Host pins per signal |
| Reliability | Frame CRC, optional ACK ([protocol](https://jacdac.github.io/jacdac-docs/reference/protocol/)); no loss guarantee | ACK/NACK bit per byte; no base CRC (UM10204) | No base ACK or CRC | Electrical only |
| Composability | 64-bit device IDs, advertised services, role binding ([protocol](https://jacdac.github.io/jacdac-docs/reference/protocol/)) | Usually 7-bit; 10-bit also defined. Fixed addresses can clash (UM10204; PLDI §5.4) | No discovery | Firmware tied to wiring |

The paper describes typical packet loss as well under 1% in its discussion of
event repeats. This is not a protocol guarantee or a controlled comparison with
the other buses.

Refresh the cells if the protocol page, UM10204 revision or PADAUK README changes.
