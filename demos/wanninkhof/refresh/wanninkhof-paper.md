# Wanninkhof 1992 archival evidence

**Snapshot:** [NOAA copy of the 1992 journal article](https://downloads.psl.noaa.gov/BLO/Air-Sea/bulkalg/gasflux/papers/wanninkhof%20jgr%201992.pdf), reviewed 2026-12-22. SHA-256: `7078c910f2637f81f7a5a37bbbb041f33e0d51edffeb924687036f561b6fbbd5`. Data delivery: snapshot; the deck is about the published 1992 evidence, not current ocean conditions. PDF pages below are one-based; journal pages are printed on the paper.

| Slide | Locator | Provenance and limits |
|---|---|---|
| Across the surface | Appendix A1–A2, journal p. 7379 / PDF p. 7 | Schematic of the reported bulk flux relationship. A positive water-minus-air difference signifies net release. |
| Same mean. More transfer. | Eq. 3, journal p. 7376 / PDF p. 4 | Synthetic time series. For equal-duration winds at 2 and 10 m/s the mean square is 52; steady 6 m/s gives 36. Multiply by 0.31 at fixed Sc = 660: 16.12 and 11.16 cm/h. The change is about 44%, not an observed CO₂ flux. |
| Radiocarbon anchors the curve | Fig. 1 and text before Eq. 1, journal pp. 7374, 7376–7377 / PDF pp. 2, 4–5 | Inventory estimates below use the text's Sc = 660 reference. The separate check reads approximate high-wind positions from Fig. 1: the North Sea dual-tracer estimates, station PAPA radon result, and Bering Sea radon average. Those approximate points are compared with Eq. 3 after its conversion to Sc = 600: `0.31 u² sqrt(660/600)`. The points are not a validation sample for the inventory-based calibration. |
| Squaring the wind shifts the peak | Fig. 5, Eqs. 1 and 3, journal pp. 7376–7377 / PDF pp. 4–5 | Model reconstruction, not digitized observations. Use a normalized Rayleigh density with scale equal to the mean wind times `sqrt(2/π)`. Each 0.5 m/s bar integrates that density; the transfer share integrates it weighted by squared wind divided by the mean square. The peaks are near 5.9 and 10.2 m/s. Rayleigh mean-square wind is `4/π` times the squared mean, giving `0.31 × 4/π ≈ 0.39`. This is not a verbatim transcription of the printed Eq. 2. |
| Wind needs room to build waves | Fig. 2, journal pp. 7374–7376 / PDF pp. 2–4 | The paper compares Eq. 3 at Sc = 600 with several published curves, including its 0–15 m/s approximation to Liss–Merlivat (`0.177 u²`). Separately, open triangles are tank averages and open squares are paired 80 m station estimates in a 100 m tank. At about 19 m/s, the plotted marks are approximately 54 and 61 cm/h, respectively, read from their centers against the linear axes. These are not ocean observations or a calibration of the difference between published fits. |
| Move the sensor | Figs. 3–4, journal p. 7375 / PDF p. 3 | Approximate point positions from Fig. 3, read from each mark's center against linear axes and rounded to the closest 0.1. Fig. 4 is a different pooled series; the reported power fit is `k600 = 0.45 u10^1.64`, with R² = 0.66. The site comparison in the adjoining text used five shore anemometers and one on the lake. The 3.6 m/s land and 1.9 m/s raft values are the reported endpoints of the six-week averages, not all six readings or controlled fetch estimates. |
| In a lull, chemistry does more of the work | Fig. 6 and Eqs. 3, 8, journal p. 7378 / PDF p. 6 | At 25 °C and fixed Sc = 660, subtract Eq. 3 from Eq. 8 and divide by Eq. 8 at each illustrative wind. The added shares are about 71% at 2 m/s and 11% at 8 m/s. The paper's separate 4.7 m/s, 25 °C Rayleigh scenario reports +20% with its model vs +6% with Liss–Merlivat, relative to each model's own unenhanced case. Substituting mean squared wind `4 × 4.7² / π` gives 8.72 → 11.55 cm/h (+32.4%), not the reported +20%. The omitted Liss–Merlivat curves and Peng lab points are available in Fig. 6; the lab winds were inferred from unenhanced transfer, not measured in situ. |
| The water changes the wind’s effect | Eq. 3, Tables A1–A2, journal pp. 7376, 7379–7380 / PDF pp. 4, 7–8 | Reference Sc values from the text give modeled transfer of 11.70 and 11.16 cm/h at 6 m/s. A1 contains gas-specific polynomial coefficients for fresh water and 35‰ seawater from 0–30 °C. A2 fits gas solubility against temperature (K) and salinity (‰); see its gas-specific footnotes for coverage. |
| Square resolved winds before averaging | Eqs. 1–3, Conclusion; [2014 revision, p. 351](https://doi.org/10.4319/lom.2014.12.351) | The synthetic gust-lab record has a mean square of 52 m²/s² and a squared mean of 36 m²/s². Figuring out which statistic you have is not an endorsement of using 1992 coefficients today. The 2014 abstract uses updated input data, a 0.251 coefficient on mean-squared wind, and a stated 20% uncertainty. |

## Radiocarbon anchor values

Use the **text** immediately above Eq. 1, not the marks from Fig. 1 (which are normalized to Sc = 600). These are inventories converted to transfer velocities at the paper's reference conditions. “±” is the paper's estimated inventory uncertainty, not a stated confidence interval.

| Case | Mean wind, m/s | Transfer estimate, cm/h | Estimated uncertainty, cm/h |
|---|---:|---:|---:|
| Global bomb radiocarbon | 7.4 | 21.9 | 3.3 |
| Global natural radiocarbon | 7.4 | 21.2 | 5.0 |
| Red Sea bomb radiocarbon | 4.7 | 9.11 | 2.3 |

## Refresh and validation

Redownload the linked PDF and compare its SHA-256 against the pin. If the bytes change, verify the edition, read the cited passages and check the values against the printed text before updating the snapshot, plots, and slide citations together. The original paper's prose and artwork are not redistributed. The deck does not claim to rerun the original fit: no exact companion implementation or fitting dataset was verified.
