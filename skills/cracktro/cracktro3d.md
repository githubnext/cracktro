# Cracktro3D

Use depth when it explains a relationship: which layer blocks another,
where jobs accumulate, or how two fields combine. For text and controls use
HTML. For routes and precise comparisons prefer SVG. If one fragment shader
can paint the whole effect, use [shaders.md](shaders.md). Most slides need no 3D.

## Full screen in one call

Spread `CracktroDeck.scene3D(el, scene)` into the slide. The transparent
canvas fills the **whole slide** behind the author's content, follows the
stage into full screen and stays in the PDF. No wrapper, script tag, browser
fullscreen permission or extra frame loop. The scaffold detects the call;
refresh the engine after adding it (or select `--with 3d`). Serve over HTTP(S).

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

For an **embedded** illustration append a sized, positioned `host` to `el`
and use `scene3D(el, scene, { host })`. Leave room in the composition for
HTML or SVG labels. The canvas ignores pointer events and is hidden from
assistive technology. Keep the explanation and changing counts in HTML;
use a labelled figure for a diagram. Hide only a redundant visual fallback
with `[data-rendered] .fallback { display:none }`. The attribute belongs to
the host (by default `el`) and disappears on loss, failure, forced colors or leave.

## Compose the still first

- Use a distinct silhouette and one accent per role. Y is up. The camera
  looks from `position` toward `target`, default `[4,3,6]` toward the origin.
  Perspective `fov` is vertical degrees (42); move back before widening it.
  Use `type: "orthographic", height: 8` for equal-sized marks at different
  depths. Keep `near` and `far` (defaults .05 and 200) around the subject.
  Use the camera to reveal a hidden relationship on a step, then hold it.
- Each object requires a unique `id`. A leaf defaults to a unit `box`.
  `children` makes a transform group; add `geometry` to draw the parent too.
  Apply local `scale`, `rotation` (XYZ radians), then `position`, all triples.
  Parent transforms and visibility affect descendants. Don't spin idle objects.
- `geometry` names a unit `box`, XY `plane`, `sphere`, Y-axis `cylinder`,
  `lines` (one segment), `points` (origin), or an entry in `geometries`.
  Example: `geometries: { path: { mode: "lines", positions: [0,0,0, 1,2,3] } }`.
  Modes are `triangles` (default), `lines` (pairs), `points`. Supply flat XYZ
  triples, optional matching `normals` and optional zero-based `indices`.
- `material` names `lit`, `unlit` or an entry such as
  `materials: { glass: { program: "lit", color: "#3388ff", opacity: .5 } }`.
  Geometry without normals defaults to unlit. Set scene `light` to a direction
  toward the light. Object `color` overrides the material (`#rrggbb` or RGB
  floats 0–1). `depth` defaults on, `blend` and back-face `cull` off.
  Opacity below 1 enables blending. Draw opaque objects first, then translucent
  ones far to near; blended meshes don't write depth. No automatic sorting.

## One frame, two possible inputs

Use ordinary [tracks, cues, expressions and StepRise](animation-graph.md).
An object's `bind` maps `position.x`, `rotation.y`, `scale.z` (any axis),
`color.r/g/b` (one channel per key), `opacity`, `pointSize`, `visible`
(positive means shown), or `uniforms.gain` to a `--name` in `frame.values`.
Declare float uniforms in the named material, e.g. `uniforms: { gain: 1 }`.
When materials share a program, omitted float uniforms reset to zero.
Camera bindings accept `position` and `target` axes. Missing samples use
the authored values. The graph owns motion preference, loop cap, seeks,
step timing and `stillMs`. Keep `steps`, `onNext` and `onPrev` on the slide;
compose rather than overwrite `enter`, `leave`, `tick`, `remaining` and `still`.

For [CracktroSim](simulator-slides.md), attach the slide as usual. In the
worker handle's `onFrame`, retain only the latest accepted snapshot for the
current visit. Pass **reviewed slide options** separately from scene data:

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

Size capacity for the model bound. `instance(index, position, rgb, scale,
rotation)` writes a matrix and tint into reusable storage. `count` selects
the active prefix. For particles or deforming geometry, overwrite the shared
`geometry.positions` and optional `normals` arrays, then increment
`geometry.version` once. Topology is fixed. Assign transforms and
`node.uniforms.gain` directly. `update` runs after graph bindings and before
matrices; use absolute values, including an empty initial state, not deltas
or time. Repeated input references skip rendering. Don't mutate snapshots.
For export, wait for the **matching snapshot**, not just the seek response.
No worker, no invented result. See [backlog](cracktro3d/examples/deck/backlog.js).

## Below the slide adapter

The [whole engine](engine/cracktro3d.js) is one optional classic script.
After loading, `Cracktro3D.slide(host, spec, options)` supplies the direct
hooks. For manual ownership in reviewed code:

```js
const scene = new Cracktro3D.Scene({ camera: { position: [0, 2, 6] } });
scene.add({ id: "rack", children: [] });
const disk = scene.add({ id: "disk", geometry: "cylinder" }, "rack");
const renderer = new Cracktro3D.Renderer(canvas, scene, options);
renderer.resize(960, 540);
renderer.render(frame, snapshot);
// On teardown (including failed visits):
renderer.dispose();
```

`Scene` validates and copies descriptions. `scene.nodes`, `geometries` and
`materials` are Maps. Add meshes before constructing the renderer, or call
`renderer.prepare()` after adding more. A renderer owns its programs,
VAOs and shared buffers; the slide adapter also owns its canvas and rebuilds
from the description and latest inputs on context restoration. Manual
owners handle loss and resize themselves.

**Custom program.** Pass `options.programs = new Map([["water", { vertex,
fragment }]])` and select `program: "water"` in a material. GLSL ES 3.00
attribute locations are position 0, normal 1, instance matrix 2–5, tint 6.
Reserved uniforms are `mat4 viewProjection, world`, `bool instanced, lit`,
`vec3 color, light`, `float opacity, pointSize`. Only declare what you use.
Use reviewed constants in same-origin deck source, never shader strings,
callbacks, modules or URLs supplied by scene JSON, a client or a participant.
There is no source loader or code evaluation in the renderer.

**Native pass.** `options.pass` may define `setup(ctx)`, `draw(ctx, frame)`
after the meshes and `dispose(ctx)`. `ctx` is the renderer: `gl`, `width`,
`height`, `scene`, `camera.view`, `.projection`, `.viewProjection`, `frame`,
`snapshot`, `meshes.get(disk)` (VAO, buffers and program), `disk.world`.
Use `program.handle` and `program.uniform(name)`. `ctx.project([x,y,z])`
returns host-local CSS pixels for a world point or null outside the depth
range. Use that to move a label, not to draw text in perspective.

The pass starts on the default framebuffer with a full viewport, depth test
and writes on, no blending or culling, and no bound program or VAO. The
renderer resets its draw state even if the pass throws. Treat framework
handles as borrowed: never change their storage, attachments or VAO layout.
Bind your own textures, samplers, VAOs, buffers, framebuffers and programs;
end queries and transform feedback, restore any extra state you use, and
delete owned handles in `dispose` (also called on loss or partial setup).
Use no independent clock. See [interference](cracktro3d/examples/deck/interference.js).

## Examples and checks

From the repository root:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/cracktro3d/examples --serve skills/cracktro --port 0
node --test skills/cracktro/engine/cracktro3d*.test.mjs skills/cracktro/engine/lazy-engine.test.mjs
node skills/cracktro/perf/perf.mjs --root skills/cracktro --path /cracktro3d/examples/index.html
```

Step through [replicas](cracktro3d/examples/deck/replicas.js) to move the
camera and reveal two copies, [backlog](cracktro3d/examples/deck/backlog.js)
to compare three worker checkpoints, and [interference](cracktro3d/examples/deck/interference.js)
for full-screen indexed geometry and native line strips. Use the preview URL
with `verify/shoot.mjs` and `perf/graph-fps.mjs <url>#interference --phase 4`.
Check [performance](perf.md) at 1080p (target 60, floor 30), back/forward,
rapid restarts, scheme changes, Q, PDF, and [accessibility](a11y.md) with
WebGL disabled. Look at the final still: check silhouettes, occlusion,
contrast over the brightest frame and legibility without motion.

## Design references and limits

See the [source register](cracktro3d/references.md) for exact revisions,
passages and the Cracktro integration points used to build and test this engine.

- [OGL](https://github.com/oframe/ogl): keep geometry, program and transform
  visible at the draw boundary. [Three.js](https://github.com/mrdoob/three.js):
  use familiar parent transforms and mesh composition, not its animation loop.
- [A-Frame](https://github.com/aframevr/aframe): make composition declarative.
  A small nested data tree suffices; no custom elements or component registry.
- [PicoGL](https://github.com/tsherif/picogl.js): explicit WebGL2 buffers,
  VAOs and program ownership. [TWGL](https://github.com/greggman/twgl.js):
  concentrate repetition in attribute setup and cached uniform lookups.

These are design references, not dependencies. As with Cracktro's existing
shader layers, preserve the canvas for export. Unlike the graph viewer,
there is no layout engine. Unlike a simulator, this engine only presents
samples. Leave physics, import pipelines, skeletal animation, physically
based shading, shadows, post-processing frameworks, ECS, editors, WebXR,
WebGPU and domain metaphors outside the core.
