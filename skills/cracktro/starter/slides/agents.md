### Who gets a CI runner? {#agents}

#### Notes

illustrative

#### Summary

Eight developers and eight coding agents compete for three or eight runners. Compare both populations at the same tick to see how many checks finish and who is still waiting.

#### Keywords

simulation, agent-based, population, resources, contention, developers, CI runners

#### Captions

- Both groups are the same size. Do they get the same number of checks?
- Not necessarily. The coding agents submit more often, but everyone competes for the same runners.
- What changes when we add runners?
- Compare completed checks on both sides. Then look at who still has to wait.

#### Reading

[{"type":"text","text":"A developer writing a change has a 40% chance of submitting this tick. A coding agent has an 80% chance. Waiting individuals claim runners in a shuffled order. Each check uses one runner for one tick. The two scenarios change only the number of runners, from three to eight."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: table, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: zoom in on the people and agents competing for the checks in #workflow; the spatial preview sketches both populations feeding shared runners before the simulation starts
