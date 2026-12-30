# Port world

`createPortWorld({ variant: "breakbulk" | "container" })` returns fresh
Cracktro3D scene data for the shared port geometry. The default variant is
`container`. Stable IDs, camera, palette and layout connect the two views.
`createBreakbulkPortWorld()` adds instanced crates, sacks and barrels; the
slide updates their stacks and highlights the active bay from its presenter
step and graph clock.

The default `createPortWorld` scene is static: it does not consume simulator
snapshots or report live occupancy. All coordinates, cargo
sizes and populations are an illustrative model layout, not a reconstruction
or a standards drawing. The container box is normalized for visual comparison,
not an ISO 668 dimension. Put sourced claims, accessible descriptions and
counts in slide HTML, not in this renderer.

## Live terminal occupancy

`createTerminalPortWorld()` adds native instanced container meshes to the
port's ship, cranes, truck, train and quay. The slide projects the accepted
worker state with `projectTerminalYardSnapshot(state)` and passes it through
`graph.scene3D.options.snapshot`. The update hook paints that absolute state
with `paintTerminalYard`, clearing instance counts when no snapshot is
available. Mismatched class totals or capacities above 200 fail rather than
being clipped. One mesh represents one synthetic cargo unit, colored by
import, export or transshipment class. Placement follows a stable packing
order: the worker publishes counts, not observed coordinates or a storage
policy. Keep exact counts and capacity in accessible slide text.

## Separate container detail

`createContainerCadSpec()` returns a fresh CracktroCAD model of a wall,
illustrative corrugations and corner interfaces. It has no dimensions or
annotations. All proportions are normalized model layout units, not to scale,
not an ISO drawing and not a reconstruction; the openings are schematic, not
an engineering specification. CAD's default unit label is not a measurement.
The detail shares the port's container colors.

Use the built-in CAD engine as a separate view on the slide's animation graph:

```js
const detail = createContainerCadView(CracktroCAD);
// In graph.scene3D, with host set to the positioned detail host:
const scene3D = { ...detail.scene, host, options: detail.options };
```

Alternatively use `scene3D: { cad: createContainerCadSpec(), host }` and let
the slide adapter compile it. Enable/scaffold CAD and serve over HTTP(S).
Keep the compiled CAD scene and its options together: CAD supplies camera
framing, update and render passes. Do not insert its scene objects into the
port scene or reuse its camera/pass as a port node. The CAD detail and port
are separate views. Use only the trusted built-in engine; provide the
conclusion and accessible description in HTML.
