---
name: cracktro-refresh-hadcet-summer
description: Recompute the measured temperatures on the cracktro "Tambora erupted before Waterloo" slide.
---

# Central England summer temperatures

**Snapshot:** Met Office Hadley Centre, Central England Temperature (HadCET), [seasonal means](https://hadleyserver.metoffice.gov.uk/hadobs/hadcet/data/meantemp_seasonal_totals.txt), read 2026-12-23. The file could not be downloaded from the build machine, so there is no SHA-256 pin. The values were read through search excerpts of the file; 1807, 1808, 1815, 1816 and 1818 were read twice. **Run the query below against the file before the next presentation.**

| Shown on the slide | Provenance | Locator |
|---|---|---|
| 18 summer dots | Measured series, published by the Met Office | `Summer` column, June to August mean, °C |
| Average of 15.02 °C, every anomaly | Computed in the slide from those 18 values | `mean` and `signed` in `year-without-summer.js` |
| Main blast line, 10 April 1815 | Eruption began 5 April; main blast on the evening of 10 April | [Britannica](https://www.britannica.com/place/Mount-Tambora), [NOAA](https://www.nesdis.noaa.gov/news/day-history-mount-tambora-explosively-erupts-1815) |
| Volcano, ash, rain, dotted link | Illustration of an unproven hypothesis | [Imperial College](https://www.imperial.ac.uk/news/187828/napoleons-defeat-waterloo-caused-part-indonesian/) |

## 1. Slide

`demos/waterloo/deck/year-without-summer.js`, CSS prefix `.wl-year-without-summer`. Data constant: `SUMMERS`. Check the caption of beat 3, `alt` of beats 3 and 4, the chart labels and the timeline against the data.

## 2. Window & snapshot

Window: summers 1805 to 1822, ten years before Waterloo and seven after. The window is fixed; never roll it forward. A new snapshot only picks up Met Office corrections.

Data delivery: snapshot. These are archive values from two centuries ago, so a live request would add a failure and no news.

## 3. Sources

- [Seasonal file](https://hadleyserver.metoffice.gov.uk/hadobs/hadcet/data/meantemp_seasonal_totals.txt). Columns: year, winter, spring, summer, autumn, annual.
- [HadCET home page](https://www.metoffice.gov.uk/hadobs/hadcet/) for method, version and terms of use.

## 4. Queries

```bash
mkdir -p .cracktro-work
curl -fsS https://hadleyserver.metoffice.gov.uk/hadobs/hadcet/data/meantemp_seasonal_totals.txt -o .cracktro-work/hadcet.txt
sha256sum .cracktro-work/hadcet.txt
awk '$1 >= 1805 && $1 <= 1822 && NF >= 5 { y[++n] = $1; v[n] = $4; sum += $4 }
  END { m = sum / n; printf "n %d  sum %.2f  mean %.4f\n", n, sum, m; for (i = 1; i <= n; i++) printf "%d %.2f %+.2f\n", y[i], v[i], v[i] - m }' .cracktro-work/hadcet.txt
```

Baseline: `n 18  sum 270.37  mean 15.0206`.

| Summer | Mean °C | Anomaly °C |
|---|---:|---:|
| 1805 | 15.23 | +0.21 |
| 1806 | 15.52 | +0.50 |
| 1807 | 16.09 | +1.07 |
| 1808 | 16.66 | +1.64 |
| 1809 | 14.55 | −0.47 |
| 1810 | 14.81 | −0.21 |
| 1811 | 14.88 | −0.14 |
| 1812 | 13.86 | −1.16 |
| 1813 | 14.38 | −0.64 |
| 1814 | 14.33 | −0.69 |
| 1815 | 14.84 | −0.18 |
| 1816 | 13.38 | −1.64 |
| 1817 | 14.27 | −0.75 |
| 1818 | 16.64 | +1.62 |
| 1819 | 15.76 | +0.74 |
| 1820 | 14.68 | −0.34 |
| 1821 | 14.53 | −0.49 |
| 1822 | 15.96 | +0.94 |

## 5. Update steps

1. Run the query. Compare each row with the table above.
2. If a value changed, edit `SUMMERS`; the mean, dots and labels follow. Update this table, the baseline and the snapshot date, and add the SHA-256.
3. Keep the reading table and captions in `slides.md` in sync with the data.
4. If 1815 is no longer near the average, or 1816 no longer the coldest of the 18, stop: the story of the slide has changed. Rewrite the captions first.

## 6. Validation

- `node --check demos/waterloo/deck/year-without-summer.js`
- Take a screenshot of steps 3 and 4. Only 1815 and 1816 are highlighted, and no label covers a dot.
- The mean and anomalies are plain arithmetic, recomputed with a script. No Lean proof exists: report them as unverified in Lean.

## 7. Pitfalls

- One region of England. It is not a world temperature, and not the weather in Belgium.
- Use the seasonal file. The monthly file rounds to 0.1 °C and gives slightly different means.
- The anomalies are against 1805 to 1822, not the 1961 to 1990 baseline on Met Office charts.
- The cooling of 0.4 to 0.8 °C in the field note is a [reconstruction](https://scispace.com/pdf/the-1816-year-without-a-summer-in-an-atmospheric-reanalysis-2ubxagahoi.pdf) for the tropics and Northern Hemisphere, for the whole year. Do not plot it beside these summer values.
- The [Smithsonian Global Volcanism Program](https://volcano.si.edu/volcano.cfm?vn=264040) reports global cooling in both 1815 and 1816. The Year Without a Summer was 1816. These regional dots cannot date the start of global cooling.
- The main blast on 10 April 1815 preceded Waterloo on 18 June by 69 calendar days. Neither that interval nor English summer temperatures can confirm or rule out the hypothesis that charged ash helped bring the rain in Belgium.
