### Choose the model that matches the process {#feature-simulators}

#### Summary

An overview of the simulator engines available in Cracktro: discrete-event pipelines, agent populations, system dynamics, Monte Carlo trials and one-dimensional fields, plus replayed UAS recordings. Each card points to a worked secondary slide that uses the engine's own typed state.

#### Keywords

simulation, simulator, micro-simulator, worker, pipeline, agents, system dynamics, Monte Carlo, PDE, UAS replay, engine catalog

#### Captions

- If I want to show a process, do I have to choose a domain-specific implementation?
- No. Start with the model shape: whole jobs in stages, competing populations, stocks and flows, repeated trials or fields changing along a line.
- What runs the examples?
- A dedicated Web Worker owns the model and clock. The slide renders snapshots and keeps the controls, so the engine stays out of the drawing code.

#### Reading

deck

#### Visualization

slide-type: guide
analytical-intent: comparison
narrative-pattern: overview-to-detail
techniques: custom:engine-catalog
composition: single
animation: progressive-reveal
devices: direct-labels
continuity: press Down for pipeline, agent population, dynamics, Monte Carlo, PDE and UAS replay worked examples
