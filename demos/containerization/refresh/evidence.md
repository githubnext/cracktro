# Evidence and acquisition status

This ledger separates source claims from the synthetic models. Citation does not
mean a dataset was downloaded, independently reproduced, or licensed for image
reuse. The source bibliography links to the original records.

| Work | Bounded use and locator | Data, units, period and rights | Status |
|---|---|---|---|
| `bernhofen-2016` | Published *Journal of International Economics* article. Identification uses first container-facility adoption across countries and time together with product-level containerizability and usage; abstract and empirical-strategy description. Trade panel: bilateral products, 1962-1990. | Do not redistribute article text or claim a replication. No public replication package or exact table coefficients verified in the bounded search. | Published design only; not independently reproduced. |
| `rua-2014` | Gisela Rua, *Diffusion of Containerization*, Federal Reserve Finance and Economics Discussion Series 2014-088, DOI `10.17016/FEDS.2014.088`; Data section and Appendix A describe adoption years for 145 countries and containerized/general-cargo trade for 684 ports in 127 countries. The paper names three annual industry publications as inputs. | The paper says these publications were available only in book format for most of 1956 onward. No publicly downloadable replication package was verified; this search result does not prove none exists. A separate later Rua data deposit is not evidence that the 2014 port dataset is available. | Paper and stated source method located; replication data availability remains unverified. |
| `unctad-throughput` | UNCTAD annual container-port throughput view and metadata; country-level estimates, not a continuous port-level history. Metadata describes incomplete port coverage, repeated observations carried forward for up to four years, and suppression of some economy estimates. | The table uses TEU; a related World Bank-hosted UNCTAD metadata file labels its version in thousands of TEU. Confirm the selected export's scale before any conversion. UNCTAD Data Hub terms identify CC BY 3.0 IGO with attribution. | No snapshot acquired; source page and export not independently fetched in this environment. |
| `world-bank-port-traffic` | WDI indicator `IS.SHP.GOOD.TU`, sourced from UNCTAD; country-year container traffic. The DataBank glossary says the series includes empty units, coastal and international traffic, and counts an intermediate transshipment as two lifts. | TEU; requested pipeline period 2005-2024; missing country-years remain missing. World Bank data are generally CC BY 4.0, subject to indicator-specific and third-party conditions. | API fetch fails with DNS resolution; no snapshot or chart. |
| `los-angeles-teu` | City of Los Angeles dataset catalog and Port of Los Angeles historical TEU CSV; header `Year,TEUs in Million`. | CSV catalog period 1980-2015, million TEU, catalog-labeled CC0; retain attribution and recheck terms with any refreshed snapshot. A separate current Port statistics page reports annual totals beginning in 1981; do not silently substitute it for the catalog CSV. One port only. | No snapshot acquired; catalog metadata was indexed but could not be fetched directly here. |
| `iso-668-2020` | Scope: series 1 classification by external dimensions, ratings and certain minimum internal/door-opening dimensions. ISO 1496 is authoritative for internal dimensions. | Standard text is copyrighted. No table or exact dimension reproduced; container CAD is normalized and not a standards drawing. | Scope citation only. |
| `cppi-2023` | Modern vessel-time performance methodology and inclusion criteria; report summary. | 2023 operational port-call observations; not a historical series. Do not redistribute underlying carrier data. | Report identified; no underlying data acquired or reanalysis claimed. |
| `bts-ports` | Current U.S. port-performance sources and reports; cited only for source discovery. | Program products use distinct periods/units; confirm each chosen table's documentation and terms before use. | No BTS measurement included. |
| `goldberg-1973` | Article concerns containerization, handling innovations, labor relations, bargaining, employment security and work rules; article abstract. | Qualitative historical source; no employment counts are inferred from the abstract or used as a time series. | Citation only pending page-level claim review. |
| [`bls-1568`](https://fraser.stlouisfed.org/files/docs/publications/bls/bls_1568_1968.pdf) | U.S. Bureau of Labor Statistics, *Wage Chronology: Pacific Longshore Industry, 1934–70*, Bulletin 1568. The dated chronology entry for the supplemental mechanization/modernization agreement of 1960-10-18 reports a $29 million fund, financed through employer contributions over 5.5 years, to protect against expected work-opportunity reductions and provide earnings guarantees, retirement and related protections. | Source-published contract terms; $29 million nominal 1960 USD, contribution period 5.5 years. This documents negotiated protections and anticipated exposure, not realized job losses or an employment time series. Method: BLS wage/contract chronology. Exact printed page is not verified: the PDF host failed DNS during this review. | Search-indexed report text only; no local PDF or data acquisition, no independent reproduction. Link to the official FRASER-hosted BLS bulletin only; reuse/redistribution terms were not independently checked. |
| [`los-angeles-air-emissions-2023`](https://portoflosangeles.org/kmedia/getmedia/3fad9979-f2cb-4b3d-bf82-687434cbd628/2023-Air-Emissions-Inventory) | Port of Los Angeles, *2023 Air Emissions Inventory*, Executive Summary and Table ES.5, 2023-versus-2005 comparison. The indexed official report text says 2023 TEU throughput was 15% above 2005 and describes lower emissions across pollutants/source categories except higher CO2e for harbor craft and cargo-handling equipment (CHE), while total CO2e decreased. | Source-published empirical inventory comparison; TEU throughput, 2005 vs. 2023. Pollutant-emission units and exact magnitudes are not verified here and are not stated. The report notes that 2005 ocean-going-vessel emissions were re-estimated after reclassifying B&W engines from non-MAN to MAN. Inventory comparison is not a causal estimate of containerization. | Official PDF URL and indexed text located, but raw PDF fetch failed DNS; no inventory data acquired or recomputed. Use a link and bounded paraphrase only; rights/reuse terms were not independently verified, and no tables/figures are reproduced. |
| `levinson-2016` | Narrative context and archival leads; corroborate substantive quantitative claims with primary sources. | Copyrighted book; no extracts, scans or figures redistributed. | Further reading only. |

## Reproducible acquisition

`data/sources.mjs` fixes the World Bank API and Los Angeles CSV URLs; UNCTAD
throughput is listed separately and is not mixed with the WDI observations.
`data/pipeline.mjs` validates expected schemas, preserves nulls and zeros,
records URL, attribution, rights, retrieval time, SHA-256, requested/observed
periods, missingness and transform hashes, and refuses changed content without
review and `--repin`. `data/transforms.mjs` does no interpolation or unit
conversion. Network acquisition was attempted on 2026-12-30 but failed because
the World Bank hostname could not resolve. The FRASER BLS bulletin and official
Port of Los Angeles inventory PDF also failed DNS lookup in the bounded follow-up.
Their indexed source-published text is reported above as a lead, not local
acquisition or independent reproduction. No snapshot manifest exists and no
historical measurements are presented as downloaded results.

## Model evidence

`sim/README.md`, `sim/network.md` and `world/README.md` describe the synthetic
model rules, units, parameter bounds, seed behavior, conservation checks and
limitations. Their output is not historical evidence or a calibrated estimate.
