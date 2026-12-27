### More agents move the bottleneck {#feature-simulation}

#### Notes

illustrative

#### Summary

A discrete-event pipeline runs in a Web Worker. At the illustrative defaults, three jobs arrive per hour, each agent prepares 1.25 per hour, and one human reviewer clears up to 2.5 per hour. Compare one, two and four agents: the preparation line drains with four, but the review line grows. The chart counts whole jobs waiting, not jobs in progress. Adjust team size, arrivals or preparation rate, or press Add work to inject ten jobs.

A static preparation → human review → merged illustration is present before entry and explicitly selected for the spatial pane. The normal slide keeps its live chart and controls; the illustration shows the mechanism, not measured queue sizes.

#### Keywords

simulation, simulator, micro-simulator, worker, queue, backlog, agents, discrete-event, rpc, live, model, sim.js

#### Captions

- One agent, and issues arrive faster than they get fixed. When does this line stop climbing?
- At these illustrative rates, never. A second agent looks like progress, but the line still grows, just slower.
- So how many agents does it take?
- Three just clears it: together they fix 3.75 an hour against three arriving. Four give it more room, and the backlog drains, live, in a worker.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: temporal, flow
narrative-pattern: transformation
techniques: line-chart, big-number, custom:live-simulation
composition: juxtaposed
animation: progressive-reveal, custom:live-simulation
devices: direct-labels, annotation
continuity: the agents who join the crew in #feature-crew can drain the preparation backlog, but human review still limits merges
