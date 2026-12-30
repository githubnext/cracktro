### Routes shift who carries the queue {#uneven-geography}

#### Summary

Predict how a hub closure and an optional backup route redistribute queues in a fictional network. Compare that mechanism with a documented 1960 labor-protection agreement and a Port-reported 2005–2023 emissions-inventory summary—without turning model queues into job or emissions outcomes.

#### Keywords

containerization, port geography, trade-offs, labor, evidence limits

#### Captions

- When traffic depends on one hub, where do you expect the waiting to collect?
- Test a backup path, then inspect which fictional nodes carry the queue.
- The model is synthetic; it does not calculate jobs or emissions.
- A 1960 agreement funded protections for fully registered longshoremen; it did not count realized job losses.
- Most Port emissions categories declined, but harbor-craft and cargo-handling CO2e rose; this is not a causal estimate.

#### Steps

- Choose a hub scenario and predict its delivered units against the same-seed hub-open reference.
- Compare accepted tick-20 delivery and per-node backlog; inspect the linked qualitative evidence and missing historical data.

#### Reading

[
  {"type":"text","text":"[BLS, Wage Chronology: Pacific Longshore Industry, 1934–70, Bulletin 1568](https://fraser.stlouisfed.org/files/docs/publications/bls/bls_1568_1968.pdf). Locator: supplemental mechanization and modernization agreement dated October 18, 1960; printed p. 5 (PDF p. 12). The source-published chronology reports a $29 million fund, including $1.5 million agreed in 1959, financed over 5.5 years, nominal 1960 USD, to protect fully registered longshoremen through earnings guarantees, retirement and related protections against expected work-opportunity reductions. This is not a count of realized job losses or an employment time series. PDF rights/reuse terms were not checked; link only."},
  {"type":"text","text":"[Port of Los Angeles, 2023 Air Emissions Inventory](https://portoflosangeles.org/kmedia/getmedia/3fad9979-f2cb-4b3d-bf82-687434cbd628/2023-Air-Emissions-Inventory). Locator: Executive Summary, Table ES.5, 2023-versus-2005 comparison. Indexed official report text reports 15% higher TEU throughput in 2023 and lower emissions across pollutants/source categories except higher CO2e for harbor craft and cargo-handling equipment; total CO2e still declined. This is the Port’s empirical inventory finding, not locally acquired/recomputed data or a causal estimate. Exact pollutant units and magnitudes were not verified and are not reproduced. The report notes that 2005 ocean-going-vessel emissions were re-estimated after a B&W engine reclassification. Rights/reuse terms were not checked; link only. The BLS PDF was checked for its locator; the Port PDF refused automated download (HTTP 403). No local dataset or independent reproduction."}
]

#### Visualization

slide-type: data
analytical-intent: intervention, distribution, uncertainty
narrative-pattern: contrast, reveal, overview-to-detail
techniques: conditional-table
composition: juxtaposed
animation: outcome-loop
devices: predict-reveal, direct-labels
continuity: After the trade-evidence test, this slide asks who bears a fictional network bottleneck; it makes no historical distributional estimate.

#### Bibliography

- ref: goldberg-1973
  role: supporting
  claim: A qualitative ILO article is a labor-history source lead; page-level claim review is pending, so the slide attributes no specific historical outcome.
  locator: pages 253-279
  note: Publication year 1973; qualitative article, not an employment time series. No job counts, wages or causal estimate are taken from it.
  display: footer
- ref: cppi-2023
  role: supporting
  claim: The report is a modern vessel-time performance source, not historical evidence about labor impacts.
  locator: page 1
  note: Methodology/source context only; no port ranking, underlying data or historical labor finding is presented.
  display: footer

#### Evidence

docs: references/bls-1568.json
docs: references/los-angeles-air-emissions-2023.json
data: refresh/evidence.md

#### Rank

total: 54.5
scores: thesis 3, arc 1, focus 1, encoding 1, evidence 3, voice 2, memorability 0
fingerprint: 35f938d3b2a2
rubric: 3
ranked: 2026-12-30
why: Weakest on memorability: 552 words pack node tables and historical labor/emissions notes into a scrolling panel without a spatial route diagram showing where queues move.
fix: Encode hub-open versus route-R backlogs directly on a 6-node route diagram beside a compact two-record historical boundary summary.
