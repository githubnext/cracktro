# Containerization data pipeline

Descriptive container-traffic series from public sources. Dependency-free; needs Node with `fetch`.

**Status: snapshots acquired 2026-12-30.** All three sources downloaded, validated and
passed `verify`; see [snapshots/manifest.json](snapshots/manifest.json). They are
descriptive series only and are not plotted in the deck.

Coverage caveats from the acquired WDI snapshot (non-null country values per year):
1 in 2005, 8 in 2009, 159 in 2010, 166 in 2015, 103 in 2024. The series effectively
starts in 2010 (matching UNCTAD), and reporting shrinks after 2019, so yearly sums
across countries are not a comparable world trend. 2,108 of 4,340 country-years are
`null`. Los Angeles has all 36 years (0.633 million TEU in 1980, 8.2 in 2015).

## Not a replication

This pipeline **does not replicate or test any published causal estimate**.
Bernhofen, El-Sahli and Kneller (2016), on the container revolution and world trade,
has a documented design, but we have no verifiable replication files or exact
coefficients. Cite its findings as the authors' published estimate, never as output
of this pipeline. A rising TEU series does not show what containerization caused.

## Run

```bash
node demos/containerization/data/pipeline.mjs acquire   # network
node demos/containerization/data/pipeline.mjs verify    # offline
node --test demos/containerization/tests/data-pipeline.test.mjs
```

`acquire` writes `snapshots/` only after every source downloads and validates;
an install failure restores the earlier snapshot. If restoration itself fails, the
error names the preserved backup path. `manifest.json` records
per source: URL, license, attribution, unit, SHA-256, size, retrieval date,
requested and observed periods, missingness and derived-file hash, plus the
transform version. Once pinned, changed content is rejected. Review it, then run
`acquire --repin`. `verify` rehashes raw and derived files and reruns the transforms.
Bump `TRANSFORM_VERSION` when transform output changes, then reacquire with `--repin`
if content also changed.

## Sources

Fixed URLs live in [sources.mjs](sources.mjs). The legacy Los Angeles
`rows.csv?accessType=DOWNLOAD` export now returns HTTP 410; the pipeline uses the same
dataset's Socrata `resource` endpoint, whose header is `year,teus_in_million`.

| ID | Content | Period, unit | Rights |
|---|---|---|---|
| `wdi-container-port-traffic` | WDI `IS.SHP.GOOD.TU`, country-year (source: UNCTAD) | 2005–2024, TEU; has missing values | CC BY 4.0 (indicator metadata, checked 2026-12-30) |
| `wdi-countries` | Country metadata, used to drop aggregates | n/a | World Bank default terms |
| `la-port-historical-teu` | Port of Los Angeles historical TEU CSV | 1980–2015, million TEU | CC0 per catalog |

Check indicator exceptions and keep attribution before committing or redistributing snapshots.

## Transform rules

- WDI: countries and economies only (World Bank aggregates excluded and counted).
  `null` stays `null`; absent country-years are listed, not created.
- Los Angeles: values stay in million TEU. Empty cells become `null`; absent years
  are listed. Unexpected headers, years or number formats fail.
- No filling, interpolation or unit conversion. Do not add the two series together
  or compare them without documenting a conversion.

## Not acquired

- **UNCTAD country throughput:** [viewer](https://unctadstat.unctad.org/datacentre/dataviewer/US.ContPortThroughput)
  and [metadata](https://unctadstat.unctad.org/datacentre/report-info/US.ContPortThroughput).
  Its published series begins in 2010; metadata describes incomplete port coverage,
  observations carried forward for up to four years, and suppression of some estimates.
  A related World Bank-hosted metadata version says up to three years and labels its
  scale in thousands of TEU. These metadata versions differ; verify the selected export
  and matching metadata before interpreting carry-forward or converting units. UNCTAD
  Data Hub terms identify CC BY 3.0 IGO with attribution. Nothing from this series has
  been acquired here, and it is not interchangeable with WDI observations.
- **Rua (2014), FEDS paper:** its Data section and Appendix A describe adoption
  years by country and containerized/general-cargo trade for 684 ports. The paper
  names three annual industry publications as inputs and says they were available only
  in book format for most of 1956 onward. The paper (printed pp. 5–6) reports adoption
  years for 145 countries and trade data for 684 ports in 127 countries. No replication
  package was found; availability remains unverified. See the [official paper](https://www.federalreserve.gov/econresdata/feds/2014/files/201488pap.pdf)
  (Data section, Appendix A; DOI
  [10.17016/FEDS.2014.088](https://doi.org/10.17016/FEDS.2014.088)).
