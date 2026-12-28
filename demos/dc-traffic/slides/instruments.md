### Check coverage before linking events {#instruments}

#### Summary

Byte counters cover all ten studied sites. Discard counters cover seven enterprise and cloud sites; mirrored packet traces cover seven edge switches at just four non-cloud sites. PRV2 is the only site in both specialized cohorts, but the study does not match their events.

#### Keywords

telemetry, packet spacing, packet trace, SNMP byte counters, generic discards, edge switches, site coverage, PRV2

#### Captions

- If a quiet average hides a short burst, which measurement could tell us how close together packets arrived?
- A packet trace. Count the highlighted sites, not the switches. And even at the one overlapping site, the paper doesn't match a burst to a discard.

#### Steps

- Reveal packet timing at seven edge switches across four non-cloud sites. PRV2 is the only site with both traces and discard counts; no same-link, same-time match was shown.

#### Reading

[
  {"type":"text","text":"Read the canonical topology from the racks through edge, aggregation and core (Figure 1). The connecting lines locate measurement types, not individual instrumented ports or uniform coverage by tier. In the real networks EDU1/EDU2 use middle-of-row edge domains, EDU3 uses a star, and cloud topology was inferred from configurations and operator descriptions (§3.1, §3.3)."},
  {"type":"text","text":"Table 2 and §3.1 cover three university, two private enterprise and five commercial cloud sites; the cloud sites share an operator. Byte counters were polled every 1–30 minutes for at least 10 days per site. Discard counters were available only for the enterprise and cloud groups. Generic discards do not specify the reason; the study does not establish queue overflow for particular events."},
  {"type":"text","text":"Table 3 counts one mirrored edge switch at each university site and four at PRV2, seven switches in four sites. Traces spanned 12 hours across multiple days. Results were binned at 10 µs; neither that width nor the 15 ms and 100 ms bins in the PRV2 excerpt (Figure 6) are measurements of burst duration. PRV2 is the only site with both trace and discard coverage, not a matched time series."},
  {"type":"text","text":"Table 1 compares selected prior work with a different mix of sites and instruments. It is not a census of earlier research or evidence of priority. Table 2 reports nominal oversubscription separately; it is not the denominator used to infer modeled traffic demand."},
  {"type":"text","text":"The author companion page lists UNI1, UNI2 and PRV1 topology/SNMP and UNI1/UNI2 trace snippets. UNI-to-EDU mapping and some counter units are unverified. PRV2 traces and cloud data are not listed; this partial release cannot rerun the full study. No released traces were analyzed here."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, hierarchy
narrative-pattern: reveal, contrast
techniques: network-graph, table
composition: single
animation: progressive-reveal
devices: direct-labels, predict-reveal, evidence-drill

#### Bibliography

- ref: benson2010
  role: data-source
  claim: Byte, discard and packet trace measurement coverage differ by site, switch and observation window.
  locator: section 3.1, Table 3
  note: PDF pp. 3–5. See Table 2 for coverage and nominal oversubscription; §3.3 and Figure 1 for topology; §2 and Table 1 for selected prior studies; §5.2 and Figure 6 for the PRV2 excerpt.
  display: footer
- ref: benson-imc2010-data
  role: supporting
  claim: The author release lists only part of the paper's data.
  note: Packet Trace section and topology and SNMP listings on the unnumbered release page. Release site identifiers preserved as published; no mapping or complete replication claimed.

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 6b05530aa024
rubric: 3
ranked: 2026-12-27
why: Median of three: coverage matrix plus topology makes the coverage limit legible; memorability split resolved by third reading.
fix: Make the single-site overlap the focal point.
