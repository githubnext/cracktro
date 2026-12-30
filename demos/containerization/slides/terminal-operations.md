### Where does cargo wait next? {#terminal-operations}

#### Notes

illustrative

#### Summary

Operate a synthetic terminal and inspect how bounded resource, arrival and outbound-pick interventions change its accepted queue state.
The initial beat establishes the seeded no-intervention snapshot at 24 simulated hours; two presenter advances reveal intervention and outcome.
Numeric readouts use the shared measurements formatter; missing or non-finite quantities display “unavailable”.

#### Keywords

terminal operations, port queues, synthetic simulation, yard capacity, berth, crane, rail share, vessel burst, cargo handling, bottleneck

#### Captions

- Start with a seeded terminal snapshot. Which queue do you expect to bind first?
- Predict the leading queue, change one bounded lever, then compare your pick with the accepted 72-hour model outcome.

#### Steps

- Move in on the live yard, predict the largest accumulated queue and change a bounded capacity, arrival or yard-pick rule.
- Return to the port overview and compare the prediction with the accepted 72-hour model outcome; Replay keeps the prediction, Reset clears it.

#### Visualization

slide-type: data
analytical-intent: flow, spatial
narrative-pattern: reveal
techniques: 3d:data-diorama
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal
continuity: The same native port scene exposes accepted worker occupancy; the camera approaches the yard for intervention and returns to the port overview for the outcome.
