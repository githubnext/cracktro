### Resilience lives in the network, not the box. {#resilience-and-finale}

#### Summary

Close by following one standardized container into a terminal and a fictional transport network, then compare how a hub closure propagates with and without a backup path.

#### Keywords

resilience, container, terminal, network, disruption, finale

#### Captions

- The orange unit stays recognizable as the view widens from a container to a terminal and a network.
- The final experiment is synthetic: the same bounded hub closure reveals how a backup path changes backlog across nodes.

#### Steps

- Begin the transition from one schematic standardized unit toward terminal handling; the orange box persists as a visual identity rather than a scale drawing.
- Settle on the terminal handling view with quay, cranes and yard bays organized around the standardized container unit.
- Begin the transition from the single terminal into the fictional six-node transport topology.
- Settle on the fictional A/B–H/R–X/Y network view, widening to transport-network context without depicting empirical global flows.
- Run the hub-only prediction scenario across the same-seed synthetic workers under the H closure (model tick indices 8–19; published steps 9–20) and inspect tick-20 and tick-30 outcomes.
- Run the backup-route R resilience scenario under the same H closure, comparing accepted tick-20 node backlogs and post-reopening tick-30 snapshots alongside the bounded Bernhofen, El-Sahli and Kneller (2016), pp. 36–50, study limits. Replay keeps the prediction; Reset clears it.

#### Reading

[
  {"type":"text","text":"Multi-scale zoom and synthetic resilience finale: the schematic orange container unit widens into a terminal yard and then into the fictional six-node network (origins A and B, primary hub H, backup hub R, destinations X and Y)."},
  {"type":"table","caption":"Accepted synthetic worker outcomes under hub H closure (ticks 8–19, seed 7)","columns":["Configuration","Tick-20 delivered","Tick-20 waiting + transit","Tick-30 delivered","Tick-30 waiting + transit"],"rows":[["Hub-only network","75","85","155","85"],["Network with backup route R","90","70","170","70"]]},
  {"type":"text","text":"Takeaway: standardization creates compatibility across ship, crane, yard, rail and road, while resilience under disruption depends on spare network paths and capacity rather than the box alone. Empirical context links [ISO 668:2020](https://www.iso.org/obp/ui/en/#iso:std:iso:668:ed-7:v1:en) and [Bernhofen, El-Sahli and Kneller (2016)](https://doi.org/10.1016/j.jinteco.2015.09.001) without claiming historical replication."}
]

#### Visualization

slide-type: diagram
analytical-intent: intervention, resilience
narrative-pattern: transformation, contrast, reveal
techniques: illustration, network-graph, table
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal
continuity: CracktroViz.stageTransition and CracktroViz.story use native scene geometry to widen from one schematic unit to terminal infrastructure to the existing six-node topology. The persistent orange box and scene descriptions make the scale change legible; links show topology only. The worker's exact accepted outcomes remain in accessible HTML tables. The animation settles at the selected step under reduced motion.

#### Bibliography

- ref: bernhofen-2016
  role: supporting
  claim: The published study examines containerization's effect on world trade.
  locator: pp. 36–50
  note: Bilateral product-level trade panel, 1962–1990. Published causal study, not independently reproduced here. The exact coefficient and result-table locator were not verified in this bounded review; no historical snapshot is used; the acquired 2005–2024 TEU series cannot test it.
  display: footer
- ref: iso-668-2020
  role: supporting
  claim: ISO 668 defines Series 1 freight-container classification, dimensions and ratings.
  locator: section 1
  note: Scope. Schematic form only; no dimensions or ratings are reproduced.
  display: footer

#### Rank

total: 69.7
scores: thesis 3, arc 2, focus 1, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: 5fcad2c62896
rubric: 3
ranked: 2026-12-30
why: Weakest on focus and memorability: 499 words of static disclaimers and raw tables crowd the keyed zoom sequence into a small corner panel without encoding backlog magnitudes on nodes.
fix: Expand the box-to-terminal-to-network zoom to the main stage, stack node backlogs visually on A, B, H, and R, and condense the evidence boundary into a compact footer.
