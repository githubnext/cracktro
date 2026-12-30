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

- Choose a prediction, set identical resources for both modes and run eight pairs.
- Read the worker-snapshot table and bootstrap interval, then reset or replay the bounded 72-hour synthetic runs.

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
