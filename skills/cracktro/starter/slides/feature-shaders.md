### A burst overflows one queue {#feature-shaders}

#### Notes

illustrative

#### Summary

Nine manual triggers hit factories that run one job at a time and queue at most three. Sent to one factory, three runs are accepted and six are refused; split across three factories, all nine are accepted and both lanes drain in 12 hours, raising throughput from 6 to 18 runs a day. A WebGL fragment shader loaded through engine/shaders.js paints running, queued and refused tiles, while SVG glyphs and lane labels carry the same states without WebGL.

#### Keywords

shader, WebGL, GLSL, fragment shader, shaders.js, factory burst, queue, refused runs, throughput, workflow_dispatch, fallback, reduced motion

#### Captions

- What happens if I fire nine runs at one factory at once?
- It takes three into its queue and refuses the other six. Those runs are dropped, not delayed.
- And if the same nine are split across three factories?
- All nine get in, and they drain in the same twelve hours. A shader paints the motion, but the tiles and labels tell the story without it.

#### Reading

[
  {"type":"text","text":"In this illustrative model, each factory runs one job at a time and queues at most three. Nine manual triggers sent to one factory: three are accepted and finish in 12 hours, six are refused. The same nine split across three factories: all are accepted and finish in the same 12 hours, so throughput rises from 6 to 18 runs a day. A WebGL shader animates the board; the tiles' glyphs and labels show every state without it."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, flow
narrative-pattern: contrast
techniques: custom:dispatch-board, custom:fragment-shader
composition: juxtaposed
animation: progressive-reveal, custom:shader-motion
devices: direct-labels, highlight
continuity: #feature-simulation moved a bottleneck between stages; this board shows what a bounded queue does to a burst of triggers
