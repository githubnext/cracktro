# Cracktro3D

WebGL2 scene API. For selection and staging see [storytelling](cracktro3d-storytelling.md)
and the [recipe selector](cracktro3d-recipes.md).

Prefer [role-first composition](art-direction.md) for a new explanation.
`CracktroArt.compile` returns an ordinary scene plus adapter options; the
low-level contract below is unchanged.

For bounded grids use [CracktroVoxels](voxels.md), not a box for every
cell. Its `compile` returns the same `scene` and `options` pair. Each
volume is a transform group and a `before` pass that writes the depth of
the first occupied cell. Keep meshes, volumes and native passes on the
same canvas so transparent meshes can use that depth.

## Full screen in one call

**Full slide:** spread `...CracktroDeck.scene3D(el, scene)` into the slide.
Transparent canvas behind HTML/SVG. No wrapper or script tag.

**Embedded:** `...CracktroDeck.scene3D(el, scene, { host })`.
Size and position `host` inside `el`.

Rerun scaffold (auto-detect or `--with 3d`). Serve over HTTP(S).

```js
CracktroDeck.slide({
  id: "clearance",
  loop: { cues: { lift: { duration: 800 } } },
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
    return { group: "dark", el, ...CracktroDeck.scene3D(el, scene) };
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
const view = CracktroDeck.scene3D(el, scene, {
  snapshot: () => latest,
  update({ nodes }, frame, sample) {
    const row = nodes.get("jobs");
    row.count = sample?.state.queued ?? 0;
    for (let i = 0; i < row.count; i++)
      row.instance(i, [i % 10, Math.floor(i / 10), 0], [1, .7, .3]);
  },
});
```

- `instances`: model capacity. `count`: active prefix.
  `instance(index, position, rgb, scale, rotation)` takes finite triples.
- `update`: after bindings, before matrices. Set absolute transforms and
  `node.uniforms.gain`. Handle empty state. Never mutate snapshots or accumulate deltas.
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
The slide adapter accepts `options.maxRenderSize` (positive integer pixels)
to cap the long side of the **shared** color and depth buffers. It preserves
the host aspect ratio and does not shrink HTML labels. Shader slides also
retain their 1920px cap. Manual `renderer.resize` takes actual buffer dimensions.

## Custom GLSL and native passes

**Reviewed, same-origin deck source only.** Never load code, shaders or URLs
from JSON, clients or participants. Scene data selects names only.

For [presets, typed graphs, displacement and paired shader files](shaders.md#cracktro3d-materials),
pass `options.shaders` to `scene3D` or `slide`. With direct `slide`, await
`enter()` before drawing. An optional `options.prepare({ signal })` hook is
awaited before shader preparation and canvas creation. Leave aborts the signal;
context recovery reuses the prepared data rather than refetching it.
Hand-loaded `cracktro3d.js` is an ES module.

Set `options.programs = new Map([["water", { vertex, fragment }]])`.
Material: `program: "water"`. GLSL ES 3.00:

- Locations: position 0, normal 1, instance matrix 2–5, tint 6.
- Reserved uniforms: `mat4 viewProjection, world`, `bool instanced, lit`,
  `vec3 color, light`, `float opacity, pointSize`. Declare only what you use.

Use `options.passes: [background, overlay]` for ordered, synchronous native passes.
`setup(ctx)` runs once per context, `before(ctx, frame)` after the clear but
before meshes, `after(ctx, frame)` after meshes. Each phase runs in array order.
Write opaque depth in `before` so translucent meshes can test against it.
`dispose(ctx)` runs in reverse setup order, including the pass whose setup threw;
later passes that never started are not disposed. A restored context starts fresh.
Reuse the supplied graph frame; do not start a clock.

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
[Sources and design decisions](cracktro3d/references.md)

To try **Soundings**, append `#replicas` to the served URL and interact with
the deck to start the chip melody that connects all three studies.
Advance twice: a high F# enters on the left and
crosses right over a held A. The accepted queue depth draws it down an
octave, then the surface's four-second wave trades the two registers.
No per-job attacks or result chimes. Press **M** to mute; the labels,
counts and surface tell the same story without audio.

- [Performance](perf.md): 1080p, target 60 FPS, floor 30.
  Run `perf/graph-fps.mjs <url>#interference --phase 4` from the skill directory.
- [Accessibility](a11y.md): verify both themes, Q, forced colors and reduced motion.
- Capture every step (`verify/shoot.mjs`) and PDF. Check occlusion, brightest-frame
  contrast and still readability. Navigate rapidly; verify cleanup on leave.
