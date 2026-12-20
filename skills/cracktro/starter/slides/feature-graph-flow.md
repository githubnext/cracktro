### Or a small flow, laid out ahead of time {#feature-graph-flow}

#### Notes

illustrative

#### Summary

A synthetic release pipeline of 37 steps and 57 dependencies in four stages, laid out left to right by the vendored MSAGL layered layout at design time (graph/diagram.mjs) and baked into the slide as static SVG in the deck's own box style, with no graph.js at run time. The pipeline builds stage by stage, triggers first, then build, test and ship; then each step refocuses the whole flow, first on the 11 test checks, then on the publish gate that waits on 14 checks, then on one push followed through that gate to production.

#### Keywords

graph, flow, pipeline, msagl, layered, svg, small graph, design-time layout, static svg, diagram.mjs

#### Captions

- Not every graph is massive. Thirty-seven pipeline steps, laid out left to right and drawn as crisp SVG.
- The test stage: eleven checks run side by side once the build is done.
- Publish waits on fourteen checks, and any one of them can stop a release.
- One push, followed through the publish gate, staging and a canary, all the way to production.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: flow, hierarchy
narrative-pattern: overview-to-detail
techniques: network-graph
composition: single
animation: semantic-zoom, staged-transition
devices: highlight, annotation
continuity: #feature-graph drew thousands of packages with WebGL; the same tools draw a few dozen pipeline steps as SVG boxes in the deck's own style
