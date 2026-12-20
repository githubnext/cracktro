### MSAGL bundles it, Cracktro draws it {#feature-diagram}

#### Summary

Six repositories, three agents and one review gate, laid out once at authoring time by the vendored MSAGL engine with bundled edge routing: people's pull requests share metro-style trunks that thread between the agents, agent pull requests join them at the gate, and the gate merges or sends back. MSAGL supplied only positions and routes; the slide draws its own cards, connectors, chips and pulses.

#### Keywords

diagram, flowchart, static layout, precomputed, msagl, edge bundling, bundled routing, authoring time, diagram.mjs, emit layout, offset-path, draw-on, no graph.js

#### Captions

- Six repositories. This layout was computed once, when the deck was written.
- Each repository hands work to a coding, a security or a docs agent.
- Every pull request heads for one review gate. People's pull requests share trunks that thread between the agents.
- The gate merges them, or sends them back. The slide drew every card and arrow; no layout engine runs here.

#### Reading

deck

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: accumulation
techniques: custom:edge-bundling, flow-diagram
composition: single
animation: progressive-reveal
devices: highlight, direct-labels
continuity: #feature-graph above draws thousands of nodes live; this example bakes a small graph's bundled layout into the slide
