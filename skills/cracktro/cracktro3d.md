---
keywords: Cracktro3D, graph.scene3D, WebGL2, meshes, camera, Float32Array set, motion binding, simulation, icon billboards, technical illustration
---

# Cracktro3D

Choose and stage WebGL2 scenes with [storytelling](cracktro3d-storytelling.md)
and the [recipe selector](cracktro3d-recipes.md).

Prefer [role-first composition](art-direction.md) with `CracktroArt.compile`.
For bounded grids, use [CracktroVoxels](voxels.md) instead of per-cell boxes.
For mechanical parts and housings, declare `scene3D: { cad }` with
[CracktroCAD](cracktrocad.md).
These compilers return `scene` and `options`. Each volume's transform group
has a `before` pass writing first-occupied-cell depth. Share one canvas across
volumes, meshes and native passes so transparent meshes can test that depth.

## Full screen in one call

**Full slide:** put the scene in `graph.scene3D`.
Transparent canvas behind HTML/SVG. No wrapper or script tag.

**Embedded:** `scene3D: { ...scene, host }` on that graph. Size and position
`host` inside `el`. For native passes or custom snapshot updates, use
`scene3D: { ...scene, host, options }`.

Rerun scaffold (auto-detect or `--with 3d`). Serve over HTTP(S).

```js
CracktroDeck.slide({
  id: "clearance",
  build({ h }) {
    const el = h("section", { class: "slide" },
      h("h2", {}, "Lifting the sensor clears the platform"),
      h("p", {}, "The blue sphere rises one unit above the base."));
    const scene = {
      camera: { position: [4, 3, 6], target: [0, .4, 0] },
      objects: [
        { id: "base", scale: [5, .15, 3], position: [0, -.575, 0],
          color: "#45627f" },
        { id: "sensor", geometry: "sphere", color: "#38bdf8",
          bind: { "position.y": "--lift" } },
      ],
    };
    return { group: "dark", el, graph: { signals: { lift: 800 }, scene3D: scene } };
  },
});
```

**Accessibility:** keep the conclusion, labels, counts and controls in HTML. Canvas is
`aria-hidden` and pointer-transparent. WebGL2 is baseline; no duplicate visual fallback.
The adapter clears `data-rendered` on failure, context loss, forced colors or leave.
See [starter](starter/deck/feature-cracktro3d.js): `#feature-cracktro3d`, press right twice.

## Scene description

For secondary gestures give an object or group `ambient: "breathe"` or
`ambient: "sway", pivot: [0,-.5,0]`. See [ambient motion](ambient.md) for
local/world composition, stable instanced variation and material modulation.

| Field | Contract |
|---|---|
| `camera` | Y up. `position: [4,3,6]`, `target: [0,0,0]`, `near: .05`, `far: 200`. Perspective: back up before widening vertical `fov` (42 degrees). Equal sizes: `type: "orthographic", height: 8`. |
| `objects` | Unique `id`. Local XYZ triples: `scale`, `rotation` (radians), `position`, in that order. `children` inherit transforms and visibility. Groups draw only with explicit `geometry`. |
| `geometry` | `box` (default), XY `plane`, `sphere`, Y-axis `cylinder`, `lines`, `points` or a key in `geometries`. Reuse by name. |
| `geometries` | `{ path: { mode: "lines", positions: [0,0,0, 1,2,3] } }`. Flat XYZ triples; optional matching `normals`, zero-based `indices`. Modes: `triangles` (default), `lines` (pairs), `points`. |
| `material` | `lit` (default with normals), `unlit` or a key in `materials`. Scene `light` points toward the light. Object `color` overrides material: `#rrggbb` or RGB floats 0–1. |
| `materials` | `{ glass: { program: "lit", color: "#3388ff", opacity: .5 } }`. `depth` on; `cull`, `blend` off. Opacity below 1 enables blending. Draw opaque first, then translucent far to near. No sorting or blended depth writes. |

## Technical illustration

Use one mesh for construction lines, a pencil drawing and the shaded result.
[The Invisible Machine](sketch/examples/machine.js) shares the same gear
profile and part IDs with a flat sketch. Project paired anchors for dashed
construction lines between mating parts. Open `sketch/examples/index.html#machine` over
HTTP, press Right to tilt and Right again to separate the bearing. Left
reassembles it. Keep the explanation in HTML even without WebGL.

```js
const scene = {
  materials: {
    drawing: { color: "#86aac2", illustration: {
      brush: "graphite", hatch: "crosshatch", density: 12, hidden: .2,
      silhouette: 3, crease: 1.2, angle: 35, paper: "#faf8f0", stroke: "#162e43",
    } },
  },
  objects: [{ id: "cap", geometry: "cylinder", material: "drawing",
    explode: [0, 2, 0], bind: { explosion: "--lift", "illustration.mode": "--finish" } }],
  options: { pass: { after(ctx, frame) {
    const point = ctx.anchor("cap", [0, .5, 0]); // host CSS pixels or null
    // Place the label here, after the graph pose and camera have been sampled.
  } } },
};
```

- `mode`: 0 triangle wireframe, 1 sketch (default), 2 shaded; intermediate
  values blend. Use `graph` signals or `options.update`, never a second loop.
  `brush`: `graphite` or `ink`. `hatch`: `none`, `hatch` (default) or
  `crosshatch`. Positive `density` sets cycles per object unit, before scale.
  Hatching and grain stay on the surface when the camera moves.
- `silhouette` and `crease` are widths in render pixels (0 to omit); `angle`
  is the minimum fold in degrees between object-space face normals. Use
  consistent winding. Split vertices at the same position share edges.
  `hidden` (0–1, default 0, bindable as `illustration.hidden`) adds dashed
  occluded strokes in a second depth-tested pass. Omit it for busy assemblies.
- Use opaque, depth-writing `lit` or `unlit` triangles, not icons or custom
  programs. Illustrated geometry caches expanded triangle corners with
  neighbouring face planes; changing `geometry.version` rebuilds them. Prefer
  modest static meshes. Ordinary materials need neither this buffer nor shader.
- Any node or group can `explode`: multiply its offset in parent coordinates
  by `explosion` (default 0) without mutating `position`. `ctx.anchor(id, local)`
  transforms the local point (default origin) through that same pose; returns
  null for absent, hidden or depth-clipped nodes. It does not test occlusion.
  For a sketch annotation, return `{ host: ctx.canvas, point: ctx.anchor(id) }`
  from its target callback and render it in `after`.

## Spatial icons

Use `icon` for a small world-space label. By default the plane faces the camera
even when its parent rotates. Set `billboard: false` to stick the mark to a
surface instead. Position it just above the surface to avoid depth conflicts.

```js
objects: [
  { id: "rack", scale: [2, 2, 1] },
  { id: "badge", icon: "infra.server", color: "#ffffff", billboard: false,
    position: [0, 0, .51] },
  { id: "destination", icon: "data.database", color: "#69f5db",
    position: [0, 1.6, 0], scale: [.8, .8, 1] },
]
```

The plane is centered at `position`. Keep X and Y scale equal for square
marks. Draw these after opaque meshes: they test depth without writing it.
Use the default unlit material or a named `unlit` program without custom
uniforms. Each renderer caches one spatial texture per icon and optional
`state` at preparation; `color`, opacity and instance tint can change
each frame without repainting it. Omit `color` for original brand and
badge colors. Disposal releases the textures.

Keep the same names and conclusions in HTML. The [infrastructure walkthrough](cracktro3d/examples/deck/infrastructure.js)
pairs each 3D stop with a `CracktroDeck.icons.svg` mark and a text readout.
Scaffolded decks bundle literal IDs automatically. For this source-only
example, run the following from the repository root before serving. Open
`infrastructure.html` beside the examples index and advance twice to trace
both server paths back to the same database. Don't commit the generated JS.

```sh
node skills/cracktro/icons/bundle.mjs skills/cracktro/cracktro3d/examples/infrastructure-icons.js infra.gateway infra.server data.database
```

## Bind motion

`bind: { "position.x": "--offset" }` reads `frame.values["--offset"]`.
Missing value: use authored default. [Graph](animation-graph.md) owns tracks,
cues, expressions, StepRise, seeks, reduced motion and `stillMs`. No other clock.

- Objects: `position`, `rotation`, `scale` axes; `color.r`, `.g`, `.b`;
  `opacity`, `pointSize`, `visible` (>0), `uniforms.gain`.
- Materials: declare floats (`uniforms: { gain: 1 }`). Omitted floats reset to zero.
- Camera: `position` and `target` axes.
- Steps: keep `steps`, `onNext`, `onPrev`. Chain shared hooks (`enter`,
  `leave`, `tick`, `remaining`, `still`); don't overwrite them.

## Show simulation state

[CracktroSim](simulator-slides.md) owns time and outcomes. In `onFrame`, keep
only the latest accepted snapshot for this visit. Pass hooks outside scene JSON:

```js
// Scene leaf: { id: "jobs", instances: 200, color: "#ffffff" }
const options = {
  snapshot: () => latest,
  update({ nodes }, frame, sample) {
    const row = nodes.get("jobs");
    row.count = sample?.state.queued ?? 0;
    for (let i = 0; i < row.count; i++)
      row.instance(i, [i % 10, Math.floor(i / 10), 0], [1, .7, .3]);
  },
};
return { el, graph: { sim, scene3D: { ...scene, options } } };
```

- `instances`: model capacity. `count`: active prefix.
  `instance(index, position, rgb, scale, rotation)` takes finite triples.
- `update`: after bindings, before matrices. Set absolute transforms and
  `node.uniforms.gain`; assign `count` on every update, including empty states,
  and rewrite the active prefix from index zero. Live `node.position`, `node.rotation`,
  `node.scale`, `camera.position` and `camera.target` are `Float32Array(3)` views:
  write `node.position.set([x, y, z])` or `node.position[1] = y`, never Three.js-style
  `node.position.set(x, y, z)` (`RangeError: offset is out of bounds`, flagged by
  `deck/cracktro3d-vector-set`). Counts are validated before
  drawing, even for hidden nodes, with the offending node and capacity in the
  error. Never mutate snapshots or accumulate deltas.
- If a custom paint callback uses a stateful instance brush, call `begin()` at
  the start of every repaint and `end()` on every path, including when the new
  frame is empty. Repaints replace the active instances; they must not append
  to the previous frame.
- Particles: overwrite `geometry.positions` and optional `normals`; increment
  `geometry.version` once. Keep topology fixed.
- Unchanged inputs skip redraw. Export waits for the matching snapshot, not seek acknowledgement.

## Below the slide adapter

[Direct adapter](engine/cracktro3d.js): `Cracktro3D.slide(host, spec, options)`.
Entry prepares resources. First `tick` or `still` draws. Adapter owns canvas,
resize, context recovery and cleanup. For manual control:

```js
const scene = new Cracktro3D.Scene({ camera: { position: [0, 2, 6] } });
scene.add({ id: "rack", children: [] });
const disk = scene.add({ id: "disk", geometry: "cylinder" }, "rack");
const renderer = new Cracktro3D.Renderer(canvas, scene, options);
try {
  renderer.resize(960, 540);
  renderer.render(frame, snapshot);
} finally {
  renderer.dispose();
}
```

`Scene` validates and copies data into `nodes`, `geometries`, `materials` Maps.
Late `add` requires `renderer.prepare()`. Manual owners handle resize and context loss.
Set `options.maxRenderSize` (positive integer px) to cap **shared** color/depth
buffer long side. Host aspect and HTML labels unchanged. Shader slides retain
1920px cap. Manual `renderer.resize` takes actual buffer dimensions.

## Custom GLSL and native passes

**Reviewed, same-origin deck source only.** Never load code, shaders or URLs
from JSON, clients or participants. Scene data selects names only.

For [presets, typed graphs, displacement and paired shader files](shaders.md#cracktro3d-materials),
pass `options.shaders` to `scene3D` or `slide`. Direct `slide` → await `enter()`
before drawing. Optional `options.prepare({ signal })` completes before shaders
and canvas creation. Leave → abort signal. Context recovery → reuse prepared data.
Hand-loaded `cracktro3d.js` is an ES module.

Set `options.programs = new Map([["water", { vertex, fragment }]])`.
Material: `program: "water"`. GLSL ES 3.00:

- Locations: position 0, normal 1, instance matrix 2–5, tint 6.
- Reserved uniforms: `mat4 viewProjection, world`, `bool instanced, lit`,
  `vec3 color, light`, `float opacity, pointSize`. Declare only what you use.

`options.passes: [background, overlay]`: synchronous, array order per phase.
`setup(ctx)` once/context. Clear → `before(ctx, frame)` → meshes → `after(ctx, frame)`.
Write opaque depth in `before` for translucent mesh tests.
`dispose(ctx)` reverses setup order; include throwing pass, exclude unstarted passes.
Restored context → fresh setup. Reuse graph frame; no extra clock.

`options.pass` still accepts a single pass instead of `passes`. Legacy `draw`
is used when `after` is absent. `ctx` is the renderer:

- `gl`, `width`, `height`, `scene`, `frame`, `snapshot`.
- `camera.view`, `.projection`, `.viewProjection`, `disk.world`.
- `meshes.get(disk)`: VAO, buffers, `program.handle`, `program.uniform(name)`.
- `project([x,y,z])`: world to host CSS pixels; null outside depth range. Label in HTML.

**GL boundary:** default framebuffer, full viewport, depth test/writes on,
blend/cull off, no program or VAO, texture unit zero active, default unpack layout.
Renderer resets this state before and after **each** callback, even on throw.
Never modify borrowed resources. Bind your own textures, samplers, VAOs,
buffers, framebuffers and programs. End queries and transform feedback.
Restore extra state. Delete owned handles in `dispose`, including after
context loss or partial setup.

## Examples and checks

Repository root:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/cracktro3d/examples --serve skills/cracktro --port 0
node --test skills/cracktro/engine/cracktro3d*.test.mjs skills/cracktro/engine/lazy-engine.test.mjs
node skills/cracktro/perf/perf.mjs --root skills/cracktro --path /cracktro3d/examples/index.html
```

[Follow one write to two replicas](cracktro3d/examples/deck/replicas.js) ·
[Watch work accumulate faster than it leaves](cracktro3d/examples/deck/backlog.js) ·
[Find where two waves meet (advanced)](cracktro3d/examples/deck/interference.js) ·
[Trace a write through the gateway](cracktro3d/examples/deck/infrastructure.js) ·
[Sources and design decisions](cracktro3d/references.md)

**Soundings:** open `#replicas`, interact to start the chip melody, then
advance twice. Check high F# crosses left to right over a held A, accepted
queue depth lowers it an octave and the four-second wave swaps registers.
No per-job attacks or result chimes. Mute with **M**; verify labels, counts
and surface still convey the finding.

- [Performance](perf.md): 1080p, target 60 FPS, floor 30.
  Run `perf/graph-fps.mjs <url>#interference --phase 4` from the skill directory.
- [Accessibility](a11y.md): verify both themes, Q, forced colors and reduced motion.
- Capture every step (`verify/shoot.mjs`) and PDF. Check occlusion, brightest-frame
  contrast and still readability. Navigate rapidly; verify cleanup on leave.
