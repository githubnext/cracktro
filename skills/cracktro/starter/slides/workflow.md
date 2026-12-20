### An agentic software factory {#workflow}

#### Notes

illustrative

#### Summary

Two agents implement changes. Each change forks into tests and lint, then waits for both before review. A reviewer can send it back twice. Advance 20 events at a time and compare rework with shipped changes.

#### Keywords

simulation, workflow graph, parallel CI, fork, join, retries, backpressure, throughput

#### Captions

- The linter finished. Can the reviewer start?
- Not until the tests finish too. And if review sends the change back, both checks run again.
- So a busy factory might not be shipping much?
- Exactly. Advance the model and compare rework loops with shipped changes.

#### Reading

[{"type":"text","text":"Implementation splits into two parallel checks. The last check to finish releases the change to review. In this example review sends a change back with 30% probability. After two retries a further rejection ends the job. Extra work can keep workers busy without increasing throughput."}]

#### Visualization

slide-type: data
analytical-intent: flow, temporal
narrative-pattern: accumulation
techniques: table, custom:live-simulation
composition: single
animation: custom:manual-advance
devices: direct-labels
continuity: the two queues in #feature-simulation become a graph with parallel checks and rework
