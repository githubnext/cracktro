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
