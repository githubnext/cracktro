# 1992 paper: archival evidence and refresh

The deck cites [Chandrakasan, Sheng, and Brodersen (1992)](https://doi.org/10.1109/4.126534).
The [source snapshot](https://www.ece.ucdavis.edu/~bbaas/281/papers/ChandrakasanLowPower.pdf)
has SHA-256 `87d5e4361c425b111b656d991cf36c4a482d2cd13df102b938f992e761fc92ff`.
The 12-page scan begins at printed page 473. The figures, photos, and prose in the
scan are not bundled. All deck artwork is original.

| Evidence | Locator | Classification and scope |
|---|---|---|
| An oscillator and a ripple-carry adder follow an approximately quadratic supply-voltage relationship | p. 477, Fig. 2 | Measured trend in **normalized power–delay product**, not absolute power; no plot coordinates transcribed. |
| Multiple circuits slow down as the supply drops | p. 477, Fig. 3 and Table I | Historical 2 µm circuit comparisons; the explicitly labeled adder SPICE trace is simulated. Fig. 4 also mixes measurements and simulation. |
| A local change of logic style may change switched capacitance and activity | pp. 474–479, Figs. 1, 5, 6 | Device counts describe the depicted circuits, not power. The Fig. 6 adder result is simulation from extracted layouts. |
| The simple 8-bit adder–comparator example uses about 25 ns at 5 V; lowering to 2.9 V is associated with doubled delay | pp. 479–480, §IV-E and Fig. 3 | Timing assumption and approximation in the paper's architecture study; not a new delay measurement. |
| Pipeline and duplication trade silicon area for timing headroom | pp. 480–481, Figs. 7–9 and Table II | Layout-derived areas and switching-power calculations at equal throughput; not raw chip power measurements. |
| As voltage falls further, power can turn back up or feedback can block the design | pp. 481–483, Fig. 10 and Table III | Layout-derived and modeled cases, normalized to 5 V; noise margins and other constraints can rule out a calculated optimum. |
| The voltage slider gives 25% of baseline energy at 2.5 V | p. 474, Eq. 2 | Constructed example: same effective capacitance, full swing, switching energy only. Not a reproduction of Fig. 2. |

## Table II: numbers used in the deck

Area and power are multiples of the simple reference design. Area is not a
substitute for switched capacitance.

| Design | Supply (V) | Area (×) | Power (×) |
|---|---:|---:|---:|
| Simple | 5.0 | 1 | 1 |
| Pipeline | 2.9 | 1.3 | 0.39 |
| Parallel | 2.9 | 3.4 | 0.36 |
| Parallel and pipeline | 2.0 | 3.7 | 0.20 |

## Refresh plan

Keep the 1992 edition pinned. If the mirror changes, compare its digest and
printed pages with the registered DOI before accepting replacements. Verify
the Fig. 2 measurement label, Table II's four rows and the three architecture
cases at 1.5 V and 1.4 V in Table III directly in the page renders. Do not infer
coordinates from the unreadable portions of the scan, convert normalized data
to watts, or apply the historical minimum to another process. Update the
slide, notes, and bibliography together if the evidence changes.
