### Same speed. More data. {#flow}

#### Notes

illustrative

#### Summary

The flow preset shows how a link can carry more data without moving packets faster. One animation graph channel controls both the packet lengths and an HTML throughput meter. A static packet-lane illustration previews the flow before the shader starts.

#### Keywords

shader, flow preset, throughput, packet, link speed, animation graph, binding, WebGL

#### Captions

- The meter went up. Did the packets speed up?
- Follow the front of one packet. It travels at the same speed, but the gap behind it gets smaller.
- So more of the link is carrying data?
- Right. One number drives both the gaps in the shader and the bar beside it.

#### Reading

[{"type":"text","text":"Seven lanes connect a sender to a receiver. At a fixed speed, longer packets leave less idle space between them. In the still frame the illustrative throughput index is 80 out of 100. The flow preset and the HTML meter both read --throughput."}]

#### Visualization

slide-type: diagram
analytical-intent: flow, comparison
narrative-pattern: contrast
techniques: custom:packet-lanes, bar-chart
composition: juxtaposed
animation: custom:shader-motion
devices: direct-labels
continuity: #feature-shaders compared factory throughput; here the link speed stays fixed as the gaps shrink
