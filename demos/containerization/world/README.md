# Port world

`createPortWorld({ variant: "breakbulk" | "container" })` returns fresh,
plain `{ scene, volumes }` data for `CracktroVoxels.compile`. Spread its
compiled `scene` and `options` into the slide's `graph.scene3D`; the voxel
pass and meshes then share one canvas and the slide's animation graph.
The default variant is `container`. Stable IDs, camera, palette and layout
connect the two views.

The default `createPortWorld` scene is static: it does not consume simulator
snapshots or report live occupancy. All coordinates, cell dimensions, cargo
sizes and populations are an illustrative model layout, not a reconstruction
or a standards drawing. The container box is normalized for visual comparison,
not an ISO 668 dimension. Put sourced claims, accessible descriptions and
counts in slide HTML, not in this renderer.

## Live terminal occupancy

`createTerminalPortWorld()` keeps the container port's ship, cranes, truck,
train and quay, replacing the decorative yard with a mutable two-brick volume.
Pass `projectTerminalYardSnapshot(state, revision)` as the absolute `snapshot`
patch to `CracktroVoxels.compile`. It accepts a terminal worker's published
`yard`, class counts and effective `yardCapacity`; mismatched cargo totals or
counts above 200 fail instead of being clipped. One voxel represents one
synthetic cargo unit, colored by import, export or transshipment class. Its
placement is a stable packing order only: the worker publishes counts, not
container coordinates, so the voxel layout must not be read as a physical
storage policy or observed terminal location. Keep the exact counts and
capacity in accessible slide text.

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
voxel port scene or reuse its camera/pass as a port node. CAD and voxels are
separate views, not two renderers sharing one host. Use only the trusted
built-in engine; provide the conclusion and accessible description in HTML.
