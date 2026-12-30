### Where does cargo wait next? {#terminal-operations}

#### Notes

illustrative

#### Summary

Operate a synthetic terminal and inspect how bounded resource, arrival and outbound-pick interventions change its accepted queue state.
The initial beat establishes the seeded no-intervention snapshot at 24 simulated hours; four presenter advances walk through yard inspection, baseline 72-hour outcome, crane-outage surge and crane-and-rail relief.
Numeric readouts use the shared measurements formatter; missing or non-finite quantities display “unavailable”.

#### Keywords

terminal operations, port queues, synthetic simulation, yard capacity, berth, crane, rail share, vessel burst, cargo handling, bottleneck

#### Captions

- Start with a seeded terminal snapshot. Which queue do you expect to bind first?
- Step through baseline, disruption and relief runs or change bounded levers directly to see how queue pressure shifts.

#### Steps

- Move in on the live yard, predict the largest accumulated queue and change a bounded capacity, arrival or yard-pick rule.
- Run to the 72-hour baseline schedule and compare the prediction with the accepted model outcome.
- Trigger a crane outage and +2 inbound vessel surge to observe berth and crane pressure at 72 hours.
- Apply 4 cranes, 50% rail share and transshipment-first priority to relieve berth congestion at 72 hours.

#### Reading

[
  {"type":"text","text":"Interactive synthetic container terminal (SYNTHETIC worker model, seed 41, conserved import, export and transshipment cargo classes): readers inspect yard occupancy and accumulated berth, yard, gate and rail queue hours at 24 and 72 simulated hours."},
  {"type":"table","caption":"Stepped synthetic terminal scenarios (seed 41)","columns":["Step","Horizon","Cranes","Berths","Yard","Rail share","Outage / surge","Policy"],"rows":[["0–1: Yard inspection","24 h","2","2","24","25%","Off / +0 vessels","Oldest waiting"],["2: Baseline schedule","72 h","2","2","24","25%","Off / +0 vessels","Oldest waiting"],["3: Crane outage + surge","72 h","2","2","24","25%","1 crane offline / +2 vessels","Oldest waiting"],["4: Crane + rail relief","72 h","4","2","24","50%","Off / +0 vessels","Transshipment first"]]},
  {"type":"text","text":"Queue shifts reflect the synthetic discrete-event rules in sim/terminal.js rather than empirical measurements of any historical port."}
]

#### Visualization

slide-type: data
analytical-intent: flow, spatial
narrative-pattern: reveal
techniques: 3d:data-diorama
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal
continuity: The same native port scene exposes accepted worker occupancy; the camera approaches the yard for intervention and returns to the port overview for the outcome.

#### Rank

total: 51.5
scores: thesis 1, arc 2, focus 1, encoding 1, evidence 3, voice 2, memorability 1
fingerprint: 18eebd1103a8
rubric: 3
ranked: 2026-12-30
why: Weakest on thesis, focus, and encoding: the question heading omits the bottleneck shift, a nine-control form scrolls past model limits, and the 50-hour departure queue spike stays unplotted in text.
fix: Plot accumulated queue hours per stage as horizontal bars beside a legend-labelled voxel yard, compact the form to the three step levers, and retitle to 'Faster quayside cranes shift the synthetic bottleneck to inland departure'.
