# Containerization data pipeline

Descriptive container-traffic series from public sources. Dependency-free; needs Node with `fetch`.

**Status: no snapshots acquired.** Earlier API fetches failed on DNS resolution.
This directory holds no data and no manifest, and nothing here is a measured result.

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

Fixed URLs live in [sources.mjs](sources.mjs). No download from them has succeeded
from this checkout; check the schema on the first successful one.

| ID | Content | Period, unit | Rights |
|---|---|---|---|
| `wdi-container-port-traffic` | WDI `IS.SHP.GOOD.TU`, country-year (source: UNCTAD) | 2005–2024, TEU; has missing values | CC BY 4.0 by default, subject to indicator exceptions |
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
  years by country and containerized/general-cargo trade for 684 ports; the country
  coverage counts were not independently verified in this bounded review. The paper
  names three annual industry publications as inputs and says they were available only
  in book format for most of 1956 onward. Replication-package availability remains
  unverified. See the [official paper](https://www.federalreserve.gov/econresdata/feds/2014/files/201488pap.pdf)
  (Data section, Appendix A; DOI
  [10.17016/FEDS.2014.088](https://doi.org/10.17016/FEDS.2014.088)).
