# Odyssey paper evidence

**Snapshot:** 1997 SOSP paper, [CMU copy](https://www.cs.cmu.edu/~coda/docdir/s16.pdf), reviewed 2026-12-22. SHA-256: `1cc7f6d32a53109a5ccbdab9d04cd8858b136e9bf38cd6fd6b2fdf7279063f5d`. Page numbers are one-based PDF positions.

The [CMU Odyssey project bibliography](https://www.cs.cmu.edu/~coda/docs-ody.html) links the pinned edition and related papers. No matching prototype source revision or raw trial dataset was verified. The deck reproduces neither paper artwork nor original prose.

| Slides | Provenance | Locator |
|---|---|---|
| Radio shadow | Hypothetical walk; 120 and 40 KB/s are the experimental settings, not measured street speeds | §§2.1, 6.1.3, PDF pp. 1, 6 |
| Shared signal, three choices | Reported design; original schematic explanations | §§3–5, Figures 1–6, PDF pp. 3–5 |
| Agility | Synthetic waveforms as inputs and authors' reported estimator observations; deck graphics are schematic | §§6.1–6.2.1, Figures 7–9, PDF pp. 6–8 |
| Solo trials | Reported performance and application-specific fidelity under single-application workloads | §6.2.2, Figures 10–12, PDF pp. 8–9 |
| Contention | Synthetic 15-minute input trace; reported measurements from concurrent runs under that trace | §6.2.3, Figures 13–14, PDF pp. 9–10 |
| Takeaway | Hypothetical transfer question; not an Odyssey experiment | Design principle from §§2–4 |

## Verify the measured snapshot

Download the linked PDF and compare its SHA-256 with the pin above. Read Figures 10–14 against §§6.1.3 and 6.2.2–6.2.3. Recheck the values against printed cells, not bar heights. If the file changes, verify the edition and update the pin and slide citations together. These are archival measurements, not live metrics.

### Solo trials

The four solo inputs are 60 seconds long. Steps change bandwidth halfway through and hold the new value; impulses switch for two seconds in the middle. Neither is a field observation. Figure 10 counts dropped frames out of 600 per video trial. Figure 11 measures seconds to fetch and display the test image, against a 0.4-second goal (twice the 0.20-second Ethernet mean). Figure 12 measures seconds per recognition, not recognition accuracy.

| Input | Odyssey video drops / fixed JPEG(99) drops | Odyssey web mean seconds (SD) | Odyssey speech / always-hybrid mean seconds |
|---|---:|---:|---:|
| Step up | 7 / 169 | 0.35 (0.05) | 0.80 / 0.80 |
| Step down | 25 / 169 | 0.35 (0.03) | 0.80 / 0.80 |
| Impulse up | 23 / 325 | 0.42 (0.06) | 0.85 / 0.85 |
| Impulse down | 14 / 12 | 0.36 (0.02) | 0.76 / 0.76 |

Figure 11 describes the adaptive web strategy as meeting the goal within experimental error, not as having all four means below 0.4 seconds. The means for Figure 10's Impulse-Down video comparison differ by only two frames; the corresponding standard deviations are 6.5 (Odyssey) and 5.7 (fixed JPEG(99)).

### Concurrent trials

Read Figure 13 from left to right: starting at 120 KB/s, alternate between 120 and 40 KB/s at the ends of segments lasting 3, 1, 1, 1, 1, 1, 1, 4, and 2 minutes. This is the **programmed input** to trace modulation; it is not measured throughput. Figure 14 reports observations collected while playing this trace.

Figure 14 reports the mean and standard deviation (in parentheses) of five trials:

| Policy | Video drops | Video fidelity | Web seconds | Web fidelity | Speech seconds |
|---|---:|---:|---:|---:|---:|
| Odyssey | 1018 (48.6) | 0.25 (0.00) | 0.54 (0.02) | 0.47 (0.01) | 1.00 (0.01) |
| Laissez-faire | 2249 (80.2) | 0.39 (0.01) | 0.95 (0.03) | 0.93 (0.01) | 1.21 (0.01) |
| Blind optimism | 5320 (23.3) | 0.80 (0.00) | 1.20 (0.00) | 1.00 (0.00) | 1.26 (0.02) |

Dividing each baseline's drops by Odyssey's gives 2.21 and 5.23. This is a ratio of dropped-frame counts, not a fivefold throughput increase. Video and web have separately defined fidelity scores; those numbers cannot be compared directly. Odyssey's mean web time under contention remained above the 0.4-second solo target. The experiment used 1997 hardware, a NetBSD prototype, a wired LAN with trace modulation, and three particular workload implementations. No raw trial data or code was used to reproduce the experiment.
