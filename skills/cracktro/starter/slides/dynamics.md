### When does maintenance pay off? {#dynamics}

#### Notes

illustrative

#### Summary

Two teams start with the same technical debt. One spends everything on features and the other reserves a quarter of its time for maintenance. Compare delivery after five weeks and again at week 25.

#### Keywords

simulation, system dynamics, stocks, flows, feedback, delay, debt, maintenance, productivity

#### Captions

- Why would a team give up a quarter of its feature time?
- Shipping adds debt. A week later, that debt starts slowing the team down.
- So when does maintenance catch up?
- Advance five weeks at a time. Watch productivity change first, then compare the total points delivered.

#### Reading

[{"type":"text","text":"The model tracks two stocks: accumulated debt and delivered points. Maintenance takes time away from features but pays down debt. Productivity responds to debt with a one-week delay. Under these illustrative rates the maintenance team delivers less initially but more by week 25. This is not a staffing recommendation."}]

#### Visualization

slide-type: data
analytical-intent: comparison, temporal
narrative-pattern: transformation
techniques: table, custom:live-simulation, custom:feedback-diagram
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: instead of counting individual checks as in #agents, follow how each team's backlog changes its future output
