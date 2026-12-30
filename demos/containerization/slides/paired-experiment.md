### Same cargo, eight paired contrasts {#paired-experiment}

#### Summary

Predict, intervene and compare breakbulk with container handling across eight matched synthetic worker runs.

#### Keywords

paired experiment, synthetic terminal, breakbulk, containerization, handling moves, labor hours, seed, uncertainty

#### Captions

- Predict which handling mode will have fewer moves, then set cranes, berths and yard capacity identically for each matched pair.
- Compare eight seeded pairs and their bootstrap interval. These are uncalibrated model-run outcomes, not empirical uncertainty or a causal estimate.
- Compare average modeled crew-hours, cargo departures and run-level mean turnaround; turnaround includes only completed vessels, excluding runs with none.

#### Steps

- Run the baseline eight-pair synthetic comparison (3 cranes, 2 berths and 30 yard slots) and inspect the worker-snapshot table and bootstrap interval.
- Step into the tight-bottleneck scenario (1 crane, 1 berth and 12 yard slots) across the same eight seeds to see how congestion alters handling moves and turnaround.
- Step into the expanded-capacity scenario (6 cranes, 4 berths and 60 yard slots) across the same eight seeds, or customize resources manually and replay.

#### Reading

[
  {"type":"text","text":"Paired synthetic terminal experiment (SYNTHETIC model, horizon 24 ticks, eight common random seeds 11, 19, 23, 31, 43, 59, 71 and 89): breakbulk and containerized worker runs receive identical exogenous vessel and cargo traces under matched crane, berth and yard settings."},
  {"type":"table","caption":"Preset resource scenarios stepped in the paired synthetic terminal experiment","columns":["Scenario","Cranes","Berths","Yard slots","Comparison rule"],"rows":[["Baseline","3","2","30","Matched seeds 11–89; positive move difference means breakbulk required more moves"],["Tight bottleneck","1","1","12","Matched seeds 11–89 under constrained quay and yard capacity"],["Expanded capacity","6","4","60","Matched seeds 11–89 under expanded quay and yard capacity"]]},
  {"type":"text","text":"Uncertainty intervals are deterministic bootstrap summaries across the eight synthetic seed pairs, not empirical confidence intervals or historical port estimates. [Goldberg (1973)](https://ilo.primo.exlibrisgroup.com/discovery/fulldisplay?docid=cdi_proquest_miscellaneous_59676382&context=PC&vid=41ILO_INST:41ILO_V2&lang=en) provides qualitative framing only."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: table
composition: juxtaposed
animation: none
devices: predict-reveal, direct-labels
continuity: A directly labeled table compares eight matched worker snapshots; positive breakbulk-minus-container moves favor fewer container moves. Mean modeled crew-hours and departures use all runs; turnaround averages run-level means only when vessels completed. Controls apply the same resources to each mode before horizon seeks. A plotted distribution is omitted because the deck does not load CracktroViz; the table exposes every pair.

#### Bibliography

- ref: goldberg-1973
  role: methodology
  claim: Historical labor context supports the scenario's breakbulk-versus-container framing, but supplies no model parameters or calibration.
  locator: abstract
  note: All rates, demand, seeds and outcomes come from the local synthetic terminal specification, not this article.
  display: footer

#### Evidence

docs: demos/containerization/sim/README.md
code: demos/containerization/sim/terminal.js
code: demos/containerization/sim/experiments.mjs
docs: demos/containerization/refresh/evidence.md

#### Rank

total: 45.5
scores: thesis 1, arc 2, focus 1, encoding 1, evidence 3, voice 1, memorability 0
fingerprint: 55f934da7f1a
rubric: 3
ranked: 2026-12-30
why: Weakest on memorability: the eight common-seed paired runs are rendered only as a raw 24-cell number table surrounded by six caveat paragraphs and high-overlap captions.
fix: Replace the raw seed table and prose column with a paired dumbbell chart of handling moves and turnaround across seeds 41-48, and retitle to 'Containerizing identical synthetic demand cuts handling moves by two-thirds'.
