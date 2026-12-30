### Adoption is not throughput {#adoption-and-network}

#### Summary

Distinguish first facility operation, cargo use and measured throughput, then test how an alternate path changes a fictional network during a hub closure.

#### Keywords

adoption, and, network

#### Captions

- A facility's first operating year, the cargo it handles and traffic moved per period answer different questions.
- Rua reports broad adoption and port-data coverage, but no historical observations are plotted here; the network run is synthetic.

#### Steps

- Run the hub-closure versus open-hub reference scenario at tick 20 and inspect how the closed H tree stalls while backlog accumulates.
- Step into the alternate-route R scenario during the same hub closure at tick 20, comparing accepted worker snapshots and watching route emphasis shift to the R tree. Replay keeps a manual prediction; Reset clears both.

#### Reading

[
  {"type":"text","text":"Concept distinction and source boundary: facility first-adoption year, share of general cargo containerized, and measured TEU throughput per period measure different margins. [Rua (2014)](https://www.imf.org/external/pubs/ft/wp/2014/wp1428.pdf) (Appendix A and Data section) documents country-level adoption years and port-level coverage limits; its underlying dataset is not reproduced here."},
  {"type":"table","caption":"Synthetic six-node network comparison at tick 20 (seed 7, H closed ticks 8–19)","columns":["Scenario","Delivered units","In transit + waiting","Route tree active"],"rows":[["Open-hub reference","126","34","Primary hub H (A/B -> H -> X/Y)"],["Hub closure without alternate","75","85","Primary hub H blocked during closure"],["Hub closure with alternate R","90","70","Alternate hub R carries rerouted flow"]]}
]

#### Visualization

slide-type: data
analytical-intent: flow, intervention
narrative-pattern: contrast, reveal
techniques: network-graph, table
composition: single
animation: outcome-loop
devices: direct-labels, predict-reveal
continuity: The native CracktroDiagram shows separate H and R route trees with shared A/B origins and X/Y destinations; repeated endpoint labels avoid connector crossings and edge emphasis follows accepted synthetic route movements. Exact values remain in HTML tables beside the source and acquisition limits.

#### Bibliography

- ref: rua-2014
  role: data-source
  claim: The paper's stated country adoption-year and port dataset coverage.
  locator: Appendix A
  note: The Data section describes collection and source limits. Reported coverage only; this deck did not download or reproduce the dataset.
  display: footer

#### Rank

total: 40.9
scores: thesis 2, arc 1, focus 0, encoding 1, evidence 3, voice 0, memorability 1
fingerprint: 083e62eb0682
rubric: 3
ranked: 2026-12-30
why: Weakest on focus and voice: 582 words pack Rua's dataset coverage and a synthetic 6-node network experiment into two scrolling panels while captions repeat 92% of slide vocabulary.
fix: Contrast country adoption dates, port cargo share, and post-2010 TEU coverage visually beside an unclipped network graph with fresh presenter commentary, and retitle to 'Facility adoption dates do not measure container traffic volume'.
