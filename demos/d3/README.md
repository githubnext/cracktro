# D3: Data-Driven Documents

Play the talk from the source workspace root:

```sh
node skills/cracktro/workspace.mjs preview demos/d3 --port 0
```

Use **← / →** to make a prediction, reveal the real join, and reverse it. The
join lab runs the same synthetic sort by position and by ID. The numbered tile
is the native element, not its bound record. **I** opens the spatial spread;
Reading and the Bibliography are available from the deck controls. The talk
doesn't fetch D3 or its example data from the network.

Open `#cracktro3d` and press **→** to see the camera reveal the checked B
behind C. The [Cracktro3D scene](public/deck/cracktro3d.js) uses the animation
graph to move only the camera. The cards stay put, and the HTML readout keeps
the result available without WebGL.

## Where D3 fits in Cracktro

**Adopt D3 as an opt-in authoring option, not a second runtime.** For a visual
whose elements have meaningful lifetimes, use the familiar
`select(host).selectAll(...).data(rows, d => d.id).join(...)` API. The host
belongs to the slide. Cracktro owns the presenter steps, motion policy,
spatial preview, Reading, and capture. Render synchronously from the
current state and use the Cracktro animation clock rather than `d3-transition`
or a D3 timer. A listener attached beyond the slide's own DOM must be
removed on leave. Keep data in `.text()` or reviewed numeric attributes;
do not pass data into markup, selectors, event names or URLs.

For standard charts, start with `CracktroViz.story` and its validated marks,
worker execution and playback. D3 scales and shapes are good candidates
when a bespoke visual needs geometry those engines don't provide; keep
expensive computation in reviewed workers and render sampled geometry on
the slide. Don't move the diagram engine, deck navigation or the simulator
to D3 merely for API familiarity.

This deck ships only [pinned `d3-selection`](public/d3-selection/d3-selection.provenance.md):
about 5.7 KiB gzipped. It omits `.html()` to preserve the source policy; the
join semantics are unchanged. Before promoting a shared optional bundle,
prove reuse on a second deck, verify no D3 request for decks that don't use it,
and measure cold startup, compressed bytes and step/capture parity against the
existing authoring approach. No default dependency or public API change is
needed for this prototype.

For charts, use [CracktroD3](../../skills/cracktro/d3.md) instead. It runs
ordinary D3 v7 joins, scales, axes and transitions once per state, then compiles
each settled tree to a CracktroViz scene that plays on the slide's step clock.
Each join key becomes the mark ID that moves, enters or exits. Decks that don't
call `CracktroD3.` get none of its files. This deck keeps its own selection module
because its point is that the *native element* survives a keyed join; CracktroD3
renders scenes rather than retaining your DOM nodes.
