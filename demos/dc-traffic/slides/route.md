### Check the output, not just the pool {#route}

#### Notes

illustrative

#### Summary

Spare pooled capacity does not protect a specific output: where traffic can go determines whether its queue grows. The four-output example is synthetic; Figure 16 is a separate model of aggregate demand, not a measurement of individual outputs.

#### Keywords

routing, output queue, pooled capacity, offered demand, backlog growth, bisection capacity, PRV2, Figure 16

#### Captions

- The last view showed load changing over time. What if the total stays put but we change where the traffic goes?
- Split the load and every output keeps up. Send it all to one and the excess starts piling up there, even while the others sit idle.
- Does the paper's spare-capacity estimate tell us which output backed up?
- No. It pools the core links. To diagnose a slow request, find the output that carried it and check what happened there.

#### Steps

- Split the load across four outputs. Each stays below its service rate, so no queue grows.
- Assign the same load to output A. Backlog grows there while B, C, and D are idle.

#### Reading

[{"type":"text","text":"Synthetic example: four outputs can each serve 1 unit/ms. The same 1.2 units/ms is offered in both assignments, or 30% of the pooled 4 units/ms capacity. Split equally, each output receives 0.3 units/ms and no queue grows. Assigned to A, all 1.2 units/ms reaches A and backlog grows at 0.2 units/ms while the other outputs are idle. Separately, PRV2 in Figure 16 shows modeled aggregate server demand at approximately 25% of installed versus 7% of ideal-full bisection capacity. The model pools core capacity, the time statistic is unspecified, and the bars are not measured individual link loads."}]

#### Visualization

slide-type: data
analytical-intent: flow
narrative-pattern: reveal
techniques: flow-diagram
composition: single
animation: staged-transition

#### Bibliography

- ref: benson2010
  role: supporting
  claim: PRV2 has the largest plotted modeled aggregate server demand ratios, at approximately 25% of installed versus 7% of ideal-full bisection capacity.
  locator: section 7.1, Figure 16
  note: PDF p. 12. Approximate graph readings, not measurements of particular outputs. The model treats core capacity as pooled and all server traffic as leaving its rack; the time statistic is unspecified.
  display: footer

#### Evidence

docs: references/benson2010.json
